"use client";

import { useEffect } from "react";
import {
  Check,
  ExternalLink,
  LayoutGrid,
  MapPin,
  Navigation,
  RefreshCw,
  Share2,
  Star,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { CctvPlayer } from "@/components/cctv/cctv-player";
import { StatusBadge } from "@/components/cctv/status-badge";
import { formatDistanceKm } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { CATEGORY_META, type EnrichedCctvCamera } from "@/types/cctv";

interface CameraDetailPanelProps {
  camera: EnrichedCctvCamera | null;
  distanceKm?: number | null;
  isFavorite: boolean;
  isPinned: boolean;
  canPinMore: boolean;
  onClose: () => void;
  onToggleFavorite: (cameraId: string) => void;
  onTogglePin: (cameraId: string) => void;
  onShare: (camera: EnrichedCctvCamera) => void;
  onRefreshStatus: (cameraId: string) => Promise<void> | void;
  onFocusOnMap: (camera: EnrichedCctvCamera) => void;
}

export function CameraDetailPanel({
  camera,
  distanceKm,
  isFavorite,
  isPinned,
  canPinMore,
  onClose,
  onToggleFavorite,
  onTogglePin,
  onShare,
  onRefreshStatus,
  onFocusOnMap,
}: CameraDetailPanelProps) {
  useEffect(() => {
    if (!camera) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [camera, onClose]);

  if (!camera) return null;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${camera.latitude},${camera.longitude}`;
  const checkedTime = new Date(camera.health.checkedAt).toLocaleTimeString(
    "id-ID",
    { hour: "2-digit", minute: "2-digit" },
  );

  return (
    <aside
      aria-label={`Detail CCTV ${camera.name}`}
      className={cn(
        "fixed z-30 flex flex-col border bg-background/95 shadow-2xl backdrop-blur-xl transition-all duration-200",
        // Mobile: bottom sheet drawer
        "inset-x-0 bottom-0 max-h-[82dvh] rounded-t-2xl border-t",
        // Desktop: floating right inspector panel (doesn't block clicking other map pins!)
        "md:inset-x-auto md:top-16 md:right-3 md:bottom-3 md:w-[420px] md:max-h-none md:rounded-2xl md:border",
      )}
    >
      {/* Mobile drag indicator */}
      <div className="flex justify-center pt-2 pb-1 md:hidden">
        <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-4 pt-2 pb-3 md:pt-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={camera.health.status} />
            <Badge variant="secondary" className="text-[11px] font-normal">
              {CATEGORY_META[camera.category].shortLabel}
            </Badge>
            {distanceKm != null && (
              <Badge variant="outline" className="text-[11px] font-normal">
                {formatDistanceKm(distanceKm)}
              </Badge>
            )}
          </div>
          <h2 className="text-base font-semibold leading-snug text-foreground">
            {camera.name}
          </h2>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{camera.roadName}</span>
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Tutup panel CCTV"
          className="shrink-0"
        >
          <X className="size-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="space-y-4">
          {/* Live Stream Player */}
          <CctvPlayer
            camera={camera}
            onRefreshStatus={onRefreshStatus}
            className="shadow-md"
          />

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={isPinned ? "default" : "outline"}
              size="sm"
              onClick={() => onTogglePin(camera.id)}
              disabled={!isPinned && !canPinMore}
              className="w-full justify-center"
            >
              {isPinned ? (
                <>
                  <Check className="size-3.5" />
                  Di Split-View
                </>
              ) : (
                <>
                  <LayoutGrid className="size-3.5" />
                  Pin Split-View
                </>
              )}
            </Button>

            <Button
              variant={isFavorite ? "secondary" : "outline"}
              size="sm"
              onClick={() => onToggleFavorite(camera.id)}
              className="w-full justify-center"
            >
              <Star
                className={cn(
                  "size-3.5",
                  isFavorite && "fill-amber-400 text-amber-500",
                )}
              />
              {isFavorite ? "Tersimpan" : "Favorit"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onShare(camera)}
              className="w-full justify-center"
            >
              <Share2 className="size-3.5" />
              Bagikan Link
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onFocusOnMap(camera)}
              className="w-full justify-center"
            >
              <Navigation className="size-3.5" />
              Fokus di Peta
            </Button>
          </div>

          <Separator />

          {/* Description & Metadata */}
          <div className="space-y-3 text-xs">
            <p className="leading-relaxed text-muted-foreground">
              {camera.description}
            </p>

            <dl className="grid grid-cols-[110px_1fr] gap-y-2 rounded-xl border bg-muted/40 p-3">
              <dt className="text-muted-foreground">Kecamatan</dt>
              <dd className="font-medium text-foreground">{camera.kecamatan}</dd>

              <dt className="text-muted-foreground">Penyedia</dt>
              <dd className="font-medium text-foreground">{camera.provider}</dd>

              <dt className="text-muted-foreground">Koordinat</dt>
              <dd className="font-mono text-[11px] text-foreground">
                {camera.latitude.toFixed(5)}, {camera.longitude.toFixed(5)}
              </dd>

              <dt className="text-muted-foreground">Cek Terakhir</dt>
              <dd className="flex items-center gap-2 text-foreground">
                <span>
                  {checkedTime}
                  {camera.health.latencyMs
                    ? ` (${camera.health.latencyMs} ms)`
                    : ""}
                </span>
                {camera.streamType !== "external" && (
                  <button
                    type="button"
                    onClick={() => onRefreshStatus(camera.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <RefreshCw className="size-3" />
                    Cek ulang
                  </button>
                )}
              </dd>
            </dl>

            {camera.notes && (
              <div className="rounded-xl border border-border/70 bg-card p-3 text-[11px] leading-relaxed text-muted-foreground">
                {camera.notes}
              </div>
            )}

            {/* External links */}
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={camera.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-muted"
              >
                <ExternalLink className="size-3.5" />
                Portal Resmi
              </a>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-muted"
              >
                <MapPin className="size-3.5" />
                Google Maps
              </a>
            </div>
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
}
