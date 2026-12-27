import { describe, expect, it } from "vitest";
import { nearestDefibrillator, readable } from "./emergency";
import { isLive, isYes, PLAY_THROUGH_MS, wePass, type PlayThrough } from "./playThrough";

const p = (o: Partial<PlayThrough>): PlayThrough => ({ id: "1", kind: "ask", from: "us", at: 1000, answer: null, ...o });

describe("spill igjennom", () => {
  it("gjelder bare en stund", () => {
    expect(isLive(p({}), 1000 + PLAY_THROUGH_MS - 1)).toBe(true);
    expect(isLive(p({}), 1000 + PLAY_THROUGH_MS)).toBe(false);
    expect(isLive(null, 0)).toBe(false);
  });
  it("vet hvem som skal forbi", () => {
    expect([wePass(p({})), wePass(p({ from: "them" })), wePass(p({ kind: "offer" })), wePass(p({ kind: "offer", from: "them" }))]).toEqual([true, false, false, true]);
    expect([isYes("now"), isYes("next"), isYes("waiting"), isYes("no"), isYes(null)]).toEqual([true, true, false, false, false]);
  });
});

describe("nød", () => {
  it("finner den nærmeste hjertestarteren, og sier ingenting når banen ikke har lagt inn noen", () => {
    const here = { lat: 59.56, lng: 5.37 };
    const emergency = { example: true, meetingPoint: { name: "P", position: here }, defibrillators: [{ name: "Langt", position: { lat: 59.57, lng: 5.37 } }, { name: "Nær", position: { lat: 59.561, lng: 5.37 } }] };
    expect(nearestDefibrillator({ emergency }, here)).toEqual({ name: "Nær", meters: 111 });
    expect(nearestDefibrillator({}, here)).toBeNull();
    expect(readable(here)).toBe("59.56000, 5.37000");
  });
});
