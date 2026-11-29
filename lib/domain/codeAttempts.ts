/** Begrensning av kodeforsøk på låst skjerm: 5 feil → sperret i 60 s. */
import type { EpochMs } from "./types";

export const ATTEMPT_DEFAULTS = { maxFailures: 5, lockoutSeconds: 60 } as const;

export interface AttemptState {
  failures: number;
  lockedUntil: EpochMs | null;
}

export const initialAttempts: AttemptState = { failures: 0, lockedUntil: null };

export function isLockedOut(s: AttemptState, now: EpochMs): boolean {
  return s.lockedUntil != null && now < s.lockedUntil;
}

export function registerFailure(s: AttemptState, now: EpochMs, cfg = ATTEMPT_DEFAULTS): AttemptState {
  const base = s.lockedUntil != null && now >= s.lockedUntil ? initialAttempts : s;
  const failures = base.failures + 1;
  return failures >= cfg.maxFailures
    ? { failures: 0, lockedUntil: now + cfg.lockoutSeconds * 1000 }
    : { failures, lockedUntil: null };
}

export function remainingAttempts(s: AttemptState, cfg = ATTEMPT_DEFAULTS): number {
  return cfg.maxFailures - s.failures;
}
