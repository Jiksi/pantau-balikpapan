# Pantau Balikpapan

Aplikasi peta interaktif untuk mengumpulkan dan memantau CCTV publik di wilayah **Kota Balikpapan** dan koridor **Tol Balikpapan–Samarinda (Balsam)**. Dibangun menggunakan **Next.js (App Router)**, **shadcn/ui**, dan **mapcn** (MapLibre GL).

## Fitur Utama

- **Peta Interaktif `mapcn` Full-Screen** dengan clustering otomatis saat zoom-out, marker berkode warna status (**Hijau** = Live, **Merah** = Offline, **Abu-abu** = Portal Resmi), dan sinkronisasi otomatis tema **Light/Dark**.
- **Pencarian & Filter Lengkap**: cari berdasarkan nama simpang/jalan, filter per **6 Kecamatan** di Balikpapan, kategori (**Lalu Lintas**, **Rawan Banjir**, **Tol & Akses**, **Ruang Publik**), hanya Live, serta daftar **Favorit** (`localStorage`).
- **Lokasi Saya (CCTV Terdekat)**: gunakan GPS browser untuk menandai lokasi Anda di peta dan mengurutkan titik CCTV dari jarak terdekat.
- **Single-View & Split-View (Maks 4 Kamera)**: klik marker untuk langsung menonton stream inline (HLS / MJPEG / Snapshot / Iframe), atau pin hingga 4 kamera sekaligus ke mode grid 2×2.
- **Share Deep Link**: salin link langsung ke titik CCTV tertentu (`/?cctv=<slug>`).
- **Proxy Stream & Cek Status Server-Side**:
  - `GET /api/stream?url=...` — proxy HLS (`.m3u8` + segment rewriting) & media stream untuk mengatasi CORS/HTTP mixed-content, dilindungi SSRF allowlist sesuai katalog kamera.
  - `GET /api/status` & `GET /api/cameras?probe=1` — pengecekan status online/offline otomatis dengan cache di server (90 detik) + sinkronisasi ringan metadata Tol Balsam dari BPJT.

## Menjalankan Secara Lokal

```bash
pnpm install
pnpm dev
```

Buka `http://localhost:3000`.

## Self-Host di VPS dengan Docker

```bash
cp .env.example .env
docker compose up -d --build
```

Aplikasi akan berjalan di port `3000` (siap diletakkan di belakang Nginx / Caddy / Traefik untuk HTTPS).

## Menambah / Mengubah Titik CCTV

Semua data titik CCTV disimpan secara terstruktur di `src/data/balikpapan-cctv.ts` dan diakses melalui lapisan repository modular `src/lib/cctv-repository.ts`.

- Untuk menambahkan stream HLS publik baru (termasuk dari MediaMTX/RTSP di VPS), cukup tambahkan entri baru atau ubah `streamType: "hls"` beserta `streamUrl` pada `src/data/balikpapan-cctv.ts`.
- Jika di masa depan ingin bermigrasi ke **SQLite / PostgreSQL (Drizzle/Prisma)**, cukup ganti implementasi `CctvRepository` di `src/lib/cctv-repository.ts` tanpa mengubah UI atau API route.
