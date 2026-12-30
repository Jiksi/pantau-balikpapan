"use client";

import { LayoutGrid, MapPin, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CctvPlayer } from "@/components/cctv/cctv-player";
import { StatusBadge } from "@/components/cctv/status-badge";
import { cn } from "@/lib/utils";
import type { EnrichedCctvCamera } from "@/types/cctv";

interface SplitViewPanelProps {
  open: boolean;
  pinnedCameras: EnrichedCctvCamera[];
  suggestedCameras: EnrichedCctvCamera[];
  onClose: () => void;
  onRemovePin: (cameraId: string) => void;
  onAddPin: (cameraId: string) => void;
  onClearAll: () => void;
  onFocusCamera: (camera: EnrichedCctvCamera) => void;
  onRefreshStatus: (cameraId: string) => Promise<void> | void;
}

export function SplitViewPanel({
  open,
  pinnedCameras,
  suggestedCameras,
  onClose,
  onRemovePin,
  onAddPin,
  onClearAll,
  onFocusCamera,
  onRefreshStatus,
}: SplitViewPanelProps) {
  if (!open) return null;

  const slotsRemaining = Math.max(0, 4 - pinnedCameras.length);

  return (
    <div
      role="dialog"
      aria-label="Mode Split-View Pantau Multi CCTV"
      className="fixed inset-0 z-40 flex flex-col bg-background/95 backdrop-blur-xl"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3 md:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LayoutGrid className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold md:text-base">
                Split-View Multi CCTV
              </h2>
              <Badge variant="secondary" className="text-xs">
                {pinnedCameras.length} / 4 kamera
              </Badge>
            </div>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Pantau hingga 4 titik CCTV Balikpapan secara bersamaan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pinnedCameras.length > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearAll}>
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">Kosongkan</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>
            <X className="size-4" />
            Kembali ke Peta
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {pinnedCameras.length === 0 ? (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center gap-5 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border bg-muted/60">
              <LayoutGrid className="size-7 text-muted-foreground" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">
                Belum ada kamera di Split-View
              </h3>
              <p className="text-sm text-muted-foreground">
                Klik tombol <strong>Pin Split-View</strong> pada detail kamera
                di peta, atau pilih cepat dari titik berikut:
              </p>
            </div>
            <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
              {suggestedCameras.slice(0, 6).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onAddPin(cam.id)}
                  className="flex items-center justify-between gap-2 rounded-xl border bg-card p-3 text-left transition hover:border-primary/40 hover:bg-muted/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{cam.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {cam.kecamatan}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge status={cam.health.status} compact />
                    <Plus className="size-4 text-muted-foreground" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "mx-auto grid max-w-7xl gap-4",
              pinnedCameras.length === 1
                ? "max-w-4xl grid-cols-1"
                : "grid-cols-1 lg:grid-cols-2",
            )}
          >
            {pinnedCameras.map((cam) => (
              <div
                key={cam.id}
                className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold">
                        {cam.name}
                      </p>
                      <StatusBadge status={cam.health.status} compact />
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {cam.kecamatan} • {cam.roadName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        onClose();
                        onFocusCamera(cam);
                      }}
                      title="Lihat di peta"
                    >
                      <MapPin className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => onRemovePin(cam.id)}
                      title="Hapus dari Split-View"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="p-2.5">
                  <CctvPlayer
                    camera={cam}
                    compact
                    onRefreshStatus={onRefreshStatus}
                  />
                </div>
              </div>
            ))}

            {/* Quick Add Slot if < 4 */}
            {slotsRemaining > 0 && suggestedCameras.length > 0 && (
              <div className="flex flex-col justify-between rounded-2xl border border-dashed bg-muted/20 p-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">
                    Tambah Kamera ({slotsRemaining} slot tersisa)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pilih cepat titik CCTV lain untuk ditambahkan ke layar ini:
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {suggestedCameras.slice(0, 4).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onAddPin(cam.id)}
                      className="flex items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-2 text-left text-xs transition hover:border-primary/40 hover:bg-muted/60"
                    >
                      <span className="truncate font-medium">{cam.name}</span>
                      <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
