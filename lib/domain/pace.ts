/**
 * Pace of play – ren beregningslogikk, ingen avhengigheter til UI eller tjenester.
 *
 * Regler (se også CLAUDE.md):
 *  - Starttid = når bilen forlater tee 1 (geofence). Ellers starttid fra bookingen.
 *  - Hvert hull har et måltid. Kumulativt måltid sammenlignes med faktisk tid
 *    ved hvert kontrollpunkt (når bilen når neste tee).
 *  - Status «behind» (og melding) BARE når avviket > 5 min OG gruppen foran er
 *    lenger unna enn en terskel. Står de i kø, er det ikke deres feil → «queued».
 */
import type { EpochMs, Hole, PaceCheckpoint, PaceStatus } from "./types";

export const PACE_DEFAULTS = {
  /** Avvik (min) som må overskrides før «bak» og melding. */
  behindThresholdMinutes: 5,
  /** Avvik (min) som vises som «x min bak» uten melding. */
  slightlyBehindMinutes: 1,
  /** Er gruppen foran nærmere enn dette, står vi i kø. */
  queueGapMeters: 150,
} as const;

export type PaceConfig = typeof PACE_DEFAULTS;

const MIN = 60_000;

export function resolveStartTime(leftFirstTeeAt: EpochMs | null, bookingTeeTime: EpochMs | null) {
  if (leftFirstTeeAt != null) return { startedAt: leftFirstTeeAt, source: "firstTee" as const };
  if (bookingTeeTime != null) return { startedAt: bookingTeeTime, source: "booking" as const };
  return { startedAt: null, source: null };
}

/** Kumulativt måltid (min) ved slutten av hvert hull. Indeks 0 = hull 1. */
export function cumulativeTargets(holes: Pick<Hole, "targetMinutes">[]): number[] {
  let sum = 0;
  return holes.map((h) => (sum += h.targetMinutes));
}

export function buildCheckpoints(
  holes: Pick<Hole, "number" | "targetMinutes">[],
  startedAt: EpochMs,
  completions: Record<number, EpochMs>,
): PaceCheckpoint[] {
  const cum = cumulativeTargets(holes);
  return holes.map((h, i) => {
    const target = cum[i]!;
    const targetAt = startedAt + target * MIN;
    const actualAt = completions[h.number] ?? null;
    return {
      holeNumber: h.number,
      targetCumulativeMinutes: target,
      targetAt,
      actualAt,
      deltaMinutes: actualAt == null ? null : (actualAt - targetAt) / MIN,
    };
  });
}

export interface PaceInput {
  holes: Pick<Hole, "number" | "targetMinutes">[];
  now: EpochMs;
  leftFirstTeeAt: EpochMs | null;
  bookingTeeTime: EpochMs | null;
  currentHole: number;
  completions: Record<number, EpochMs>;
  /**
   * Avstand (m) til gruppen foran. null = ukjent (ingen data fra SafeGolf).
   * Ukjent regnes som «ikke i kø», slik at tempo fungerer også uten kameradata.
   */
  groupAheadDistanceMeters: number | null;
  /** Kun for demo/test: legges til beregnet avvik. */
  extraDeltaMinutes?: number;
}

/** Avvik i minutter (positivt = bak) ut fra siste kontrollpunkt og tid brukt på pågående hull. */
export function computeDeltaMinutes(input: PaceInput, startedAt: EpochMs): number {
  const cps = buildCheckpoints(input.holes, startedAt, input.completions);
  const last = [...cps].reverse().find((c) => c.deltaMinutes != null);
  let delta = last?.deltaMinutes ?? 0;
  // Er vi allerede forbi måltiden for hullet vi spiller nå, teller det også.
  const current = cps.find((c) => c.holeNumber === input.currentHole);
  if (current && input.now > current.targetAt) delta = Math.max(delta, (input.now - current.targetAt) / MIN);
  return delta + (input.extraDeltaMinutes ?? 0);
}

export function evaluatePace(input: PaceInput, cfg: PaceConfig = PACE_DEFAULTS): PaceStatus {
  const { startedAt, source } = resolveStartTime(input.leftFirstTeeAt, input.bookingTeeTime);
  if (startedAt == null || input.now < startedAt) {
    return { state: "notStarted", deltaMinutes: 0, startedAt, startSource: source, shouldNotify: false };
  }
  const raw = computeDeltaMinutes(input, startedAt);
  const deltaMinutes = Math.round(raw);
  const base = { deltaMinutes, startedAt, startSource: source };

  if (raw > cfg.behindThresholdMinutes) {
    const gap = input.groupAheadDistanceMeters;
    const queued = gap != null && gap <= cfg.queueGapMeters;
    return queued
      ? { ...base, state: "queued", shouldNotify: false }
      : { ...base, state: "behind", shouldNotify: true };
  }
  if (raw > cfg.slightlyBehindMinutes) return { ...base, state: "slightlyBehind", shouldNotify: false };
  return { ...base, state: "onTime", shouldNotify: false };
}
