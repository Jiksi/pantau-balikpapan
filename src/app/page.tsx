import { Suspense } from "react";
import { BALIKPAPAN_CAMERAS } from "@/data/balikpapan-cctv";
import { PantauShell } from "@/components/cctv/pantau-shell";
import type { EnrichedCctvCamera } from "@/types/cctv";

function buildInitialCameras(): EnrichedCctvCamera[] {
  const checkedAt = "2026-01-01T00:00:00.000Z";
  return BALIKPAPAN_CAMERAS.map((cam) => ({
    ...cam,
    health:
      cam.streamType === "external"
        ? {
            status: "external",
            checkedAt,
            playableMode: "none",
            reason:
              "Stream publik langsung belum dibuka — tersedia di portal/aplikasi resmi instansi.",
          }
        : {
            status: "checking",
            checkedAt,
            playableMode: cam.streamType === "hls" ? "hls" : "iframe",
          },
  }));
}

export default function HomePage() {
  const initialCameras = buildInitialCameras();
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh w-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Memuat peta Pantau Balikpapan...
        </div>
      }
    >
      <PantauShell initialCameras={initialCameras} />
    </Suspense>
  );
}
