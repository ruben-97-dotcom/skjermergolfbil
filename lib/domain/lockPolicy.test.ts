/**
 * Tester for SIKKERHETSREGELEN: bilen skal ALDRI låses mens den kjører.
 * Hvis en av disse feiler, IKKE endre testen for å få den grønn uten å ha
 * forstått konsekvensen – en lås under kjøring kan skade folk.
 */
import { describe, expect, it } from "vitest";
import { isSafeToLock, LOCK_POLICY_DEFAULTS, nextStationarySince, shouldAutoLock, type LockContext } from "./lockPolicy";

const S = 1000;
const MIN = 60 * S;
const NOW = Date.UTC(2026, 5, 1, 14, 30);

const ctx = (over: Partial<LockContext> = {}): LockContext => ({
  now: NOW,
  speedKmh: 0,
  lastFixAt: NOW - 1 * S,
  stationarySince: NOW - 60 * S,
  insideClubhouse: true,
  rentalOver: true,
  rentalEndedAt: NOW - 5 * MIN,
  ...over,
});

describe("isSafeToLock – hard invariant for ALLE lock()-kall", () => {
  it.each([5, 12, 25, 1.5])("låser ALDRI når bilen kjører (%s km/t)", (kmh) => {
    expect(isSafeToLock(ctx({ speedKmh: kmh, stationarySince: null })).allowed).toBe(false);
    expect(shouldAutoLock(ctx({ speedKmh: kmh, stationarySince: null })).allowed).toBe(false);
  });

  it("låser ikke når farten er ukjent", () => {
    expect(isSafeToLock(ctx({ speedKmh: null }))).toEqual({ allowed: false, reason: "speedUnknown" });
  });

  it("låser ikke uten posisjon", () => {
    expect(isSafeToLock(ctx({ lastFixAt: null }))).toEqual({ allowed: false, reason: "noFix" });
  });

  it("låser ikke på en gammel posisjon (kan ha begynt å kjøre)", () => {
    const stale = NOW - (LOCK_POLICY_DEFAULTS.maxFixAgeSeconds + 1) * S;
    expect(isSafeToLock(ctx({ lastFixAt: stale }))).toEqual({ allowed: false, reason: "staleFix" });
  });

  it("låser ikke ved et kort stopp", () => {
    expect(isSafeToLock(ctx({ stationarySince: NOW - 2 * S })).reason).toBe("notStationaryLongEnough");
  });

  it("tillater lås når bilen står stille med fersk posisjon", () => {
    expect(isSafeToLock(ctx()).allowed).toBe(true);
  });
});

describe("shouldAutoLock", () => {
  it("låser når tiden er ute og bilen står stille i klubbhusets geofence", () => {
    expect(shouldAutoLock(ctx())).toEqual({ allowed: true, reason: "stationaryInClubhouse" });
  });

  it("låser ikke mens leietiden løper, selv i klubbhuset (f.eks. etter hull 9)", () => {
    expect(shouldAutoLock(ctx({ rentalOver: false })).reason).toBe("rentalActive");
  });

  it("venter X minutter utenfor klubbhuset etter at tiden er ute", () => {
    const d = shouldAutoLock(ctx({ insideClubhouse: false, stationarySince: NOW - 3 * MIN, rentalEndedAt: NOW - 20 * MIN }));
    expect(d).toEqual({ allowed: false, reason: "waitingAfterExpiry" });
  });

  it("låser utenfor klubbhuset når bilen har stått stille i X minutter etter utløp", () => {
    const x = LOCK_POLICY_DEFAULTS.stationaryMinutesAfterExpiry;
    const d = shouldAutoLock(ctx({ insideClubhouse: false, stationarySince: NOW - (x + 1) * MIN, rentalEndedAt: NOW - 30 * MIN }));
    expect(d).toEqual({ allowed: true, reason: "stationaryAfterExpiry" });
  });

  it("stillestående FØR utløp teller bare fra utløpstidspunktet", () => {
    const x = LOCK_POLICY_DEFAULTS.stationaryMinutesAfterExpiry;
    const d = shouldAutoLock(ctx({ insideClubhouse: false, stationarySince: NOW - 60 * MIN, rentalEndedAt: NOW - (x - 1) * MIN }));
    expect(d.allowed).toBe(false);
  });

  it("låser ikke utenfor klubbhuset hvis bilen kjører, uansett hvor lenge tiden har vært ute", () => {
    const d = shouldAutoLock(ctx({ insideClubhouse: false, speedKmh: 8, stationarySince: null, rentalEndedAt: NOW - 120 * MIN }));
    expect(d).toEqual({ allowed: false, reason: "moving" });
  });
});

describe("nextStationarySince", () => {
  it("nullstilles når bilen kjører eller farten er ukjent", () => {
    expect(nextStationarySince(NOW - MIN, 10, NOW)).toBeNull();
    expect(nextStationarySince(NOW - MIN, null, NOW)).toBeNull();
  });
  it("beholder første stillestående tidspunkt", () => {
    expect(nextStationarySince(null, 0, NOW)).toBe(NOW);
    expect(nextStationarySince(NOW - MIN, 0.4, NOW)).toBe(NOW - MIN);
  });
});
