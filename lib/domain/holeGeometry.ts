/** Geometri for hullvisning, felles for Mapbox-kart og fallback-tegning. */
import { bearingDeg, distanceMeters, lerp, offset } from "./geo";
import type { Hole, LatLng } from "./types";

export const DISTANCE_MARKERS = [100, 150, 200, 250] as const;

/** Punkter på linjen tee→green, d meter før midten av greenen. */
export function distanceMarkers(hole: Hole, distances: readonly number[] = DISTANCE_MARKERS) {
  const len = distanceMeters(hole.tee, hole.green.middle);
  const back = bearingDeg(hole.green.middle, hole.tee);
  return distances.filter((d) => d < len - 20).map((d) => ({ meters: d, position: offset(hole.green.middle, back, d) }));
}

/** Omriss for blindsonen (der man ikke ser fra tee), som polygon. */
export function blindZonePolygon(hole: Hole, width = 70): LatLng[] {
  const h = bearingDeg(hole.tee, hole.green.middle);
  const a = lerp(hole.tee, hole.green.middle, 0.5);
  const b = lerp(hole.tee, hole.green.middle, 0.95);
  return [offset(a, h - 90, width / 2), offset(b, h - 90, width / 2), offset(b, h + 90, width / 2), offset(a, h + 90, width / 2)];
}

export function holeBearing(hole: Hole) {
  return bearingDeg(hole.tee, hole.green.middle);
}
