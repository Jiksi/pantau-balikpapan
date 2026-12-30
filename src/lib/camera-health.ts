import type { CameraHealth, CctvCamera } from "@/types/cctv";

const STATUS_CACHE_TTL_MS = 90 * 1000;
const PROBE_TIMEOUT_MS = 4500;
const MAX_CONCURRENCY = 6;

interface CachedHealthEntry {
  health: CameraHealth;
  expiresAt: number;
}

const healthCache = new Map<string, CachedHealthEntry>();

function isFirewallOrErrorHtml(text: string): boolean {
  return /FortiGuard|Access Blocked|Web Filter Violation|Page not found/i.test(
    text,
  );
}

async function probeUrl(
  url: string,
  expectedType: "hls" | "mjpeg" | "snapshot" | "iframe",
): Promise<{ ok: boolean; latencyMs: number; reason?: string }> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PantauBalikpapan/1.0",
        Accept:
          expectedType === "hls"
            ? "application/vnd.apple.mpegurl, application/x-mpegURL, text/plain, */*"
            : "*/*",
      },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      cache: "no-store",
    });

    const latencyMs = Date.now() - start;

    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        reason: `Server sumber mengembalikan HTTP ${res.status}`,
      };
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();

    if (expectedType === "hls") {
      const body = await res.text();
      if (isFirewallOrErrorHtml(body)) {
        return {
          ok: false,
          latencyMs,
          reason: "Akses diblokir firewall jaringan / filter konten",
        };
      }
      if (body.includes("#EXTM3U")) {
        return { ok: true, latencyMs };
      }
      return {
        ok: false,
        latencyMs,
        reason: "Manifest HLS (.m3u8) tidak valid atau sedang berhenti",
      };
    }

    if (expectedType === "mjpeg" || expectedType === "snapshot") {
      // Cancel body early so MJPEG infinite streams do not hang the probe
      await res.body?.cancel().catch(() => {});
      if (
        contentType.includes("image/") ||
        contentType.includes("multipart/x-mixed-replace")
      ) {
        return { ok: true, latencyMs };
      }
      return {
        ok: false,
        latencyMs,
        reason: `Tipe konten tidak sesuai (${contentType || "unknown"})`,
      };
    }

    // iframe probe
    const snippet = (await res.text()).slice(0, 4000);
    if (isFirewallOrErrorHtml(snippet)) {
      return {
        ok: false,
        latencyMs,
        reason: "Halaman pemutar diblokir firewall / tidak tersedia",
      };
    }
    return { ok: true, latencyMs };
  } catch (err) {
    const latencyMs = Date.now() - start;
    const message =
      err instanceof Error
        ? err.name === "TimeoutError" || err.name === "AbortError"
          ? "Waktu koneksi ke server CCTV habis (timeout)"
          : err.message
        : "Gagal menghubungi server CCTV";
    return { ok: false, latencyMs, reason: message };
  }
}

export async function checkCameraHealth(
  camera: CctvCamera,
  forceRefresh = false,
): Promise<CameraHealth> {
  const now = Date.now();
  if (!forceRefresh) {
    const cached = healthCache.get(camera.id);
    if (cached && cached.expiresAt > now) {
      return cached.health;
    }
  }

  const checkedAt = new Date().toISOString();

  if (camera.streamType === "external" || (!camera.streamUrl && !camera.embedUrl)) {
    const health: CameraHealth = {
      status: "external",
      checkedAt,
      playableMode: "none",
      reason:
        "Stream publik langsung belum dibuka — tersedia di portal/aplikasi resmi instansi.",
    };
    healthCache.set(camera.id, {
      health,
      expiresAt: now + STATUS_CACHE_TTL_MS * 4,
    });
    return health;
  }

  let health: CameraHealth;

  if (camera.streamType === "hls" && camera.streamUrl) {
    const primary = await probeUrl(camera.streamUrl, "hls");
    if (primary.ok) {
      health = {
        status: "online",
        checkedAt,
        latencyMs: primary.latencyMs,
        playableMode: "hls",
      };
    } else if (camera.embedUrl) {
      const fallback = await probeUrl(camera.embedUrl, "iframe");
      health = fallback.ok
        ? {
            status: "online",
            checkedAt,
            latencyMs: fallback.latencyMs,
            playableMode: "iframe",
          }
        : {
            status: "offline",
            checkedAt,
            latencyMs: primary.latencyMs,
            playableMode: "none",
            reason: primary.reason,
          };
    } else {
      health = {
        status: "offline",
        checkedAt,
        latencyMs: primary.latencyMs,
        playableMode: "none",
        reason: primary.reason,
      };
    }
  } else if (
    (camera.streamType === "mjpeg" || camera.streamType === "snapshot") &&
    camera.streamUrl
  ) {
    const probe = await probeUrl(camera.streamUrl, camera.streamType);
    health = probe.ok
      ? {
          status: "online",
          checkedAt,
          latencyMs: probe.latencyMs,
          playableMode: camera.streamType,
        }
      : {
          status: "offline",
          checkedAt,
          latencyMs: probe.latencyMs,
          playableMode: "none",
          reason: probe.reason,
        };
  } else if (camera.embedUrl) {
    const probe = await probeUrl(camera.embedUrl, "iframe");
    health = probe.ok
      ? {
          status: "online",
          checkedAt,
          latencyMs: probe.latencyMs,
          playableMode: "iframe",
        }
      : {
          status: "offline",
          checkedAt,
          latencyMs: probe.latencyMs,
          playableMode: "none",
          reason: probe.reason,
        };
  } else {
    health = {
      status: "offline",
      checkedAt,
      playableMode: "none",
      reason: "URL stream belum dikonfigurasi.",
    };
  }

  healthCache.set(camera.id, {
    health,
    expiresAt: now + STATUS_CACHE_TTL_MS,
  });

  return health;
}

export async function checkAllCamerasHealth(
  cameras: CctvCamera[],
  forceRefresh = false,
): Promise<Record<string, CameraHealth>> {
  const results: Record<string, CameraHealth> = {};
  const queue = [...cameras];

  async function worker() {
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) break;
      results[next.id] = await checkCameraHealth(next, forceRefresh);
    }
  }

  const workers = Array.from(
    { length: Math.min(MAX_CONCURRENCY, cameras.length) },
    () => worker(),
  );
  await Promise.all(workers);

  return results;
}

export function getCachedCameraHealth(camera: CctvCamera): CameraHealth {
  const cached = healthCache.get(camera.id);
  if (cached) return cached.health;

  if (camera.streamType === "external") {
    return {
      status: "external",
      checkedAt: new Date().toISOString(),
      playableMode: "none",
      reason:
        "Stream publik langsung belum dibuka — tersedia di portal/aplikasi resmi instansi.",
    };
  }

  return {
    status: "checking",
    checkedAt: new Date().toISOString(),
    playableMode: camera.streamType === "hls" ? "hls" : "iframe",
  };
}
