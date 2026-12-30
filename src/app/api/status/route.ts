import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  checkAllCamerasHealth,
  checkCameraHealth,
} from "@/lib/camera-health";
import { cctvRepository } from "@/lib/cctv-repository";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";

  if (id) {
    const camera = await cctvRepository.getCameraById(id);
    if (!camera) {
      return NextResponse.json(
        { error: "Kamera tidak ditemukan." },
        { status: 404 },
      );
    }
    const health = await checkCameraHealth(camera, forceRefresh);
    return NextResponse.json(
      {
        checkedAt: new Date().toISOString(),
        statuses: { [camera.id]: health },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const cameras = await cctvRepository.getAllCameras();
  const statuses = await checkAllCamerasHealth(cameras, forceRefresh);

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      statuses,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
