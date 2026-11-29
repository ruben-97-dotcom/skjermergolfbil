import type { Hole, Score } from "./types";

export function strokesFor(scores: Score[], playerId: string, hole: number): number | null {
  return scores.find((s) => s.playerId === playerId && s.holeNumber === hole)?.strokes ?? null;
}

/** Sum ut (1–9), inn (10–18) og totalt for én spiller. */
export function totals(scores: Score[], playerId: string, holes: Pick<Hole, "number">[]) {
  const sum = (from: number, to: number) =>
    holes.filter((h) => h.number >= from && h.number <= to).reduce((acc, h) => acc + (strokesFor(scores, playerId, h.number) ?? 0), 0);
  const out = sum(1, 9);
  const inn = sum(10, 18);
  return { out, in: inn, total: out + inn };
}

/** Neste verdi ved +/−: første trykk setter par (eller par−1), aldri under 1. */
export function stepStrokes(current: number | null, par: number, dir: 1 | -1): number {
  if (current == null) return dir === 1 ? par : Math.max(1, par - 1);
  return Math.min(15, Math.max(1, current + dir));
}
