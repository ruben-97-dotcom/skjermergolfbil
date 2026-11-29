import type { Geofence, LatLng } from "./types";

const EARTH_RADIUS_M = 6_371_000;
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

/** Avstand i meter mellom to punkter (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Kompasskurs i grader (0 = nord) fra a til b. */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Lineær interpolasjon mellom to punkter (godt nok på golfbane-skala). */
export function lerp(a: LatLng, b: LatLng, t: number): LatLng {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

/** Flytt et punkt et antall meter i en retning. */
export function offset(p: LatLng, headingDeg: number, meters: number): LatLng {
  const h = toRad(headingDeg);
  return {
    lat: p.lat + (Math.cos(h) * meters) / 111_320,
    lng: p.lng + (Math.sin(h) * meters) / (111_320 * Math.cos(toRad(p.lat))),
  };
}

export function isInside(p: LatLng, fence: Geofence): boolean {
  return distanceMeters(p, fence.center) <= fence.radiusMeters;
}

export function kmh(speedMps: number | null): number | null {
  return speedMps == null ? null : speedMps * 3.6;
}

/** Avstander til green, avrundet til hele meter. */
export function greenDistances(from: LatLng, green: { front: LatLng; middle: LatLng; back: LatLng }) {
  return {
    front: Math.round(distanceMeters(from, green.front)),
    middle: Math.round(distanceMeters(from, green.middle)),
    back: Math.round(distanceMeters(from, green.back)),
  };
}
