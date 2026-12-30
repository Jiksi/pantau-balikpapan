"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Filter,
  LayoutGrid,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
  MarkerLabel,
} from "@/components/ui/map";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CameraDetailPanel } from "@/components/cctv/camera-detail-panel";
import {
  CctvClusterLayer,
  MapFlyController,
} from "@/components/cctv/cctv-cluster-layer";
import { SplitViewPanel } from "@/components/cctv/split-view-panel";
import { StatusBadge } from "@/components/cctv/status-badge";
import { ThemeToggle } from "@/components/cctv/theme-toggle";
import {
  BALIKPAPAN_CENTER,
  formatDistanceKm,
  haversineDistanceKm,
} from "@/lib/geo";
import { cn } from "@/lib/utils";
import {
  CATEGORY_META,
  KECAMATAN_LIST,
  type CameraHealth,
  type CctvCategory,
  type EnrichedCctvCamera,
  type Kecamatan,
} from "@/types/cctv";

const STORAGE_FAVORITES_KEY = "pantau-bpp:favorites:v1";
const STORAGE_PINNED_KEY = "pantau-bpp:pinned:v1";
const LOCAL_STORAGE_EVENT = "pantau-bpp-storage-change";
const MAX_SPLIT_VIEW = 4;

const EMPTY_STRING_ARRAY: string[] = [];

function subscribeLocalStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_STORAGE_EVENT, callback);
  };
}

function readLocalStringArray(key: string): string {
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
}

function writeLocalStringArray(key: string, values: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
    window.dispatchEvent(new Event(LOCAL_STORAGE_EVENT));
  } catch {
    // ignore storage errors (private browsing / quota)
  }
}

function useLocalStringList(key: string, maxLength?: number): string[] {
  const raw = useSyncExternalStore(
    subscribeLocalStore,
    () => readLocalStringArray(key),
    () => "[]",
  );

  return useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return EMPTY_STRING_ARRAY;
      const strings = parsed.filter((x): x is string => typeof x === "string");
      return maxLength ? strings.slice(0, maxLength) : strings;
    } catch {
      return EMPTY_STRING_ARRAY;
    }
  }, [raw, maxLength]);
}

interface PantauShellProps {
  initialCameras: EnrichedCctvCamera[];
}

export function PantauShell({ initialCameras }: PantauShellProps) {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("cctv");
  const initialDeepLinkedCamera = useMemo(
    () =>
      initialSlug
        ? (initialCameras.find((c) => c.slug === initialSlug) ?? null)
        : null,
    [initialCameras, initialSlug],
  );

  const [cameras, setCameras] = useState<EnrichedCctvCamera[]>(initialCameras);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  // Search & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKecamatan, setSelectedKecamatan] = useState<Kecamatan | "all">(
    "all",
  );
  const [selectedCategory, setSelectedCategory] = useState<
    CctvCategory | "all"
  >("all");
  const [onlyLive, setOnlyLive] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Interactive selection & multi-view state
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(
    () => initialDeepLinkedCamera?.id ?? null,
  );
  const favoriteIds = useLocalStringList(STORAGE_FAVORITES_KEY);
  const pinnedIds = useLocalStringList(STORAGE_PINNED_KEY, MAX_SPLIT_VIEW);
  const [splitViewOpen, setSplitViewOpen] = useState(false);

  // Geolocation & map navigation
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{
    longitude: number;
    latitude: number;
    zoom?: number;
    nonce: number;
  } | null>(() =>
    initialDeepLinkedCamera
      ? {
          longitude: initialDeepLinkedCamera.longitude,
          latitude: initialDeepLinkedCamera.latitude,
          zoom: 15.5,
          nonce: 1,
        }
      : null,
  );

  // Background initial live probe & BPJT sync on mount
  useEffect(() => {
    let cancelled = false;

    fetch("/api/cameras?probe=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { cameras?: EnrichedCctvCamera[] } | null) => {
        if (!cancelled && payload && Array.isArray(payload.cameras)) {
          setCameras(payload.cameras);
        }
      })
      .catch(() => {
        // Keep static initial cameras if offline
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleManualRefreshAll = useCallback(async () => {
    setCheckingAll(true);
    try {
      const res = await fetch("/api/cameras?probe=1&refresh=1", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as { cameras: EnrichedCctvCamera[] };
      if (Array.isArray(payload.cameras)) {
        setCameras(payload.cameras);
        const onlineCount = payload.cameras.filter(
          (c) => c.health.status === "online",
        ).length;
        toast.success(
          `Status diperbarui: ${onlineCount} kamera live dari ${payload.cameras.length} titik.`,
        );
      }
    } catch {
      toast.error("Gagal memperbarui status CCTV. Coba beberapa saat lagi.");
    } finally {
      setCheckingAll(false);
    }
  }, []);

  const refreshSingleCamera = useCallback(async (cameraId: string) => {
    try {
      const res = await fetch(
        `/api/status?id=${encodeURIComponent(cameraId)}&refresh=1`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as {
        statuses: Record<string, CameraHealth>;
      };
      const updated = payload.statuses?.[cameraId];
      if (updated) {
        setCameras((prev) =>
          prev.map((cam) =>
            cam.id === cameraId ? { ...cam, health: updated } : cam,
          ),
        );
      }
    } catch {
      toast.error("Gagal memeriksa ulang status kamera.");
    }
  }, []);

  // Sync URL query param `?cctv=<slug>` cleanly without page reload
  const syncUrlSlug = useCallback((slug: string | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (slug) {
      url.searchParams.set("cctv", slug);
    } else {
      url.searchParams.delete("cctv");
    }
    window.history.replaceState({}, "", url.toString());
  }, []);

  const handleSelectCamera = useCallback(
    (camera: EnrichedCctvCamera, fly = true) => {
      setSelectedCameraId(camera.id);
      syncUrlSlug(camera.slug);
      setMobileSidebarOpen(false);
      if (fly) {
        setFlyTarget({
          longitude: camera.longitude,
          latitude: camera.latitude,
          zoom: 15.2,
          nonce: Date.now(),
        });
      }
    },
    [syncUrlSlug],
  );

  const handleCloseDetail = useCallback(() => {
    setSelectedCameraId(null);
    syncUrlSlug(null);
  }, [syncUrlSlug]);

  const handleToggleFavorite = useCallback(
    (cameraId: string) => {
      const exists = favoriteIds.includes(cameraId);
      const next = exists
        ? favoriteIds.filter((id) => id !== cameraId)
        : [...favoriteIds, cameraId];
      writeLocalStringArray(STORAGE_FAVORITES_KEY, next);
      toast.success(
        exists ? "Dihapus dari favorit." : "Disimpan ke daftar favorit.",
      );
    },
    [favoriteIds],
  );

  const handleTogglePin = useCallback(
    (cameraId: string) => {
      const exists = pinnedIds.includes(cameraId);
      if (exists) {
        const next = pinnedIds.filter((id) => id !== cameraId);
        writeLocalStringArray(STORAGE_PINNED_KEY, next);
        toast.info("Kamera dihapus dari Split-View.");
        return;
      }
      if (pinnedIds.length >= MAX_SPLIT_VIEW) {
        toast.warning(`Maksimal ${MAX_SPLIT_VIEW} kamera di Split-View.`);
        return;
      }
      const next = [...pinnedIds, cameraId];
      writeLocalStringArray(STORAGE_PINNED_KEY, next);
      toast.success(`Kamera ditambahkan ke Split-View (${next.length}/4).`);
    },
    [pinnedIds],
  );

  const handleClearPins = useCallback(() => {
    writeLocalStringArray(STORAGE_PINNED_KEY, []);
    toast.info("Semua kamera di Split-View dikosongkan.");
  }, []);

  const handleShare = useCallback(async (camera: EnrichedCctvCamera) => {
    const shareUrl = `${window.location.origin}/?cctv=${encodeURIComponent(camera.slug)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `CCTV ${camera.name} — Pantau Balikpapan`,
          text: `Pantau kondisi langsung ${camera.name} (${camera.roadName})`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link CCTV berhasil disalin ke clipboard.");
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Link CCTV berhasil disalin ke clipboard.");
      } catch {
        toast.error("Tidak dapat menyalin link secara otomatis.");
      }
    }
  }, []);

  const handleLocateMe = useCallback(() => {
    if (!("geolocation" in navigator)) {
      toast.error("Browser ini tidak mendukung fitur lokasi.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserLocation(coords);
        setFlyTarget({
          longitude: coords.longitude,
          latitude: coords.latitude,
          zoom: 14,
          nonce: Date.now(),
        });
        setLocating(false);
        toast.success(
          "Lokasi ditemukan! Daftar CCTV diurutkan dari yang terdekat.",
        );
      },
      () => {
        setLocating(false);
        toast.error(
          "Izin lokasi ditolak atau gagal mendapatkan GPS perangkat.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileSidebarOpen((v) => !v);
    } else {
      setDesktopSidebarOpen((v) => !v);
    }
  };

  const openSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileSidebarOpen(true);
    } else {
      setDesktopSidebarOpen(true);
    }
  };

  const distanceById = useMemo(() => {
    const map = new globalThis.Map<string, number>();
    if (!userLocation) return map;
    for (const cam of cameras) {
      map.set(
        cam.id,
        haversineDistanceKm(
          userLocation.latitude,
          userLocation.longitude,
          cam.latitude,
          cam.longitude,
        ),
      );
    }
    return map;
  }, [cameras, userLocation]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const filteredCameras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cameras.filter((cam) => {
      if (selectedKecamatan !== "all" && cam.kecamatan !== selectedKecamatan) {
        return false;
      }
      if (selectedCategory !== "all" && cam.category !== selectedCategory) {
        return false;
      }
      if (onlyLive && cam.health.status !== "online") {
        return false;
      }
      if (onlyFavorites && !favoriteSet.has(cam.id)) {
        return false;
      }
      if (q) {
        const haystack = [
          cam.name,
          cam.roadName,
          cam.kecamatan,
          cam.provider,
          CATEGORY_META[cam.category].label,
          ...(cam.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (userLocation) {
        return (distanceById.get(a.id) ?? 999) - (distanceById.get(b.id) ?? 999);
      }
      const rank = (c: EnrichedCctvCamera) => {
        if (c.health.status === "online") return 0;
        if (c.health.status === "checking") return 1;
        if (c.health.status === "offline") return 2;
        return 3;
      };
      const statusDiff = rank(a) - rank(b);
      if (statusDiff !== 0) return statusDiff;
      const favDiff =
        (favoriteSet.has(b.id) ? 1 : 0) - (favoriteSet.has(a.id) ? 1 : 0);
      if (favDiff !== 0) return favDiff;
      return a.name.localeCompare(b.name, "id");
    });
  }, [
    cameras,
    searchQuery,
    selectedKecamatan,
    selectedCategory,
    onlyLive,
    onlyFavorites,
    favoriteSet,
    userLocation,
    distanceById,
  ]);

  const stats = useMemo(() => {
    let online = 0;
    let offline = 0;
    let external = 0;
    for (const c of cameras) {
      if (c.health.status === "online") online++;
      else if (c.health.status === "offline") offline++;
      else if (c.health.status === "external") external++;
    }
    return { total: cameras.length, online, offline, external };
  }, [cameras]);

  const selectedCamera = useMemo(
    () => cameras.find((c) => c.id === selectedCameraId) ?? null,
    [cameras, selectedCameraId],
  );

  const pinnedCameras = useMemo(
    () =>
      pinnedIds
        .map((id) => cameras.find((c) => c.id === id))
        .filter((c): c is EnrichedCctvCamera => Boolean(c)),
    [pinnedIds, cameras],
  );

  const suggestedForSplit = useMemo(() => {
    return [...cameras]
      .filter((c) => !pinnedSet.has(c.id))
      .sort((a, b) => {
        const aLive = a.health.status === "online" ? 0 : 1;
        const bLive = b.health.status === "online" ? 0 : 1;
        return aLive - bLive;
      });
  }, [cameras, pinnedSet]);

  const activeFilterCount =
    (selectedKecamatan !== "all" ? 1 : 0) +
    (selectedCategory !== "all" ? 1 : 0) +
    (onlyLive ? 1 : 0) +
    (onlyFavorites ? 1 : 0);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedKecamatan("all");
    setSelectedCategory("all");
    setOnlyLive(false);
    setOnlyFavorites(false);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-background">
      {/* FULL-SCREEN INTERACTIVE MAPCN */}
      <Map
        center={BALIKPAPAN_CENTER}
        zoom={12}
        minZoom={9}
        maxZoom={18}
        className="h-full w-full"
      >
        <MapControls position="bottom-right" showZoom showCompass />

        <MapFlyController target={flyTarget} />

        <CctvClusterLayer
          cameras={filteredCameras}
          selectedCameraId={selectedCameraId}
          pinnedIds={pinnedIds}
          onSelectCamera={(cam) => handleSelectCamera(cam, true)}
        />

        {/* User Geolocation Pin */}
        {userLocation && (
          <MapMarker
            longitude={userLocation.longitude}
            latitude={userLocation.latitude}
          >
            <MarkerContent>
              <div className="relative flex items-center justify-center">
                <span className="absolute size-8 animate-ping rounded-full bg-sky-500/40" />
                <span className="relative size-4 rounded-full border-2 border-white bg-sky-500 shadow-lg" />
              </div>
              <MarkerLabel position="bottom">Lokasi Saya</MarkerLabel>
            </MarkerContent>
          </MapMarker>
        )}
      </Map>

      {/* FLOATING TOP-LEFT SEARCH & COLLAPSIBLE SIDEBAR (GOOGLE MAPS STYLE) */}
      <div
        className={cn(
          "pointer-events-none fixed top-3 left-3 z-20 flex flex-col gap-2 transition-all duration-200",
          mobileSidebarOpen ? "right-3 bottom-3" : "right-36",
          desktopSidebarOpen
            ? "md:right-auto md:bottom-3 md:w-[370px]"
            : "md:right-auto md:bottom-auto md:w-[370px]",
        )}
      >
        {/* Floating Search Bar Card */}
        <div className="pointer-events-auto flex flex-col gap-2 rounded-2xl border bg-background/92 p-2.5 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Camera className="size-4" />
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight">
                Pantau Balikpapan
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  {stats.online} Live
                </span>
                <span>•</span>
                <span>{stats.total} Titik CCTV</span>
              </div>
            </div>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleSidebar}
                    aria-label="Buka atau ciutkan daftar CCTV"
                  />
                }
              >
                <span className="hidden md:inline-flex">
                  {desktopSidebarOpen ? (
                    <ChevronLeft className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                </span>
                <span className="inline-flex md:hidden">
                  {mobileSidebarOpen ? (
                    <ChevronLeft className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Tampilkan / sembunyikan daftar CCTV
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Search Input + Filter Toggle */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  openSidebar();
                }}
                placeholder="Cari simpang, jalan, kecamatan..."
                className="h-8 bg-muted/40 pl-8 pr-7 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <Button
              variant={
                filtersExpanded || activeFilterCount > 0 ? "secondary" : "outline"
              }
              size="sm"
              onClick={() => {
                setFiltersExpanded((v) => !v);
                openSidebar();
              }}
              className="h-8 shrink-0 gap-1 px-2.5 text-xs"
            >
              <Filter className="size-3.5" />
              <span className="hidden sm:inline">Filter</span>
              {activeFilterCount > 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>

          {/* Quick Toggle Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            <button
              type="button"
              onClick={() => setOnlyLive((v) => !v)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                onlyLive
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              <Radio className="size-3" />
              Live ({stats.online})
            </button>

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                onlyFavorites
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
            >
              <Star className="size-3" />
              Favorit ({favoriteIds.length})
            </button>

            {(Object.keys(CATEGORY_META) as CctvCategory[]).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === cat ? "all" : cat))
                  }
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:bg-muted",
                  )}
                >
                  {CATEGORY_META[cat].shortLabel}
                </button>
              );
            })}
          </div>

          {/* Expandable Kecamatan Filter Grid */}
          {filtersExpanded && (
            <div className="space-y-2 border-t pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-muted-foreground">
                  Filter Kecamatan
                </span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Reset filter
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedKecamatan("all")}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] font-medium transition",
                    selectedKecamatan === "all"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground hover:bg-muted",
                  )}
                >
                  Semua
                </button>
                {KECAMATAN_LIST.map((kec) => {
                  const shortName = kec.replace("Balikpapan ", "");
                  const active = selectedKecamatan === kec;
                  return (
                    <button
                      key={kec}
                      type="button"
                      onClick={() =>
                        setSelectedKecamatan((prev) =>
                          prev === kec ? "all" : kec,
                        )
                      }
                      className={cn(
                        "rounded-md border px-2 py-1 text-[11px] font-medium transition",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {shortName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Sidebar Camera List */}
        <div
          className={cn(
            "pointer-events-auto min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-background/92 shadow-xl backdrop-blur-xl",
            mobileSidebarOpen ? "flex" : "hidden",
            desktopSidebarOpen ? "md:flex" : "md:hidden",
          )}
        >
          <div className="flex items-center justify-between border-b px-3 py-2 text-[11px] text-muted-foreground">
            <span>
              Menampilkan{" "}
              <strong className="text-foreground">
                {filteredCameras.length}
              </strong>{" "}
              titik
              {userLocation ? " (terdekat)" : ""}
            </span>
            {userLocation && (
              <button
                type="button"
                onClick={() => setUserLocation(null)}
                className="text-primary hover:underline"
              >
                Hapus urutan jarak
              </button>
            )}
          </div>

          <ScrollArea className="min-h-0 flex-1">
            {filteredCameras.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <MapPin className="size-7 text-muted-foreground/50" />
                <p className="text-xs font-medium text-foreground">
                  Tidak ada titik CCTV yang cocok
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Coba ubah kata kunci atau reset filter kecamatan/kategori.
                </p>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={resetFilters}
                  className="mt-1"
                >
                  Reset Semua Filter
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/60 p-1.5">
                {filteredCameras.map((cam) => {
                  const isSelected = cam.id === selectedCameraId;
                  const isFav = favoriteSet.has(cam.id);
                  const isPinned = pinnedSet.has(cam.id);
                  const dist = distanceById.get(cam.id);

                  return (
                    <div
                      key={cam.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectCamera(cam, true)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectCamera(cam, true);
                        }
                      }}
                      className={cn(
                        "group flex cursor-pointer items-start justify-between gap-2 rounded-xl px-2.5 py-2.5 transition",
                        isSelected
                          ? "bg-primary/10 ring-1 ring-primary/30"
                          : "hover:bg-muted/70",
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {cam.name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {cam.roadName}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <StatusBadge status={cam.health.status} compact />
                          <span className="text-[10px] text-muted-foreground">
                            {cam.kecamatan.replace("Balikpapan ", "Bpn ")}
                          </span>
                          {dist != null && (
                            <Badge
                              variant="outline"
                              className="h-4 px-1.5 py-0 text-[10px] font-normal"
                            >
                              {formatDistanceKm(dist)}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(cam.id);
                          }}
                          aria-label={
                            isFav ? "Hapus dari favorit" : "Tambah ke favorit"
                          }
                          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-background hover:text-foreground"
                        >
                          <Star
                            className={cn(
                              "size-3.5",
                              isFav && "fill-amber-400 text-amber-500",
                            )}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePin(cam.id);
                          }}
                          aria-label={
                            isPinned
                              ? "Hapus dari Split-View"
                              : "Pin ke Split-View"
                          }
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md transition",
                            isPinned
                              ? "bg-primary/15 text-primary"
                              : "text-muted-foreground hover:bg-background hover:text-foreground",
                          )}
                        >
                          <LayoutGrid className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* FLOATING TOP-RIGHT ACTION TOOLBAR */}
      <div className="fixed top-3 right-3 z-20 flex items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSplitViewOpen(true)}
                className="h-8 gap-1.5 bg-background/90 px-2.5 shadow-md backdrop-blur-md"
              />
            }
          >
            <LayoutGrid className="size-3.5" />
            <span className="hidden text-xs sm:inline">Split-View</span>
            <Badge
              variant={pinnedIds.length > 0 ? "default" : "secondary"}
              className="h-4 min-w-4 justify-center px-1 text-[10px]"
            >
              {pinnedIds.length}
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Pantau hingga 4 CCTV sekaligus
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant={userLocation ? "default" : "outline"}
                size="icon"
                onClick={handleLocateMe}
                disabled={locating}
                aria-label="Lokasi Saya (CCTV Terdekat)"
                className={cn(
                  "shadow-md backdrop-blur-md",
                  !userLocation && "bg-background/90",
                )}
              />
            }
          >
            {locating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Crosshair className="size-4" />
            )}
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Lokasi Saya (urutkan CCTV terdekat)
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="outline"
                size="icon"
                onClick={() => void handleManualRefreshAll()}
                disabled={checkingAll}
                aria-label="Periksa ulang status semua CCTV"
                className="bg-background/90 shadow-md backdrop-blur-md"
              />
            }
          >
            <RefreshCw
              className={cn("size-4", checkingAll && "animate-spin")}
            />
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Cek ulang status online/offline CCTV
          </TooltipContent>
        </Tooltip>

        <ThemeToggle />
      </div>

      {/* FLOATING BOTTOM-LEFT MAP LEGEND (Desktop) */}
      <div
        className={cn(
          "pointer-events-auto fixed bottom-3 z-10 hidden items-center gap-3 rounded-full border bg-background/88 px-3.5 py-1.5 text-[11px] text-muted-foreground shadow-md backdrop-blur-md md:flex",
          desktopSidebarOpen ? "left-[395px]" : "left-3",
        )}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/30" />
          Live ({stats.online})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-rose-500" />
          Offline ({stats.offline})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-slate-500" />
          Portal Resmi ({stats.external})
        </span>
      </div>

      {/* SINGLE-VIEW CAMERA DETAIL PANEL */}
      <CameraDetailPanel
        camera={selectedCamera}
        distanceKm={
          selectedCamera ? (distanceById.get(selectedCamera.id) ?? null) : null
        }
        isFavorite={
          selectedCamera ? favoriteSet.has(selectedCamera.id) : false
        }
        isPinned={selectedCamera ? pinnedSet.has(selectedCamera.id) : false}
        canPinMore={pinnedIds.length < MAX_SPLIT_VIEW}
        onClose={handleCloseDetail}
        onToggleFavorite={handleToggleFavorite}
        onTogglePin={handleTogglePin}
        onShare={handleShare}
        onRefreshStatus={refreshSingleCamera}
        onFocusOnMap={(cam) =>
          setFlyTarget({
            longitude: cam.longitude,
            latitude: cam.latitude,
            zoom: 16,
            nonce: Date.now(),
          })
        }
      />

      {/* MULTI-VIEW SPLIT PANEL (UP TO 4 CAMERAS) */}
      <SplitViewPanel
        open={splitViewOpen}
        pinnedCameras={pinnedCameras}
        suggestedCameras={suggestedForSplit}
        onClose={() => setSplitViewOpen(false)}
        onRemovePin={handleTogglePin}
        onAddPin={handleTogglePin}
        onClearAll={handleClearPins}
        onFocusCamera={(cam) => handleSelectCamera(cam, true)}
        onRefreshStatus={refreshSingleCamera}
      />
    </main>
  );
}
