/**
 * Lengdene spillerne legger inn på skjermen: hvor langt ballen flyr med hver kølle, i meter. De brukes i «Simuler slag», og kan
 * gjøre avstanden SafeGolf varsler innenfor lengre, aldri kortere. De ligger på nettbrettet og slettes når turen er ferdig.
 */
import type { ClubId } from "./course3d/shot";
import { SAFETY_DEFAULTS } from "./safety";
import { TRACKMAN_CLUBS, type Bag } from "./trackman";

export type Lengths = Partial<Record<ClubId, number>>;
export const LENGTH_LIMITS = [20, 350] as const;
export const LENGTH_STEP = 5;
/** Rullen etter at ballen har landet, og litt til fordi noen slag går lengre enn vanlig. */
const ROLL = 1.08;
const EXTRA = 1.1;

export function setLength(l: Lengths, club: ClubId, meters: number | null): Lengths {
  const next = { ...l };
  if (meters == null || !Number.isFinite(meters)) delete next[club];
  else next[club] = Math.min(Math.max(Math.round(meters), LENGTH_LIMITS[0]), LENGTH_LIMITS[1]);
  return next;
}

export function toBag(l: Lengths): Bag {
  return Object.fromEntries(TRACKMAN_CLUBS.flatMap((id) => (l[id] ? [[id, { carry: l[id]! }]] : [])));
}

/** Så langt må det være fritt. Aldri under standarden: spillere som ikke har lagt inn noe, kan slå så langt. */
export function reachFor(lengths: readonly Lengths[]): number {
  const longest = Math.max(0, ...lengths.flatMap((l) => Object.values(l)));
  return Math.max(SAFETY_DEFAULTS.maxReachMeters, Math.ceil((longest * ROLL * EXTRA) / 5) * 5);
}
