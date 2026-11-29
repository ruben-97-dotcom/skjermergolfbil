import { describe, expect, it } from "vitest";
import { buildCheckpoints, cumulativeTargets, evaluatePace, resolveStartTime, type PaceInput } from "./pace";

const MIN = 60_000;
const T0 = Date.UTC(2026, 5, 1, 10, 0);
const holes = [
  { number: 1, targetMinutes: 13 },
  { number: 2, targetMinutes: 16 },
  { number: 3, targetMinutes: 10 },
];

const input = (over: Partial<PaceInput> = {}): PaceInput => ({
  holes,
  now: T0,
  leftFirstTeeAt: T0,
  bookingTeeTime: T0 - 10 * MIN,
  currentHole: 1,
  completions: {},
  groupAheadDistanceMeters: 300,
  ...over,
});

describe("resolveStartTime", () => {
  it("bruker tidspunktet bilen forlot tee 1 når det finnes", () => {
    expect(resolveStartTime(T0, T0 - MIN)).toEqual({ startedAt: T0, source: "firstTee" });
  });
  it("faller tilbake til starttid fra bookingen", () => {
    expect(resolveStartTime(null, T0)).toEqual({ startedAt: T0, source: "booking" });
  });
  it("gir null uten noen kilde", () => {
    expect(resolveStartTime(null, null).startedAt).toBeNull();
  });
});

describe("cumulativeTargets / buildCheckpoints", () => {
  it("summerer måltid kumulativt", () => {
    expect(cumulativeTargets(holes)).toEqual([13, 29, 39]);
  });
  it("sammenligner faktisk tid med kumulativt måltid ved hvert kontrollpunkt", () => {
    const cps = buildCheckpoints(holes, T0, { 1: T0 + 15 * MIN, 2: T0 + 27 * MIN });
    expect(cps[0]).toMatchObject({ holeNumber: 1, targetCumulativeMinutes: 13, deltaMinutes: 2 });
    expect(cps[1]).toMatchObject({ holeNumber: 2, targetCumulativeMinutes: 29, deltaMinutes: -2 });
    expect(cps[2]).toMatchObject({ actualAt: null, deltaMinutes: null });
  });
});

describe("evaluatePace", () => {
  it("er ikke startet før starttid", () => {
    expect(evaluatePace(input({ leftFirstTeeAt: null, bookingTeeTime: T0 + MIN })).state).toBe("notStarted");
  });

  it("er i rute når man følger måltiden", () => {
    const s = evaluatePace(input({ now: T0 + 12 * MIN }));
    expect(s.state).toBe("onTime");
    expect(s.shouldNotify).toBe(false);
  });

  it("viser «3 min bak» uten melding når avviket er ≤ 5 min", () => {
    const s = evaluatePace(input({ now: T0 + 16 * MIN, currentHole: 2, completions: { 1: T0 + 16 * MIN } }));
    expect(s).toMatchObject({ state: "slightlyBehind", deltaMinutes: 3, shouldNotify: false });
  });

  it("er ikke «bak» ved akkurat 5 min (må være > 5)", () => {
    const s = evaluatePace(input({ now: T0 + 18 * MIN, currentHole: 2, completions: { 1: T0 + 18 * MIN } }));
    expect(s.state).toBe("slightlyBehind");
  });

  it("er «bak» med melding når avviket > 5 min OG gruppen foran er langt unna", () => {
    const s = evaluatePace(input({ now: T0 + 20 * MIN, currentHole: 2, completions: { 1: T0 + 20 * MIN }, groupAheadDistanceMeters: 400 }));
    expect(s).toMatchObject({ state: "behind", deltaMinutes: 7, shouldNotify: true });
  });

  it("står i kø: > 5 min bak, men gruppen foran er nær → ingen melding", () => {
    const s = evaluatePace(input({ now: T0 + 20 * MIN, currentHole: 2, completions: { 1: T0 + 20 * MIN }, groupAheadDistanceMeters: 60 }));
    expect(s).toMatchObject({ state: "queued", shouldNotify: false });
  });

  it("teller tid brukt på pågående hull når måltiden allerede er passert", () => {
    // Hull 1 har måltid 13 min; 21 min uten å nå tee 2 → 8 min bak.
    const s = evaluatePace(input({ now: T0 + 21 * MIN }));
    expect(s).toMatchObject({ state: "behind", deltaMinutes: 8 });
  });

  it("henter inn tid: i rute igjen etter å ha vært bak", () => {
    const s = evaluatePace(input({ now: T0 + 28 * MIN, currentHole: 3, completions: { 1: T0 + 20 * MIN, 2: T0 + 28 * MIN } }));
    expect(s.state).toBe("onTime");
  });

  it("ukjent avstand til gruppen foran regnes som ikke-kø", () => {
    const s = evaluatePace(input({ now: T0 + 21 * MIN, groupAheadDistanceMeters: null }));
    expect(s.state).toBe("behind");
  });

  it("bruker bookingtid når tee 1-start mangler", () => {
    const s = evaluatePace(input({ leftFirstTeeAt: null, bookingTeeTime: T0, now: T0 + 21 * MIN }));
    expect(s).toMatchObject({ startSource: "booking", state: "behind" });
  });
});
