"use client";

/**
 * Satellittkart for hullet (Mapbox GL JS). Rotert slik at greenen er «opp».
 * Lastes dynamisk, så appen fungerer uten token (se HoleMap.tsx).
 */
import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MapboxMap, Marker } from "mapbox-gl";
import type * as GeoJSON from "geojson";
import "mapbox-gl/dist/mapbox-gl.css";
import { blindZonePolygon, distanceMarkers, holeBearing } from "@/lib/domain/holeGeometry";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityLabel } from "./entityStyle";

type Props = { token: string; hole: Hole; cart: LatLng | null; entities: CourseEntity[] };

const ll = (p: LatLng): [number, number] => [p.lng, p.lat];

export function MapboxHoleMap({ token, hole, cart, entities }: Props) {
  const t = useT();
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const cartMarker = useRef<Marker | null>(null);
  const entityMarkers = useRef(new Map<string, Marker>());
  const mapboxRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const loaded = useRef(false);

  // Opprett kartet én gang
  useEffect(() => {
    let cancelled = false;
    void import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (cancelled || !container.current) return;
      mapboxRef.current = mapboxgl;
      mapboxgl.accessToken = token;
      const m = new mapboxgl.Map({
        container: container.current,
        style: "mapbox://styles/mapbox/satellite-streets-v12",
        center: ll(hole.green.middle),
        zoom: 16,
        bearing: holeBearing(hole),
        interactive: false,
        attributionControl: true,
        fadeDuration: 0,
      });
      m.on("load", () => {
        m.addSource("hole", { type: "geojson", data: emptyFC() });
        m.addSource("markers", { type: "geojson", data: emptyFC() });
        m.addSource("blind", { type: "geojson", data: emptyFC() });
        m.addLayer({ id: "blind-fill", type: "fill", source: "blind", paint: { "fill-color": "#ffc928", "fill-opacity": 0.18 } });
        m.addLayer({ id: "blind-line", type: "line", source: "blind", paint: { "line-color": "#ffc928", "line-width": 3, "line-dasharray": [2, 2] } });
        m.addLayer({ id: "hole-line", type: "line", source: "hole", paint: { "line-color": "#f4f8f6", "line-width": 3, "line-opacity": 0.8, "line-dasharray": [1, 2] } });
        m.addLayer({
          id: "marker-labels",
          type: "symbol",
          source: "markers",
          layout: { "text-field": ["get", "label"], "text-size": 22, "text-font": ["DIN Pro Bold", "Arial Unicode MS Bold"], "text-allow-overlap": true },
          paint: { "text-color": "#f4f8f6", "text-halo-color": "#040807", "text-halo-width": 3 },
        });
        loaded.current = true;
        updateHole();
      });
      map.current = m;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      loaded.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const updateHole = () => {
    const m = map.current;
    if (!m || !loaded.current) return;
    (m.getSource("hole") as GeoJSONSource).setData(fc([{ type: "LineString", coordinates: [ll(hole.tee), ll(hole.green.middle)] }]));
    (m.getSource("markers") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: distanceMarkers(hole).map((d) => ({ type: "Feature", properties: { label: `${d.meters} m` }, geometry: { type: "Point", coordinates: ll(d.position) } })),
    });
    const blind = blindZonePolygon(hole).map(ll);
    (m.getSource("blind") as GeoJSONSource).setData(hole.blindSpot ? fc([{ type: "Polygon", coordinates: [[...blind, blind[0]!]] }]) : emptyFC());
    const mb = mapboxRef.current!;
    const bounds = new mb.LngLatBounds(ll(hole.tee), ll(hole.tee)).extend(ll(hole.green.back));
    m.fitBounds(bounds, { bearing: holeBearing(hole), padding: { top: 90, bottom: 70, left: 60, right: 60 }, duration: 800 });
  };

  useEffect(updateHole, [hole]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bilens posisjon
  useEffect(() => {
    const m = map.current;
    const mb = mapboxRef.current;
    if (!m || !mb || !cart) return;
    if (!cartMarker.current) {
      const el = document.createElement("div");
      el.className = "size-9 rounded-full border-[5px] border-white bg-forest-900 shadow-[0_0_0_10px_rgba(255,255,255,0.3)] border-white";
      cartMarker.current = new mb.Marker({ element: el }).setLngLat(ll(cart)).addTo(m);
    } else cartMarker.current.setLngLat(ll(cart));
  }, [cart]);

  // Folk på hullet
  useEffect(() => {
    const m = map.current;
    const mb = mapboxRef.current;
    if (!m || !mb) return;
    const seen = new Set<string>();
    entities
      .filter((e) => e.holeNumber === hole.number)
      .forEach((e) => {
        seen.add(e.id);
        const existing = entityMarkers.current.get(e.id);
        if (existing) return void existing.setLngLat(ll(e.position));
        const el = document.createElement("div");
        el.className = "flex items-center gap-2 rounded-full px-3 py-1 text-lg font-extrabold shadow-lg";
        el.style.color = ENTITY_STYLE[e.kind].label;
        el.style.background = ENTITY_STYLE[e.kind].color;
        el.textContent = entityLabel(e, t);
        entityMarkers.current.set(e.id, new mb.Marker({ element: el, anchor: "left" }).setLngLat(ll(e.position)).addTo(m));
      });
    entityMarkers.current.forEach((mk, id) => {
      if (!seen.has(id)) {
        mk.remove();
        entityMarkers.current.delete(id);
      }
    });
  }, [entities, hole.number, t]);

  return <div ref={container} className="h-full w-full" />;
}

function emptyFC(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}
function fc(geoms: GeoJSON.Geometry[]): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: geoms.map((geometry) => ({ type: "Feature", properties: {}, geometry })) };
}
