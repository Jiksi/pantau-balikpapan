import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  rewriteHlsManifest,
  validateProxiedStreamUrl,
} from "@/lib/stream-security";

export async function GET(request: NextRequest) {
  const targetUrl = request.nextUrl.searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json(
      { error: "Parameter 'url' wajib diisi." },
      { status: 400 },
    );
  }

  const validation = await validateProxiedStreamUrl(targetUrl);
  if (!validation.allowed || !validation.parsed) {
    return NextResponse.json(
      { error: validation.reason ?? "URL stream ditolak." },
      { status: 403 },
    );
  }

  const upstreamUrl = validation.parsed.toString();

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PantauBalikpapan/1.0",
        Accept: "*/*",
        Referer: `${validation.parsed.origin}/`,
      },
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: `Sumber CCTV merespons HTTP ${upstream.status}`,
          upstreamStatus: upstream.status,
        },
        { status: upstream.status >= 500 ? 502 : upstream.status },
      );
    }

    const contentType =
      upstream.headers.get("content-type") ?? "application/octet-stream";
    const lowerCt = contentType.toLowerCase();
    const isHlsPlaylist =
      lowerCt.includes("mpegurl") ||
      validation.parsed.pathname.toLowerCase().endsWith(".m3u8");

    if (isHlsPlaylist) {
      const manifest = await upstream.text();
      if (!manifest.includes("#EXTM3U")) {
        return NextResponse.json(
          {
            error:
              "Respons server bukan manifest HLS (.m3u8) yang valid (mungkin offline atau diblokir jaringan).",
          },
          { status: 502 },
        );
      }

      const rewritten = rewriteHlsManifest(
        manifest,
        upstream.url || upstreamUrl,
        "/api/stream",
      );

      return new Response(rewritten, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    // Stream binary video segments (.ts, .m4s), MJPEG, or snapshots directly without RAM buffering
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": lowerCt.includes("multipart")
          ? "no-store"
          : "public, max-age=10",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Timeout saat menghubungi server CCTV."
          : err instanceof Error
            ? err.message
            : "Gagal memuat stream dari server sumber.",
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
