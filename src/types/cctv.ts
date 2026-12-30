export type Kecamatan =
  | "Balikpapan Kota"
  | "Balikpapan Selatan"
  | "Balikpapan Tengah"
  | "Balikpapan Utara"
  | "Balikpapan Timur"
  | "Balikpapan Barat";

export type CctvCategory =
  | "lalu-lintas"
  | "rawan-banjir"
  | "tol-akses"
  | "ruang-publik";

export type StreamType = "hls" | "mjpeg" | "snapshot" | "iframe" | "external";

export type CameraHealthStatus = "online" | "offline" | "external" | "checking";

export interface CctvCamera {
  id: string;
  slug: string;
  name: string;
  roadName: string;
  kecamatan: Kecamatan;
  category: CctvCategory;
  provider: string;
  description: string;
  latitude: number;
  longitude: number;
  streamType: StreamType;
  /** Direct playable media stream URL (HLS .m3u8, MJPEG, or snapshot JPEG) */
  streamUrl?: string;
  /** Optional official web player iframe URL (fallback or primary for iframe type) */
  embedUrl?: string;
  /** Official public portal URL for attribution and fallback when offline */
  officialSourceUrl: string;
  /** Route media stream through /api/stream server proxy to avoid CORS / mixed content */
  useProxy?: boolean;
  /** Optional BPJT camera_id to dynamically refresh Tol Balsam stream tokens */
  bpjtCameraId?: string;
  tags?: string[];
  notes?: string;
}

export interface CameraHealth {
  status: CameraHealthStatus;
  checkedAt: string;
  latencyMs?: number;
  reason?: string;
  /** Preferred playback mode based on live probe */
  playableMode?: "hls" | "iframe" | "mjpeg" | "snapshot" | "none";
}

export interface EnrichedCctvCamera extends CctvCamera {
  health: CameraHealth;
}

export const KECAMATAN_LIST: Kecamatan[] = [
  "Balikpapan Kota",
  "Balikpapan Selatan",
  "Balikpapan Tengah",
  "Balikpapan Utara",
  "Balikpapan Timur",
  "Balikpapan Barat",
];

export const CATEGORY_META: Record<
  CctvCategory,
  { label: string; shortLabel: string; description: string }
> = {
  "lalu-lintas": {
    label: "Lalu Lintas & Simpang",
    shortLabel: "Lalu Lintas",
    description: "Simpang APILL, koridor protokol, dan jalur padat kendaraan",
  },
  "rawan-banjir": {
    label: "Rawan Banjir & Genangan",
    shortLabel: "Rawan Banjir",
    description: "Titik rawan genangan air dan drainase utama saat hujan deras",
  },
  "tol-akses": {
    label: "Tol & Akses Utama",
    shortLabel: "Tol & Akses",
    description: "Tol Balikpapan–Samarinda (Balsam), bandara, dan pelabuhan",
  },
  "ruang-publik": {
    label: "Ruang & Layanan Publik",
    shortLabel: "Ruang Publik",
    description: "Fasilitas publik, kawasan terbuka, dan layanan masyarakat",
  },
};
