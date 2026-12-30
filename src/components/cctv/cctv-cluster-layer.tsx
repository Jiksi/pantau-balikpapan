"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type * as GeoJSON from "geojson";
import type * as MapLibreGL from "maplibre-gl";
import { MapPopup, useMap } from "@/components/ui/map";
import { StatusBadge } from "@/components/cctv/status-badge";
import { CATEGORY_META, type EnrichedCctvCamera } from "@/types/cctv";

interface CctvClusterLayerProps {
  cameras: EnrichedCctvCamera[];
  selectedCameraId: string | null;
  pinnedIds: string[];
  onSelectCamera: (camera: EnrichedCctvCamera) => void;
}

interface CameraPointProperties {
  id: string;
  name: string;
  roadName: string;
  kecamatan: string;
  category: string;
  status: string;
  isSelected: number;
  isPinned: number;
}

export function CctvClusterLayer({
  cameras,
  selectedCameraId,
  pinnedIds,
  onSelectCamera,
}: CctvClusterLayerProps) {
  const { map, isLoaded } = useMap();
  const id = useId();
  const sourceId = `cctv-source-${id}`;
  const clusterLayerId = `cctv-clusters-${id}`;
  const clusterCountLayerId = `cctv-cluster-count-${id}`;
  const haloLayerId = `cctv-halo-${id}`;
  const pointLayerId = `cctv-point-${id}`;

  const [hoveredCamera, setHoveredCamera] = useState<EnrichedCctvCamera | null>(
    null,
  );

  const camerasById = useMemo(() => {
    const lookup = new globalThis.Map<string, EnrichedCctvCamera>();
    for (const cam of cameras) {
      lookup.set(cam.id, cam);
    }
    return lookup;
  }, [cameras]);

  const latestRef = useRef({ camerasById, onSelectCamera });
  useEffect(() => {
    latestRef.current = { camerasById, onSelectCamera };
  }, [camerasById, onSelectCamera]);

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const geoJSON = useMemo<
    GeoJSON.FeatureCollection<GeoJSON.Point, CameraPointProperties>
  >(
    () => ({
      type: "FeatureCollection",
      features: cameras.map((cam) => ({
        type: "Feature",
        properties: {
          id: cam.id,
          name: cam.name,
          roadName: cam.roadName,
          kecamatan: cam.kecamatan,
          category: cam.category,
          status: cam.health.status,
          isSelected: cam.id === selectedCameraId ? 1 : 0,
          isPinned: pinnedSet.has(cam.id) ? 1 : 0,
        },
        geometry: {
          type: "Point",
          coordinates: [cam.longitude, cam.latitude],
        },
      })),
    }),
    [cameras, selectedCameraId, pinnedSet],
  );

  const geoJsonRef = useRef(geoJSON);
  useEffect(() => {
    geoJsonRef.current = geoJSON;
  }, [geoJSON]);

  // Mount / rebuild layers whenever style finishes loading (including theme switch!)
  useEffect(() => {
    if (!isLoaded || !map) return;

    map.addSource(sourceId, {
      type: "geojson",
      data: geoJsonRef.current,
      cluster: true,
      clusterMaxZoom: 14,
      clusterRadius: 48,
      clusterProperties: {
        liveCount: [
          "+",
          ["case", ["==", ["get", "status"], "online"], 1, 0],
        ],
      },
    });

    // Cluster bubbles: emerald if any camera in cluster is live, slate/blue otherwise
    map.addLayer({
      id: clusterLayerId,
      type: "circle",
      source: sourceId,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": [
          "case",
          [">", ["get", "liveCount"], 0],
          "#10b981",
          [
            "step",
            ["get", "point_count"],
            "#334155",
            6,
            "#1e293b",
            12,
            "#0f172a",
          ],
        ],
        "circle-radius": [
          "step",
          ["get", "point_count"],
          19,
          6,
          23,
          12,
          28,
        ],
        "circle-stroke-width": 2.5,
        "circle-stroke-color": "#ffffff",
        "circle-opacity": 0.92,
      },
    });

    // Cluster count text
    map.addLayer({
      id: clusterCountLayerId,
      type: "symbol",
      source: sourceId,
      filter: ["has", "point_count"],
      layout: {
        "text-field": "{point_count_abbreviated}",
        "text-font": ["Open Sans Semibold"],
        "text-size": 12,
      },
      paint: {
        "text-color": "#ffffff",
      },
    });

    // Halo ring for live, selected, or pinned individual points
    map.addLayer({
      id: haloLayerId,
      type: "circle",
      source: sourceId,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-radius": [
          "case",
          ["==", ["get", "isSelected"], 1],
          18,
          ["==", ["get", "status"], "online"],
          15,
          ["==", ["get", "isPinned"], 1],
          14,
          0,
        ],
        "circle-color": [
          "case",
          ["==", ["get", "isSelected"], 1],
          "#0ea5e9",
          ["==", ["get", "status"], "online"],
          "#10b981",
          ["==", ["get", "isPinned"], 1],
          "#8b5cf6",
          "transparent",
        ],
        "circle-opacity": [
          "case",
          ["==", ["get", "isSelected"], 1],
          0.32,
          ["==", ["get", "status"], "online"],
          0.26,
          ["==", ["get", "isPinned"], 1],
          0.25,
          0,
        ],
      },
    });

    // Individual CCTV status-colored dot
    map.addLayer({
      id: pointLayerId,
      type: "circle",
      source: sourceId,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": [
          "match",
          ["get", "status"],
          "online",
          "#10b981",
          "offline",
          "#ef4444",
          "checking",
          "#f59e0b",
          "#64748b",
        ],
        "circle-radius": [
          "case",
          ["==", ["get", "isSelected"], 1],
          9.5,
          ["==", ["get", "isPinned"], 1],
          8.5,
          7.5,
        ],
        "circle-stroke-width": [
          "case",
          ["==", ["get", "isSelected"], 1],
          3,
          2,
        ],
        "circle-stroke-color": [
          "case",
          ["==", ["get", "isSelected"], 1],
          "#38bdf8",
          "#ffffff",
        ],
      },
    });

    return () => {
      try {
        if (map.getLayer(clusterCountLayerId))
          map.removeLayer(clusterCountLayerId);
        if (map.getLayer(pointLayerId)) map.removeLayer(pointLayerId);
        if (map.getLayer(haloLayerId)) map.removeLayer(haloLayerId);
        if (map.getLayer(clusterLayerId)) map.removeLayer(clusterLayerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      } catch {
        // Style may already be reloading
      }
    };
  }, [
    isLoaded,
    map,
    sourceId,
    clusterLayerId,
    clusterCountLayerId,
    haloLayerId,
    pointLayerId,
  ]);

  // Update GeoJSON data reactively without rebuilding layers
  useEffect(() => {
    if (!isLoaded || !map) return;
    const source = map.getSource(sourceId) as
      | MapLibreGL.GeoJSONSource
      | undefined;
    source?.setData(geoJSON);
  }, [isLoaded, map, geoJSON, sourceId]);

  // Click and hover interactions
  useEffect(() => {
    if (!isLoaded || !map) return;

    const handleClusterClick = async (
      e: MapLibreGL.MapMouseEvent & {
        features?: MapLibreGL.MapGeoJSONFeature[];
      },
    ) => {
      const features = map.queryRenderedFeatures(e.point, {
        layers: [clusterLayerId],
      });
      if (!features.length) return;
      const feature = features[0];
      const clusterId = feature.properties?.cluster_id as number;
      const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [
        number,
        number,
      ];
      const source = map.getSource(sourceId) as MapLibreGL.GeoJSONSource;
      try {
        const zoom = await source.getClusterExpansionZoom(clusterId);
        map.easeTo({
          center: coordinates,
          zoom: Math.min(zoom + 0.5, 16),
          duration: 450,
        });
      } catch {
        map.easeTo({ center: coordinates, zoom: map.getZoom() + 2 });
      }
    };

    const handlePointClick = (
      e: MapLibreGL.MapMouseEvent & {
        features?: MapLibreGL.MapGeoJSONFeature[];
      },
    ) => {
      const feature = e.features?.[0];
      const camId = feature?.properties?.id as string | undefined;
      if (!camId) return;
      const camera = latestRef.current.camerasById.get(camId);
      if (camera) {
        setHoveredCamera(null);
        latestRef.current.onSelectCamera(camera);
      }
    };

    const handlePointEnter = (
      e: MapLibreGL.MapMouseEvent & {
        features?: MapLibreGL.MapGeoJSONFeature[];
      },
    ) => {
      map.getCanvas().style.cursor = "pointer";
      const camId = e.features?.[0]?.properties?.id as string | undefined;
      if (!camId) return;
      const camera = latestRef.current.camerasById.get(camId);
      if (camera) setHoveredCamera(camera);
    };

    const handlePointLeave = () => {
      map.getCanvas().style.cursor = "";
      setHoveredCamera(null);
    };

    const handleClusterEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    const handleClusterLeave = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", clusterLayerId, handleClusterClick);
    map.on("click", pointLayerId, handlePointClick);
    map.on("mouseenter", pointLayerId, handlePointEnter);
    map.on("mouseleave", pointLayerId, handlePointLeave);
    map.on("mouseenter", clusterLayerId, handleClusterEnter);
    map.on("mouseleave", clusterLayerId, handleClusterLeave);

    return () => {
      map.off("click", clusterLayerId, handleClusterClick);
      map.off("click", pointLayerId, handlePointClick);
      map.off("mouseenter", pointLayerId, handlePointEnter);
      map.off("mouseleave", pointLayerId, handlePointLeave);
      map.off("mouseenter", clusterLayerId, handleClusterEnter);
      map.off("mouseleave", clusterLayerId, handleClusterLeave);
    };
  }, [isLoaded, map, sourceId, clusterLayerId, pointLayerId]);

  if (!hoveredCamera) return null;

  return (
    <MapPopup
      longitude={hoveredCamera.longitude}
      latitude={hoveredCamera.latitude}
      offset={14}
      className="pointer-events-none max-w-64 rounded-lg border-border/80 bg-popover/95 p-2.5 shadow-xl backdrop-blur-md"
    >
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold leading-snug text-foreground">
            {hoveredCamera.name}
          </p>
          <StatusBadge status={hoveredCamera.health.status} compact />
        </div>
        <p className="text-[11px] text-muted-foreground line-clamp-1">
          {hoveredCamera.roadName}
        </p>
        <div className="flex items-center gap-1.5 pt-0.5 text-[10px] text-muted-foreground">
          <span>{hoveredCamera.kecamatan}</span>
          <span>•</span>
          <span>{CATEGORY_META[hoveredCamera.category].shortLabel}</span>
        </div>
      </div>
    </MapPopup>
  );
}

interface MapFlyControllerProps {
  target: { longitude: number; latitude: number; zoom?: number; nonce: number } | null;
}

export function MapFlyController({ target }: MapFlyControllerProps) {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (!isLoaded || !map || !target) return;
    map.flyTo({
      center: [target.longitude, target.latitude],
      zoom: target.zoom ?? Math.max(map.getZoom(), 15),
      duration: 900,
      essential: true,
    });
  }, [isLoaded, map, target]);

  return null;
}
