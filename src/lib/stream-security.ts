import { cctvRepository } from "@/lib/cctv-repository";

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^\[?::1\]?$/,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80/i,
];

function isPrivateOrLoopbackHost(hostname: string): boolean {
  return PRIVATE_IP_PATTERNS.some((pattern) => pattern.test(hostname));
}

export interface StreamValidationResult {
  allowed: boolean;
  parsed?: URL;
  reason?: string;
}

/**
 * Validates that a proxied URL is strictly within the registered CCTV allowlist
 * and does not target internal/private network addresses (SSRF protection).
 */
export async function validateProxiedStreamUrl(
  rawUrl: string,
): Promise<StreamValidationResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { allowed: false, reason: "URL tidak valid." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { allowed: false, reason: "Protokol tidak diizinkan." };
  }

  const host = parsed.hostname.toLowerCase();
  const allowLocal = process.env.ALLOW_LOCAL_MEDIA_PROXY === "true";

  if (!allowLocal && isPrivateOrLoopbackHost(host)) {
    return { allowed: false, reason: "Host jaringan privat ditolak." };
  }

  const allowedHosts = await cctvRepository.getAllowedStreamHosts();
  const exactAllowed = allowedHosts.has(host);

  // Also permit subdomains of registered stream domains (e.g., CDN segment hosts)
  const subdomainAllowed = Array.from(allowedHosts).some((allowedHost) => {
    const parts = allowedHost.split(".");
    if (parts.length < 3) return false;
    const parentDomain = parts.slice(-2).join(".");
    return host === parentDomain || host.endsWith(`.${parentDomain}`);
  });

  if (!exactAllowed && !subdomainAllowed) {
    return {
      allowed: false,
      reason: `Host '${host}' tidak terdaftar pada katalog CCTV Balikpapan.`,
    };
  }

  return { allowed: true, parsed };
}

/**
 * Rewrites relative and absolute URIs inside an HLS (.m3u8) manifest so every
 * child playlist, media segment (.ts/.m4s), and encryption key routes safely
 * through `/api/stream`.
 */
export function rewriteHlsManifest(
  manifestText: string,
  baseUrl: string,
  proxyEndpoint = "/api/stream",
): string {
  const resolveAndWrap = (uri: string) => {
    try {
      const absolute = new URL(uri, baseUrl).toString();
      return `${proxyEndpoint}?url=${encodeURIComponent(absolute)}`;
    } catch {
      return uri;
    }
  };

  return manifestText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Rewrite URI="..." attributes on tags like #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          return `URI="${resolveAndWrap(uri)}"`;
        });
      }

      // Segment or variant playlist line
      return resolveAndWrap(trimmed);
    })
    .join("\n");
}
