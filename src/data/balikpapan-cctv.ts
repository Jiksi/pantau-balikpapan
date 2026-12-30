import type { CctvCamera } from "@/types/cctv";

/**
 * Daftar titik CCTV resmi di wilayah Kota Balikpapan & Koridor Tol Balikpapan-Samarinda.
 *
 * Struktur data ini dipisahkan agar mudah dikelola lewat Git maupun dimigrasi ke
 * database (SQLite/PostgreSQL) lewat src/lib/cctv-repository.ts di kemudian hari.
 *
 * Catatan sumber:
 * - ACO Badilag MA RI (PA Balikpapan): stream publik resmi HLS (.m3u8) & AntMedia embed.
 * - BPJT / Jasa Marga Tol Balsam: koordinat GPS & endpoint HLS/JID resmi dari bpjt.pu.go.id/cctv.
 * - Dishub / ATCS / B-Connect Kota Balikpapan: titik strategis terverifikasi di 6 kecamatan;
 *   sebagian besar stream publik Dishub saat ini hanya diakses melalui portal/aplikasi B-Connect
 *   sehingga berstatus "external" sampai stream HLS/MediaMTX terbuka ditambahkan di sini.
 */
export const BALIKPAPAN_CAMERAS: CctvCamera[] = [
  // =========================================================================
  // 1. LIVE PUBLIC STREAMS — ACO BADILAG MA RI (PA BALIKPAPAN)
  // =========================================================================
  {
    id: "pa-bpn-ptsp",
    slug: "pa-balikpapan-ptsp",
    name: "PA Balikpapan — Layanan PTSP",
    roadName: "Jl. Jenderal Sudirman No. 1, Damai",
    kecamatan: "Balikpapan Kota",
    category: "ruang-publik",
    provider: "ACO Badilag MA RI (PA Balikpapan)",
    description:
      "Kamera pemantauan publik resmi area Pelayanan Terpadu Satu Pintu (PTSP) Pengadilan Agama Balikpapan.",
    latitude: -1.27495,
    longitude: 116.84765,
    streamType: "hls",
    streamUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/streams/025517965601035392821936.m3u8",
    embedUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/play.html?name=025517965601035392821936",
    officialSourceUrl: "https://cctv.badilag.net/",
    useProxy: true,
    tags: ["ptsp", "pengadilan agama", "sudirman", "publik", "live"],
    notes: "Stream HLS publik resmi dari Access CCTV Online (ACO) Ditjen Badilag MA RI.",
  },
  {
    id: "pa-bpn-sidang",
    slug: "pa-balikpapan-ruang-tunggu-sidang",
    name: "PA Balikpapan — Ruang Tunggu Sidang",
    roadName: "Jl. Jenderal Sudirman No. 1, Damai",
    kecamatan: "Balikpapan Kota",
    category: "ruang-publik",
    provider: "ACO Badilag MA RI (PA Balikpapan)",
    description:
      "Pantauan kondisi antrean dan ruang tunggu sidang Pengadilan Agama Kota Balikpapan secara real-time.",
    latitude: -1.27525,
    longitude: 116.84795,
    streamType: "hls",
    streamUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/streams/542416486382313450893004.m3u8",
    embedUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/play.html?name=542416486382313450893004",
    officialSourceUrl: "https://cctv.badilag.net/",
    useProxy: true,
    tags: ["sidang", "pengadilan agama", "sudirman", "publik", "live"],
    notes: "Stream HLS publik resmi dari Access CCTV Online (ACO) Ditjen Badilag MA RI.",
  },
  {
    id: "pa-bpn-parkir",
    slug: "pa-balikpapan-halaman-parkir",
    name: "PA Balikpapan — Halaman Parkir & Mushola",
    roadName: "Jl. Jenderal Sudirman No. 1, Damai",
    kecamatan: "Balikpapan Kota",
    category: "ruang-publik",
    provider: "ACO Badilag MA RI (PA Balikpapan)",
    description:
      "Pantauan area halaman parkir, kantin, dan mushola Pengadilan Agama Balikpapan (berguna cek cuaca & hujan di area Sudirman).",
    latitude: -1.27545,
    longitude: 116.84735,
    streamType: "hls",
    streamUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/streams/337836458703411916337656.m3u8",
    embedUrl:
      "https://pabalikpapan.cctvbadilag2.my.id/307199PABALIKPAPAN/play.html?name=337836458703411916337656",
    officialSourceUrl: "https://cctv.badilag.net/",
    useProxy: true,
    tags: ["parkir", "cuaca", "sudirman", "pengadilan agama", "live"],
    notes: "Stream HLS publik resmi dari Access CCTV Online (ACO) Ditjen Badilag MA RI.",
  },

  // =========================================================================
  // 2. TOL BALIKPAPAN–SAMARINDA (BALSAM) — BPJT / JASA MARGA (EXACT GPS)
  // =========================================================================
  {
    id: "balsam-km-02",
    slug: "tol-balsam-km-02-manggar",
    name: "Tol Balsam KM 02+000 (Manggar)",
    roadName: "Jalan Tol Balikpapan–Samarinda KM 02+000, Manggar",
    kecamatan: "Balikpapan Timur",
    category: "tol-akses",
    provider: "BPJT Kementerian PU / Jasa Marga",
    description:
      "Kamera pantau pintu masuk & ruas awal Tol Balikpapan–Samarinda kawasan Manggar menuju arah Karang Joang / Samarinda.",
    latitude: -1.2186539,
    longitude: 116.9456698,
    streamType: "hls",
    streamUrl:
      "https://jmlive.jasamarga.com/hls/31/47f956e6-276a-4605-a294-efa34989f5e1/index.m3u8",
    officialSourceUrl: "https://bpjt.pu.go.id/cctv",
    useProxy: true,
    bpjtCameraId: "12730",
    tags: ["tol", "balsam", "manggar", "gerbang tol", "samarinda"],
    notes: "Terdaftar di portal resmi BPJT (Ruas 31 — Balikpapan–Samarinda). Ketersediaan stream bergantung pada server HLS Jasa Marga.",
  },
  {
    id: "balsam-km-05",
    slug: "tol-balsam-km-05-lamaru-manggar",
    name: "Tol Balsam KM 05+500 (Manggar – Karang Joang)",
    roadName: "Jalan Tol Balikpapan–Samarinda KM 05+500",
    kecamatan: "Balikpapan Timur",
    category: "tol-akses",
    provider: "BPJT Kementerian PU / Jasa Marga",
    description:
      "Pemantauan arus kendaraan di Seksi 5 Tol Balsam antara Gerbang Tol Manggar dan Simpang Susun Karang Joang.",
    latitude: -1.1995152,
    longitude: 116.9207478,
    streamType: "hls",
    streamUrl:
      "https://jmlive.jasamarga.com/hls/31/50a20649-7dc3-492f-97c3-8bd5505f7630/index.m3u8",
    officialSourceUrl: "https://bpjt.pu.go.id/cctv",
    useProxy: true,
    bpjtCameraId: "12732",
    tags: ["tol", "balsam", "manggar", "karang joang"],
  },
  {
    id: "balsam-km-13",
    slug: "tol-balsam-km-13-karang-joang",
    name: "Tol Balsam KM 13+400 (Karang Joang)",
    roadName: "Jalan Tol Balikpapan–Samarinda KM 13+400, Karang Joang",
    kecamatan: "Balikpapan Utara",
    category: "tol-akses",
    provider: "BPJT Kementerian PU / Jasa Marga",
    description:
      "Titik strategis Simpang Susun Karang Joang (KM 13), penghubung utama menuju Samarinda, Kariangau, dan akses Tol IKN.",
    latitude: -1.1455622,
    longitude: 116.9007823,
    streamType: "hls",
    streamUrl:
      "https://jmlive.jasamarga.com/hls/31/aa9939a4-5ff4-4430-8f38-780b54bf6cb0/index.m3u8",
    officialSourceUrl: "https://bpjt.pu.go.id/cctv",
    useProxy: true,
    bpjtCameraId: "12734",
    tags: ["tol", "balsam", "karang joang", "km 13", "ikn"],
  },
  {
    id: "balsam-km-20",
    slug: "tol-balsam-km-20-koridor-utara",
    name: "Tol Balsam KM 20+000 (Koridor Utara)",
    roadName: "Jalan Tol Balikpapan–Samarinda KM 20+000",
    kecamatan: "Balikpapan Utara",
    category: "tol-akses",
    provider: "BPJT Kementerian PU / Jasa Marga",
    description:
      "Pantauan lalu lintas ruas Tol Balikpapan–Samarinda KM 20 perbatasan utara Balikpapan menuju Samboja.",
    latitude: -1.0985794,
    longitude: 116.9367416,
    streamType: "hls",
    streamUrl:
      "https://jmlive.jasamarga.com/hls/31/ac3e9de7-b576-422e-90ce-b4ebf8bb038a/index.m3u8",
    officialSourceUrl: "https://bpjt.pu.go.id/cctv",
    useProxy: true,
    bpjtCameraId: "12723",
    tags: ["tol", "balsam", "samboja", "samarinda"],
  },
  {
    id: "balsam-km-22",
    slug: "tol-balsam-km-22-samboja",
    name: "Tol Balsam KM 22+000 (Arah Samboja)",
    roadName: "Jalan Tol Balikpapan–Samarinda KM 22+000",
    kecamatan: "Balikpapan Utara",
    category: "tol-akses",
    provider: "BPJT Kementerian PU / Jasa Marga",
    description:
      "Titik pantau KM 22+000 pada koridor penghubung Balikpapan–Samboja–IKN.",
    latitude: -1.0820518,
    longitude: 116.9422632,
    streamType: "hls",
    streamUrl:
      "https://jmlive.jasamarga.com/hls/31/29cfce8f-dda4-401d-a7ae-4c13d35220c7/index.m3u8",
    officialSourceUrl: "https://bpjt.pu.go.id/cctv",
    useProxy: true,
    bpjtCameraId: "12724",
    tags: ["tol", "balsam", "samboja"],
  },

  // =========================================================================
  // 3. DISHUB / ATCS / B-CONNECT KOTA BALIKPAPAN — 6 KECAMATAN
  // =========================================================================
  // --- Balikpapan Utara ---
  {
    id: "atcs-muara-rapak",
    slug: "simpang-muara-rapak",
    name: "Simpang Muara Rapak",
    roadName: "Jl. Soekarno-Hatta × Jl. Ahmad Yani (Tanjakan Rapak)",
    kecamatan: "Balikpapan Utara",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Persimpangan tersibuk di Balikpapan Utara yang menghubungkan jalur angkutan berat Soekarno-Hatta menuju pusat kota dan Kampung Baru.",
    latitude: -1.24495,
    longitude: 116.84275,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["rapak", "muara rapak", "soekarno hatta", "atcs", "macet"],
    notes:
      "Kamera ATCS resmi Dishub Kota Balikpapan. Akses live saat ini dikelola melalui ekosistem B-Connect Dishub Balikpapan.",
  },
  {
    id: "atcs-kampung-timur",
    slug: "simpang-kampung-timur",
    name: "Simpang Kampung Timur",
    roadName: "Jl. Soekarno-Hatta × Jl. MT Haryono",
    kecamatan: "Balikpapan Utara",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Simpang utama penghubung Jl. Soekarno-Hatta KM 1,5 dengan koridor Jl. MT Haryono menuju Balikpapan Baru.",
    latitude: -1.2361,
    longitude: 116.8511,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["kampung timur", "mt haryono", "soekarno hatta", "atcs"],
    notes: "Titik ATCS resmi Dishub Kota Balikpapan (B-Connect).",
  },
  {
    id: "atcs-grand-city-km7",
    slug: "akses-grand-city-km-7",
    name: "Akses Grand City & KM 7",
    roadName: "Jl. Soekarno-Hatta KM 7, Graha Indah",
    kecamatan: "Balikpapan Utara",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pemantauan arus lalu lintas jalur nasional Soekarno-Hatta dan akses keluar-masuk kawasan Grand City.",
    latitude: -1.2015,
    longitude: 116.8669,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["grand city", "km 7", "soekarno hatta", "graha indah"],
  },
  {
    id: "atcs-pos-km13",
    slug: "pos-pantau-km-13-karang-joang",
    name: "Pos Pantau KM 13 Karang Joang",
    roadName: "Jl. Soekarno-Hatta KM 13 (Simpang Kariangau)",
    kecamatan: "Balikpapan Utara",
    category: "tol-akses",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Gerbang darat utara Balikpapan yang memantau kendaraan berat lintas Samarinda, akses Tol Balsam KM 13, dan jalur Kariangau.",
    latitude: -1.1489,
    longitude: 116.8904,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["km 13", "karang joang", "truk", "pos pantau"],
  },
  {
    id: "atcs-pattimura",
    slug: "simpang-pattimura-batu-ampar",
    name: "Simpang Jl. Pattimura (Batu Ampar)",
    roadName: "Jl. Pattimura × Jl. Soekarno-Hatta, Batu Ampar",
    kecamatan: "Balikpapan Utara",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Titik pantau kawasan Terminal Batu Ampar dan arus kendaraan angkutan barang menuju Balikpapan Barat.",
    latitude: -1.2279,
    longitude: 116.8548,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["pattimura", "batu ampar", "terminal"],
  },

  // --- Balikpapan Selatan ---
  {
    id: "atcs-simpang-dome",
    slug: "simpang-bscc-dome",
    name: "Simpang BSCC Dome (Ruhui Rahayu)",
    roadName: "Jl. Ruhui Rahayu × Jl. Syarifuddin Yoes",
    kecamatan: "Balikpapan Selatan",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Persimpangan utama kawasan Balikpapan Sport & Convention Center (Dome) dan akses menuju Ring Road & Sepinggan.",
    latitude: -1.2463,
    longitude: 116.8891,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["dome", "ruhui rahayu", "syarifuddin yoes", "atcs"],
  },
  {
    id: "atcs-bandara-sepinggan",
    slug: "simpang-bandara-sepinggan",
    name: "Simpang Bandara SAMS Sepinggan",
    roadName: "Jl. Marsma R. Iswahyudi (Akses Bandara Sepinggan)",
    kecamatan: "Balikpapan Selatan",
    category: "tol-akses",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pemantauan arus lalu lintas pintu masuk-keluar Bandara Internasional Sultan Aji Muhammad Sulaiman Sepinggan.",
    latitude: -1.2673,
    longitude: 116.8939,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["bandara", "sepinggan", "sams", "iswahyudi"],
  },
  {
    id: "atcs-balikpapan-baru",
    slug: "simpang-balikpapan-baru",
    name: "Simpang Balikpapan Baru (MT Haryono)",
    roadName: "Jl. MT Haryono (Depan Mall Fantasi / Balikpapan Baru)",
    kecamatan: "Balikpapan Selatan",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pantauan jalur padat MT Haryono kawasan bisnis dan perumahan Balikpapan Baru.",
    latitude: -1.2435,
    longitude: 116.8669,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["balikpapan baru", "mt haryono", "bb"],
  },
  {
    id: "banjir-simpang-bds",
    slug: "simpang-bds-syarifuddin-yoes",
    name: "Simpang BDS — Jl. Syarifuddin Yoes",
    roadName: "Jl. Syarifuddin Yoes × Jl. Ruhui Rahayu (Kawasan BDS)",
    kecamatan: "Balikpapan Selatan",
    category: "rawan-banjir",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Titik pantau kepadatan lalu lintas sekaligus pemantauan potensi genangan air kawasan BDS / Sepinggan saat hujan deras.",
    latitude: -1.2528,
    longitude: 116.8976,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["bds", "banjir", "genangan", "syarifuddin yoes"],
  },
  {
    id: "banjir-mt-haryono-global",
    slug: "koridor-mt-haryono-global-sport",
    name: "Koridor MT Haryono (Depan Global Sport)",
    roadName: "Jl. MT Haryono, Damai Bahagia",
    kecamatan: "Balikpapan Selatan",
    category: "rawan-banjir",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Salah satu titik prioritas pemantauan genangan/banjir di koridor utama Jl. MT Haryono menuju Ring Road.",
    latitude: -1.2512,
    longitude: 116.8712,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["mt haryono", "banjir", "genangan", "global sport", "ring road"],
  },

  // --- Balikpapan Kota ---
  {
    id: "atcs-plaza-balikpapan",
    slug: "simpang-plaza-balikpapan",
    name: "Simpang Plaza Balikpapan (Jl. Sudirman)",
    roadName: "Jl. Jenderal Sudirman, Klandasan Ilir",
    kecamatan: "Balikpapan Kota",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Kawasan tertib lalu lintas Jl. Jenderal Sudirman di sekitar Plaza Balikpapan dan Balikpapan Superblock.",
    latitude: -1.2775,
    longitude: 116.8359,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["plaza balikpapan", "sudirman", "klandasan", "pusat kota"],
  },
  {
    id: "atcs-lapangan-merdeka",
    slug: "kawasan-lapangan-merdeka",
    name: "Kawasan Lapangan Merdeka & Klandasan",
    roadName: "Jl. Jenderal Sudirman, Prapatan",
    kecamatan: "Balikpapan Kota",
    category: "ruang-publik",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pemantauan ruang publik Lapangan Merdeka, kawasan pantai Klandasan, dan jalur protokol pusat kota.",
    latitude: -1.2794,
    longitude: 116.8211,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["lapangan merdeka", "melawai", "sudirman", "ruang publik"],
  },
  {
    id: "atcs-pelabuhan-semayang",
    slug: "akses-pelabuhan-semayang",
    name: "Akses Pelabuhan Semayang",
    roadName: "Jl. Yos Sudarso, Prapatan",
    kecamatan: "Balikpapan Kota",
    category: "tol-akses",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Titik pantau arus penumpang dan kendaraan di depan Pelabuhan Penumpang Semayang (kapal Pelni & laut domestik).",
    latitude: -1.2756,
    longitude: 116.8091,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["pelabuhan", "semayang", "yos sudarso", "pelni"],
  },
  {
    id: "banjir-simpang-dam",
    slug: "simpang-dam-mt-haryono",
    name: "Simpang DAM (MT Haryono – Sudirman)",
    roadName: "Jl. MT Haryono × Jl. Jenderal Sudirman, Damai",
    kecamatan: "Balikpapan Kota",
    category: "rawan-banjir",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Simpang vital pertemuan Jl. Jenderal Sudirman dan Jl. MT Haryono; titik pantau lalu lintas sekaligus genangan air kawasan DAM.",
    latitude: -1.2709,
    longitude: 116.8588,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["dam", "banjir", "genangan", "sudirman", "mt haryono"],
  },

  // --- Balikpapan Tengah ---
  {
    id: "banjir-beller",
    slug: "kawasan-beller-mt-haryono",
    name: "Kawasan Beller — MT Haryono",
    roadName: "Jl. MT Haryono (Kawasan Beller), Damai",
    kecamatan: "Balikpapan Tengah",
    category: "rawan-banjir",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Titik pemantauan utama kondisi genangan banjir dan debit saluran drainase Ampal di kawasan Beller.",
    latitude: -1.2584,
    longitude: 116.8555,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["beller", "banjir", "genangan", "ampal", "mt haryono"],
  },
  {
    id: "atcs-gunung-sari",
    slug: "simpang-gunung-sari",
    name: "Simpang Gunung Sari (Jl. Ahmad Yani)",
    roadName: "Jl. Ahmad Yani, Gunung Sari Ilir",
    kecamatan: "Balikpapan Tengah",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Persimpangan pusat perdagangan Gunung Sari dan jalur utama penghubung Rapak menuju Klandasan.",
    latitude: -1.2623,
    longitude: 116.8421,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["gunung sari", "ahmad yani", "atcs"],
  },
  {
    id: "atcs-kebun-sayur",
    slug: "simpang-plaza-kebun-sayur",
    name: "Simpang Plaza Kebun Sayur",
    roadName: "Jl. Letjen Suprapto, Marga Sari",
    kecamatan: "Balikpapan Barat",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Kawasan pusat oleh-oleh Plaza Kebun Sayur dan koridor utama Jl. Suprapto menuju Kampung Baru.",
    latitude: -1.2421,
    longitude: 116.8266,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["kebun sayur", "suprapto", "kampung baru"],
  },

  // --- Balikpapan Barat ---
  {
    id: "atcs-kampung-baru",
    slug: "simpang-kampung-baru",
    name: "Simpang Kampung Baru & Pelabuhan Speed",
    roadName: "Jl. 21 Januari × Jl. Letjen Suprapto, Baru Tengah",
    kecamatan: "Balikpapan Barat",
    category: "tol-akses",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pemantauan arus lalu lintas Kampung Baru dan akses menuju Pelabuhan Speedboat penyeberangan Balikpapan–Penajam.",
    latitude: -1.2335,
    longitude: 116.8178,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["kampung baru", "speedboat", "penajam", "21 januari"],
  },
  {
    id: "atcs-pelabuhan-kariangau",
    slug: "akses-pelabuhan-ferry-kariangau",
    name: "Akses Pelabuhan Ferry Kariangau",
    roadName: "Jl. Sultan Hasanuddin, Kariangau",
    kecamatan: "Balikpapan Barat",
    category: "tol-akses",
    provider: "Dishub Kota Balikpapan / ASDP Kariangau",
    description:
      "Titik pantau antrean kendaraan menuju Pelabuhan Penyeberangan Ferry Kariangau (rute Balikpapan – Penajam Paser Utara / IKN).",
    latitude: -1.1981,
    longitude: 116.8195,
    streamType: "external",
    officialSourceUrl: "https://dishub.balikpapan.go.id/",
    tags: ["kariangau", "ferry", "asdp", "penajam", "ikn"],
  },

  // --- Balikpapan Timur ---
  {
    id: "atcs-stadion-batakan",
    slug: "kawasan-stadion-batakan",
    name: "Kawasan Stadion Batakan",
    roadName: "Jl. Mulawarman, Manggar",
    kecamatan: "Balikpapan Timur",
    category: "ruang-publik",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Pantauan lalu lintas koridor Jl. Mulawarman di depan Stadion Batakan dan akses menuju Manggar.",
    latitude: -1.2329,
    longitude: 116.9442,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["batakan", "stadion", "mulawarman", "manggar"],
  },
  {
    id: "atcs-manggar",
    slug: "simpang-pantai-manggar",
    name: "Simpang Pantai Manggar (Jl. Mulawarman)",
    roadName: "Jl. Mulawarman, Manggar Baru",
    kecamatan: "Balikpapan Timur",
    category: "lalu-lintas",
    provider: "Dishub Kota Balikpapan (ATCS / B-Connect)",
    description:
      "Titik pantau jalur timur Balikpapan menuju Wisata Pantai Manggar, Lamaru, dan Samboja.",
    latitude: -1.2194,
    longitude: 116.9693,
    streamType: "external",
    officialSourceUrl: "https://bconnect.balikpapan.go.id/",
    tags: ["manggar", "pantai manggar", "mulawarman", "lamaru"],
  },
];
