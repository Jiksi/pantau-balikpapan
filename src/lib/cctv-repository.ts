import { BALIKPAPAN_CAMERAS } from "@/data/balikpapan-cctv";
import type { CctvCamera } from "@/types/cctv";

/**
 * Modular repository layer for CCTV data.
 *
 * Saat ini membaca dari konfigurasi terstruktur `BALIKPAPAN_CAMERAS` + sinkronisasi
 * ringan token stream BPJT (cached 15 menit). Jika suatu saat ingin migrasi ke
 * SQLite / PostgreSQL (Drizzle/Prisma), cukup ubah implementasi di file ini tanpa
 * mengubah API route maupun komponen UI.
 */
export interface CctvRepository {
  getAllCameras(): Promise<CctvCamera[]>;
  getCameraBySlug(slug: string): Promise<CctvCamera | null>;
  getCameraById(id: string): Promise<CctvCamera | null>;
  getAllowedStreamHosts(): Promise<Set<string>>;
}

interface BpjtStreamRecord {
  camera_id?: string;
  streamhls?: string;
  stream?: string;
  status?: string;
}

const BPJT_SYNC_TTL_MS = 15 * 60 * 1000;
let bpjtCache: {
  fetchedAt: number;
  byCameraId: Record<string, BpjtStreamRecord>;
} | null = null;

async function fetchBpjtBalsamMap(): Promise<Record<string, BpjtStreamRecord>> {
  const now = Date.now();
  if (bpjtCache && now - bpjtCache.fetchedAt < BPJT_SYNC_TTL_MS) {
    return bpjtCache.byCameraId;
  }

  try {
    const res = await fetch("https://bpjt.pu.go.id/cctv", {
      headers: { "User-Agent": "PantauBalikpapan/1.0" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const match = html.match(/const allStreams = (\{[\s\S]*?\});/);
    if (!match) throw new Error("allStreams payload not found");

    const allStreams = JSON.parse(match[1]) as Record<
      string,
      BpjtStreamRecord[]
    >;
    const balsam = allStreams["31"] ?? [];
    const byCameraId: Record<string, BpjtStreamRecord> = {};
    for (const item of balsam) {
      if (item.camera_id) {
        byCameraId[String(item.camera_id)] = item;
      }
    }

    bpjtCache = { fetchedAt: now, byCameraId };
    return byCameraId;
  } catch {
    // Graceful fallback to last cache or static catalog
    return bpjtCache?.byCameraId ?? {};
  }
}

class StaticWithLiveSyncCctvRepository implements CctvRepository {
  async getAllCameras(): Promise<CctvCamera[]> {
    const bpjtMap = await fetchBpjtBalsamMap();

    return BALIKPAPAN_CAMERAS.map((cam) => {
      if (!cam.bpjtCameraId) return cam;
      const liveRecord = bpjtMap[cam.bpjtCameraId];
      if (!liveRecord) return cam;

      return {
        ...cam,
        streamUrl: liveRecord.streamhls || cam.streamUrl,
      };
    });
  }

  async getCameraBySlug(slug: string): Promise<CctvCamera | null> {
    const cameras = await this.getAllCameras();
    return cameras.find((c) => c.slug === slug) ?? null;
  }

  async getCameraById(id: string): Promise<CctvCamera | null> {
    const cameras = await this.getAllCameras();
    return cameras.find((c) => c.id === id) ?? null;
  }

  async getAllowedStreamHosts(): Promise<Set<string>> {
    const cameras = await this.getAllCameras();
    const hosts = new Set<string>();
    for (const cam of cameras) {
      for (const candidate of [cam.streamUrl, cam.embedUrl]) {
        if (!candidate) continue;
        try {
          const parsed = new URL(candidate);
          hosts.add(parsed.hostname.toLowerCase());
        } catch {
          // ignore invalid URL
        }
      }
    }
    // Optional comma-separated extra media hosts (e.g. MediaMTX on VPS)
    const extra = process.env.EXTRA_ALLOWED_STREAM_HOSTS ?? "";
    for (const raw of extra.split(",")) {
      const host = raw.trim().toLowerCase();
      if (host) hosts.add(host);
    }
    return hosts;
  }
}

export const cctvRepository: CctvRepository =
  new StaticWithLiveSyncCctvRepository();
