import { describe, expect, it } from "vitest";
import demo from "@/config/courses/demo.json";
import { existsSync } from "node:fs";
import { MODEL_FILES } from "@/components/game3d/load";
import haugaland from "@/config/courses/haugaland.json";
import nordvegen from "@/config/courses/nordvegen.json";
import { registerFailure, initialAttempts, isLockedOut, remainingAttempts } from "./codeAttempts";
import { parseCourse } from "./course";
import { nextDrivingMode } from "./drivingMode";
import { distanceMeters, offset } from "./geo";
import { initialRound, updateRound } from "./roundTracker";
import { assessSafety } from "./safety";

const course = parseCourse(demo);

describe("banedata", () => {
  it("demo-banen har 18 gyldige hull med unike hcp-indekser", () => {
    expect(course.holes).toHaveLength(18);
    expect(new Set(course.holes.map((h) => h.hcpIndex)).size).toBe(18);
  });
  it("Nordvegen har klubbens scorekort: par 70, hull 8 er par 4 / 271 m / indeks 15 med kamera og flyover", () => {
    const n = parseCourse(nordvegen);
    expect(n.holes.reduce((s, h) => s + h.par, 0)).toBe(70);
    expect(n.holes[7]).toMatchObject({ number: 8, par: 4, lengthMeters: 271, hcpIndex: 15, blindSpot: true });
    expect(n.holes[7]!.media?.flyoverVideo).toMatch(/hull-8\.mp4$/);
  });
  it("avviser hull uten koordinater", () => {
    const bad = structuredClone(demo) as { holes: { tee?: unknown }[] };
    delete bad.holes[3]!.tee;
    expect(() => parseCourse(bad)).toThrow(/hull 4/);
  });
});

describe("geo", () => {
  it("offset og distanceMeters stemmer overens", () => {
    const p = { lat: 59.96, lng: 10.64 };
    expect(distanceMeters(p, offset(p, 45, 200))).toBeCloseTo(200, 0);
  });
});

describe("kodeforsøk", () => {
  it("sperrer i 60 s etter 5 feil, og åpner igjen etterpå", () => {
    let s = initialAttempts;
    for (let i = 0; i < 4; i++) s = registerFailure(s, 0);
    expect(remainingAttempts(s)).toBe(1);
    s = registerFailure(s, 0);
    expect(isLockedOut(s, 59_000)).toBe(true);
    expect(isLockedOut(s, 60_000)).toBe(false);
    expect(registerFailure(s, 61_000).failures).toBe(1);
  });
});

describe("kjøremodus", () => {
  it("går inn over 5 km/t og ut under 3 km/t", () => {
    expect(nextDrivingMode(false, 4)).toBe(false);
    expect(nextDrivingMode(false, 6)).toBe(true);
    expect(nextDrivingMode(true, 4)).toBe(true);
    expect(nextDrivingMode(true, 2)).toBe(false);
    expect(nextDrivingMode(true, null)).toBe(true);
  });
});

describe("rundesporing", () => {
  const h1 = course.holes[0]!;
  const h2 = course.holes[1]!;
  it("starter når bilen forlater tee 1, og bytter hull ved neste tee", () => {
    let s = updateRound(initialRound(), course, course.clubhouse.center, 0);
    expect(s.firstTee).toBe("notVisited");
    s = updateRound(s, course, h1.tee, 1000);
    expect(s.firstTee).toBe("inside");
    s = updateRound(s, course, h1.green.middle, 2000);
    expect(s).toMatchObject({ firstTee: "left", leftFirstTeeAt: 2000, currentHole: 1 });
    s = updateRound(s, course, h2.tee, 3000);
    expect(s.currentHole).toBe(2);
    expect(s.completions[1]).toBe(3000);
  });
});

describe("SafeGolf-status", () => {
  const hole = { number: 4, blindSpot: true };
  const cart = { lat: 59.96, lng: 10.64 };
  const at = (m: number) => offset(cart, 0, m);
  it("grønn når ingen er på hullet", () => {
    expect(assessSafety(hole, cart, [{ id: "g", kind: "group", position: at(100), holeNumber: 5, inBlindSpot: false }]).level).toBe("clear");
  });
  it("rød når noen står i blindsonen", () => {
    const r = assessSafety(hole, cart, [{ id: "g", kind: "group", position: at(350), holeNumber: 4, inBlindSpot: true }]);
    expect(r.level).toBe("danger");
    expect(r.nearestMeters).toBe(350);
  });
  it("gul når noen er på hullet utenfor rekkevidde og ikke i blindsone", () => {
    expect(assessSafety(hole, cart, [{ id: "w", kind: "walker", position: at(400), holeNumber: 4, inBlindSpot: false }]).level).toBe("caution");
  });
});

import { stepStrokes, totals } from "./score";

describe("score", () => {
  it("første trykk setter par, deretter ±1 innenfor 1–15", () => {
    expect(stepStrokes(null, 4, 1)).toBe(4);
    expect(stepStrokes(null, 4, -1)).toBe(3);
    expect(stepStrokes(1, 3, -1)).toBe(1);
    expect(stepStrokes(5, 4, 1)).toBe(6);
  });
  it("summerer ut/inn/totalt", () => {
    const s = [
      { sessionId: "s", playerId: "a", holeNumber: 1, strokes: 5 },
      { sessionId: "s", playerId: "a", holeNumber: 10, strokes: 4 },
      { sessionId: "s", playerId: "b", holeNumber: 1, strokes: 3 },
    ];
    expect(totals(s, "a", course.holes)).toEqual({ out: 5, in: 4, total: 9 });
  });
});

import { fromHoleFrame, toHoleFrame } from "./holeFrame";

describe("hullets koordinater (langs/side)", () => {
  // Hull 8 på Nordvegen, som i SafeGolf-appen
  const tee = { lat: 59.4006689, lng: 5.2426647 };
  const flag = { lat: 59.398865, lng: 5.2447186 };
  it("flagget ligger 232 m rett fram", () => {
    const f = toHoleFrame(tee, flag, flag);
    expect(f.langs).toBeCloseTo(232.1, 0);
    expect(Math.abs(f.side)).toBeLessThan(0.01);
  });
  it("går fram og tilbake, og positiv side er til høyre", () => {
    const p = fromHoleFrame(tee, flag, { langs: 150, side: 9 });
    const back = toHoleFrame(tee, flag, p);
    expect(back.langs).toBeCloseTo(150, 3);
    expect(back.side).toBeCloseTo(9, 3);
    // Spilleretningen er sørøst (≈150°): høyre er sørvest, altså lavere lengdegrad enn linja.
    const onLine = fromHoleFrame(tee, flag, { langs: 150, side: 0 });
    expect(p.lng).toBeLessThan(onLine.lng);
  });
});

import { minutesOnCurrentHole, roundOnSchedule } from "./roundTracker";
import { evaluatePace } from "./pace";

describe("tee-demo: runde i rute på et hull", () => {
  const n = parseCourse(nordvegen);
  const NOW = Date.UTC(2026, 5, 1, 12, 0);
  it("står på hull 8, to minutter inn, med hull 1–7 fullført på måltid", () => {
    const r = roundOnSchedule(n, 8, NOW);
    expect(r.currentHole).toBe(8);
    expect(Object.keys(r.completions)).toHaveLength(7);
    expect(minutesOnCurrentHole(r, n, NOW)).toBeCloseTo(2, 5);
    const pace = evaluatePace({ holes: n.holes, now: NOW, leftFirstTeeAt: r.leftFirstTeeAt, bookingTeeTime: null, currentHole: 8, completions: r.completions, groupAheadDistanceMeters: 300 });
    expect(pace).toMatchObject({ state: "onTime", deltaMinutes: 0 });
  });
});

import { courseAssets } from "@/lib/hooks/useOfflineCache";

describe("lagring på nettbrettet", () => {
  it("banen i 3D lagres på nettbrettet, alle filene, og alle hull vises i den", () => {
    const course = parseCourse(haugaland);
    const urls = courseAssets(course);
    for (const f of MODEL_FILES) {
      const url = `/courses/haugaland/bane3d/${f}`;
      expect(urls).toContain(url);
      expect(existsSync(`public${url}`), url).toBe(true);
    }
    expect(course.holes).toHaveLength(18);
  });
  it("tar med 3D-modellen og bildene for banen, men ikke film", () => {
    const urls = courseAssets(parseCourse(nordvegen));
    expect(urls).toContain("/courses/nordvegen/hull-8-3d/3d.html");
    expect(urls.some((u) => u.endsWith(".mp4"))).toBe(false);
    expect(urls.length).toBeGreaterThanOrEqual(3);
  });
});
