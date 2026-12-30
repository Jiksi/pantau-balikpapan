import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  checkAllCamerasHealth,
  getCachedCameraHealth,
} from "@/lib/camera-health";
import { cctvRepository } from "@/lib/cctv-repository";
import type { EnrichedCctvCamera } from "@/types/cctv";

export async function GET(request: NextRequest) {
  const includeLiveCheck =
    request.nextUrl.searchParams.get("probe") === "1" ||
    request.nextUrl.searchParams.get("refresh") === "1";
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";

  const cameras = await cctvRepository.getAllCameras();
  const healthMap = includeLiveCheck
    ? await checkAllCamerasHealth(cameras, forceRefresh)
    : null;

  const enriched: EnrichedCctvCamera[] = cameras.map((camera) => ({
    ...camera,
    health: healthMap ? healthMap[camera.id] : getCachedCameraHealth(camera),
  }));

  return NextResponse.json(
    {
      cameras: enriched,
      total: enriched.length,
      updatedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
