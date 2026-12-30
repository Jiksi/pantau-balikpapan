"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Maximize2,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EnrichedCctvCamera } from "@/types/cctv";

interface CctvPlayerProps {
  camera: EnrichedCctvCamera;
  compact?: boolean;
  onRefreshStatus?: (cameraId: string) => Promise<void> | void;
  className?: string;
}

type PlayerPhase = "loading" | "playing" | "iframe" | "unavailable";

interface PlaybackOutcome {
  sessionKey: string;
  phase: PlayerPhase;
  errorMessage: string | null;
}

export function CctvPlayer({
  camera,
  compact = false,
  onRefreshStatus,
  className,
}: CctvPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const isExternalOnly =
    camera.streamType === "external" || (!camera.streamUrl && !camera.embedUrl);

  const resolvedStreamUrl = camera.streamUrl
    ? camera.useProxy
      ? `/api/stream?url=${encodeURIComponent(camera.streamUrl)}`
      : camera.streamUrl
    : null;

  const isIframePrimary =
    !isExternalOnly &&
    (camera.streamType === "iframe" ||
      (camera.health.playableMode === "iframe" && Boolean(camera.embedUrl)) ||
      (!resolvedStreamUrl && Boolean(camera.embedUrl)));

  const isImageStream =
    !isExternalOnly &&
    (camera.streamType === "mjpeg" || camera.streamType === "snapshot") &&
    Boolean(resolvedStreamUrl);

  const sessionKey = `${camera.id}:${reloadNonce}:${camera.health.playableMode ?? "auto"}:${camera.health.status}`;

  const [outcome, setOutcome] = useState<PlaybackOutcome | null>(null);

  const handleReload = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefreshStatus?.(camera.id);
    } finally {
      setRefreshing(false);
      setReloadNonce((n) => n + 1);
    }
  }, [camera.id, onRefreshStatus]);

  useEffect(() => {
    if (isExternalOnly || isIframePrimary || isImageStream) {
      return;
    }

    const video = videoRef.current;
    if (!video || !resolvedStreamUrl) {
      return;
    }

    let hls: Hls | null = null;
    let cancelled = false;

    const failToFallbackOrError = (reason: string) => {
      if (cancelled) return;
      if (camera.embedUrl && camera.health.status !== "offline") {
        setOutcome({ sessionKey, phase: "iframe", errorMessage: null });
        return;
      }
      setOutcome({ sessionKey, phase: "unavailable", errorMessage: reason });
    };

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        manifestLoadingTimeOut: 9000,
        levelLoadingTimeOut: 9000,
        fragLoadingTimeOut: 10000,
      });

      hls.loadSource(resolvedStreamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (cancelled) return;
        video
          .play()
          .then(() => {
            if (!cancelled) {
              setOutcome({ sessionKey, phase: "playing", errorMessage: null });
            }
          })
          .catch(() => {
            if (!cancelled) {
              setOutcome({ sessionKey, phase: "playing", errorMessage: null });
            }
          });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal || cancelled) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls?.recoverMediaError();
          return;
        }
        hls?.destroy();
        hls = null;
        failToFallbackOrError(
          camera.health.reason ||
            "Stream CCTV sedang offline, timeout, atau diblokir jaringan.",
        );
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = resolvedStreamUrl;
      const onLoaded = () => {
        if (cancelled) return;
        video.play().catch(() => {});
        setOutcome({ sessionKey, phase: "playing", errorMessage: null });
      };
      const onError = () => {
        failToFallbackOrError(
          camera.health.reason || "Gagal memuat stream HLS pada browser ini.",
        );
      };
      video.addEventListener("loadedmetadata", onLoaded);
      video.addEventListener("error", onError);
      return () => {
        cancelled = true;
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
        video.removeAttribute("src");
        video.load();
      };
    } else {
      queueMicrotask(() => {
        failToFallbackOrError("Browser tidak mendukung pemutaran HLS.");
      });
    }

    return () => {
      cancelled = true;
      if (hls) {
        hls.destroy();
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [
    camera.embedUrl,
    camera.health.status,
    camera.health.reason,
    isExternalOnly,
    isIframePrimary,
    isImageStream,
    resolvedStreamUrl,
    sessionKey,
  ]);

  const activeOutcome = outcome?.sessionKey === sessionKey ? outcome : null;

  const phase: PlayerPhase = isExternalOnly
    ? "unavailable"
    : isIframePrimary
      ? "iframe"
      : isImageStream
        ? (activeOutcome?.phase ?? "playing")
        : (activeOutcome?.phase ?? "loading");

  const errorMessage = isExternalOnly
    ? camera.health.reason ||
      "Stream publik langsung belum tersedia dari instansi sumber."
    : activeOutcome?.errorMessage ?? null;

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100",
        className,
      )}
    >
      {/* HLS Video Element */}
      {camera.streamType === "hls" && !isExternalOnly && !isIframePrimary && (
        <video
          ref={videoRef}
          muted={muted}
          playsInline
          autoPlay
          controls={phase === "playing" && !compact}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-300",
            phase === "playing" ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {/* MJPEG / Snapshot Image */}
      {isImageStream && resolvedStreamUrl && phase === "playing" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={reloadNonce}
          src={resolvedStreamUrl}
          alt={`CCTV ${camera.name}`}
          className="h-full w-full object-cover"
          onError={() => {
            setOutcome({
              sessionKey,
              phase: "unavailable",
              errorMessage: "Gagal memuat gambar dari kamera CCTV.",
            });
          }}
        />
      )}

      {/* Official Iframe Embed */}
      {phase === "iframe" && camera.embedUrl && (
        <iframe
          key={reloadNonce}
          src={camera.embedUrl}
          title={`Live CCTV ${camera.name}`}
          className="h-full w-full border-0"
          allow="autoplay; fullscreen"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
      )}

      {/* Loading Overlay */}
      {phase === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950/90 p-4 text-center">
          <Loader2 className="size-6 animate-spin text-emerald-400" />
          <p className="text-xs font-medium text-zinc-300">
            Menghubungkan ke stream CCTV...
          </p>
        </div>
      )}

      {/* Unavailable / Offline / External Fallback Overlay */}
      {phase === "unavailable" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-zinc-900 to-zinc-950 p-4 text-center">
          <div className="flex size-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/90">
            {isExternalOnly ? (
              <AlertCircle className="size-5 text-slate-400" />
            ) : (
              <WifiOff className="size-5 text-rose-400" />
            )}
          </div>
          <div className="max-w-xs space-y-1">
            <p
              className={cn(
                "font-semibold text-zinc-100",
                compact ? "text-xs" : "text-sm",
              )}
            >
              {isExternalOnly
                ? "Tersedia di Portal Resmi"
                : "Offline / Sumber Tidak Tersedia"}
            </p>
            <p
              className={cn(
                "leading-relaxed text-zinc-400",
                compact ? "line-clamp-2 text-[11px]" : "text-xs",
              )}
            >
              {errorMessage ||
                camera.notes ||
                "Kamera sedang tidak dapat dijangkau atau hanya terbuka lewat portal resminya."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!isExternalOnly && (
              <Button
                size={compact ? "xs" : "sm"}
                variant="secondary"
                onClick={handleReload}
                disabled={refreshing}
                className="bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
              >
                <RefreshCw
                  className={cn("size-3.5", refreshing && "animate-spin")}
                />
                Muat Ulang
              </Button>
            )}
            <a
              href={camera.officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 font-medium text-zinc-100 transition-colors hover:bg-zinc-800",
                compact ? "h-6 px-2 text-xs" : "h-7 text-xs",
              )}
            >
              <ExternalLink className="size-3.5" />
              Sumber Resmi
            </a>
          </div>
        </div>
      )}

      {/* Top-Left Live Indicator Overlay when playing */}
      {(phase === "playing" || phase === "iframe") && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Radio className="size-3 animate-pulse text-emerald-400" />
          <span>LIVE</span>
        </div>
      )}

      {/* Quick Overlay Controls when playing */}
      {(phase === "playing" || phase === "iframe") && (
        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          {phase === "playing" && camera.streamType === "hls" && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              className="flex size-7 items-center justify-center rounded-md bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85"
            >
              {muted ? (
                <VolumeX className="size-3.5" />
              ) : (
                <Volume2 className="size-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleReload}
            aria-label="Muat ulang stream"
            className="flex size-7 items-center justify-center rounded-md bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label="Layar penuh"
            className="flex size-7 items-center justify-center rounded-md bg-black/65 text-white backdrop-blur-sm transition hover:bg-black/85"
          >
            <Maximize2 className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
