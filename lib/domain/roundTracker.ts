/**
 * Følger runden ut fra posisjon: når bilen forlater tee 1 (start for pace),
 * og når den når neste tee (hullbytte + kontrollpunkt for pace).
 * Ren reducer – ingen sideeffekter.
 */
import { firstTeeFence } from "./course";
import { distanceMeters, isInside } from "./geo";
import type { Course, EpochMs, LatLng } from "./types";

export const ROUND_DEFAULTS = { nextTeeRadiusMeters: 30 } as const;

export interface RoundState {
  currentHole: number;
  firstTee: "notVisited" | "inside" | "left";
  leftFirstTeeAt: EpochMs | null;
  /** Hullnummer → tidspunkt hullet ble fullført (bilen nådde neste tee/klubbhuset). */
  completions: Record<number, EpochMs>;
  finishedAt: EpochMs | null;
}

export const initialRound = (): RoundState => ({
  currentHole: 1,
  firstTee: "notVisited",
  leftFirstTeeAt: null,
  completions: {},
  finishedAt: null,
});

export function updateRound(s: RoundState, course: Course, pos: LatLng, at: EpochMs, cfg = ROUND_DEFAULTS): RoundState {
  let next = s;

  // Start: bilen har vært på tee 1 og har forlatt geofencen.
  const inTee1 = isInside(pos, firstTeeFence(course));
  if (s.firstTee === "notVisited" && inTee1) next = { ...next, firstTee: "inside" };
  else if (s.firstTee === "inside" && !inTee1) next = { ...next, firstTee: "left", leftFirstTeeAt: at };

  // Hullbytte: bilen nærmer seg neste tee.
  const nextHole = course.holes[next.currentHole]; // currentHole er 1-basert → neste hull
  if (nextHole && distanceMeters(pos, nextHole.tee) <= cfg.nextTeeRadiusMeters) {
    next = {
      ...next,
      currentHole: nextHole.number,
      completions: { ...next.completions, [next.currentHole]: at },
    };
  }

  // Siste hull: fullført når bilen kommer til klubbhuset etter å ha startet.
  const last = course.holes.length;
  if (next.currentHole === last && next.finishedAt == null && next.firstTee === "left" && isInside(pos, course.clubhouse)) {
    next = { ...next, finishedAt: at, completions: { ...next.completions, [last]: at } };
  }
  return next;
}

/** Brukes av demopanel/manuell navigering: hopp direkte til et hull. */
export function jumpToHole(s: RoundState, hole: number): RoundState {
  return { ...s, currentHole: hole };
}
