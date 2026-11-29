/**
 * ╔══════════════════════════════════════════════════════════════════════╗
 * ║ SIKKERHETSREGEL: Bilen skal ALDRI låses mens den kjører.              ║
 * ║                                                                      ║
 * ║ lock() kan BARE kalles når bilen står stille, og automatisk låsing    ║
 * ║ skjer bare når leietiden/runden er over OG enten                     ║
 * ║   a) bilen står stille innenfor klubbhusets geofence, eller          ║
 * ║   b) bilen har stått stille i X minutter etter at tiden er ute.      ║
 * ║                                                                      ║
 * ║ «Står stille» krever en FERSK posisjon med KJENT fart under terskel, ║
 * ║ og at bilen har stått stille en stund. Ukjent fart/posisjon = kjører.║
 * ║ Endringer her krever oppdaterte tester i lockPolicy.test.ts.         ║
 * ╚══════════════════════════════════════════════════════════════════════╝
 */
import type { EpochMs } from "./types";

export const LOCK_POLICY_DEFAULTS = {
  /** Fart (km/t) under dette regnes som stillestående. */
  stationaryMaxKmh: 1,
  /** Bilen må ha stått stille minst så lenge før lås (unngår lås ved kort stopp). */
  minStationarySeconds: 10,
  /** Posisjon eldre enn dette regnes som ukjent. */
  maxFixAgeSeconds: 15,
  /** X: minutter stillestående etter utløpt tid før lås utenfor klubbhuset. */
  stationaryMinutesAfterExpiry: 10,
} as const;

export type LockPolicyConfig = typeof LOCK_POLICY_DEFAULTS;

export interface LockContext {
  now: EpochMs;
  /** Siste kjente fart i km/t, null = ukjent. */
  speedKmh: number | null;
  /** Tidspunkt for siste posisjon, null = ingen posisjon. */
  lastFixAt: EpochMs | null;
  /** Når bilen sist gikk fra kjøring til stillestående, null = kjører/ukjent. */
  stationarySince: EpochMs | null;
  insideClubhouse: boolean;
  /** Leietiden er ute, eller runden er avsluttet. */
  rentalOver: boolean;
  /** Når leietiden gikk ut (validTo), brukes for regel b. */
  rentalEndedAt: EpochMs | null;
}

export type LockDecision =
  | { allowed: true; reason: "stationaryInClubhouse" | "stationaryAfterExpiry" | "stationary" }
  | { allowed: false; reason: "moving" | "speedUnknown" | "noFix" | "staleFix" | "notStationaryLongEnough" | "rentalActive" | "waitingAfterExpiry" };

/**
 * Hard invariant: er det trygt å låse AKKURAT NÅ? Gjelder ALLE kall til lock(),
 * også manuelle (ansattmodus). Brukes av GuardedCartController.
 */
export function isSafeToLock(ctx: LockContext, cfg: LockPolicyConfig = LOCK_POLICY_DEFAULTS): LockDecision {
  if (ctx.lastFixAt == null) return { allowed: false, reason: "noFix" };
  if (ctx.now - ctx.lastFixAt > cfg.maxFixAgeSeconds * 1000) return { allowed: false, reason: "staleFix" };
  if (ctx.speedKmh == null) return { allowed: false, reason: "speedUnknown" };
  if (ctx.speedKmh > cfg.stationaryMaxKmh) return { allowed: false, reason: "moving" };
  if (ctx.stationarySince == null || ctx.now - ctx.stationarySince < cfg.minStationarySeconds * 1000) {
    return { allowed: false, reason: "notStationaryLongEnough" };
  }
  return { allowed: true, reason: "stationary" };
}

/** Skal bilen låses automatisk nå? Bygger på isSafeToLock. */
export function shouldAutoLock(ctx: LockContext, cfg: LockPolicyConfig = LOCK_POLICY_DEFAULTS): LockDecision {
  const safe = isSafeToLock(ctx, cfg);
  if (!safe.allowed) return safe;
  if (!ctx.rentalOver) return { allowed: false, reason: "rentalActive" };
  if (ctx.insideClubhouse) return { allowed: true, reason: "stationaryInClubhouse" };
  const since = Math.max(ctx.stationarySince ?? Infinity, ctx.rentalEndedAt ?? -Infinity);
  if (ctx.now - since >= cfg.stationaryMinutesAfterExpiry * 60_000) {
    return { allowed: true, reason: "stationaryAfterExpiry" };
  }
  return { allowed: false, reason: "waitingAfterExpiry" };
}

/** Holder styr på når bilen ble stillestående. Kalles for hver ny posisjon. */
export function nextStationarySince(
  prev: EpochMs | null,
  speedKmh: number | null,
  at: EpochMs,
  cfg: LockPolicyConfig = LOCK_POLICY_DEFAULTS,
): EpochMs | null {
  if (speedKmh == null || speedKmh > cfg.stationaryMaxKmh) return null;
  return prev ?? at;
}
