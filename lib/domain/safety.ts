/**
 * SafeGolf-status for hullet: grønn/gul/rød.
 *  - danger (rød, «Vent med å slå»): noen står i blindsonen på hullet, eller
 *    noen er på hullet innen slagavstand.
 *  - caution (gul): noen er på hullet, men utenfor slagavstand / ikke i blindsone.
 *  - clear (grønn): fritt.
 */
import { distanceMeters } from "./geo";
import type { CourseEntity, Hole, LatLng, SafetyLevel } from "./types";

/** Rekkevidden SafeGolf regner med fra tee («innenfor 250 m»), samme som i appen. */
export const SAFETY_DEFAULTS = { maxReachMeters: 250 } as const;

export interface SafetyAssessment {
  level: SafetyLevel;
  /** Personer/grupper på hullet, sortert nærmest først. */
  onHole: { entity: CourseEntity; distanceMeters: number }[];
  /** Avstand til den nærmeste (bakerste) foran oss på hullet. */
  nearestMeters: number | null;
}

export function assessSafety(
  hole: Pick<Hole, "number" | "blindSpot">,
  cartPosition: LatLng | null,
  entities: CourseEntity[],
  cfg: { maxReachMeters: number } = SAFETY_DEFAULTS,
): SafetyAssessment {
  const onHole = entities
    .filter((e) => e.holeNumber === hole.number)
    .map((entity) => ({
      entity,
      distanceMeters: cartPosition ? Math.round(distanceMeters(cartPosition, entity.position)) : Infinity,
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const nearest = onHole[0]?.distanceMeters;
  const nearestMeters = nearest == null || !Number.isFinite(nearest) ? null : nearest;
  if (onHole.length === 0) return { level: "clear", onHole, nearestMeters };

  const inBlind = hole.blindSpot && onHole.some((o) => o.entity.inBlindSpot);
  const inReach = onHole.some((o) => o.distanceMeters <= cfg.maxReachMeters);
  return { level: inBlind || inReach ? "danger" : "caution", onHole, nearestMeters };
}
