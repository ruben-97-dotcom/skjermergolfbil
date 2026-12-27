import { describe, expect, it } from "vitest";
import { isFreshMessage, mustStop, PAIRING_KEYS, PROBLEMS } from "./cartProblem";

describe("meld problem", () => {
  it("bilen skal alltid stå med feil på bremser eller styring, og bare da uten å spørre", () => {
    expect(PROBLEMS.filter(mustStop)).toEqual(["bremser", "styring"]);
  });
  it("meldinger eldre enn en time vises ikke for de neste som får bilen", () => {
    const now = 10_000_000;
    expect(isFreshMessage(now - 59 * 60_000, now)).toBe(true);
    expect(isFreshMessage(now - 60 * 60_000, now)).toBe(false);
    expect(isFreshMessage(NaN, now)).toBe(false);
  });
  it("koden har ingen tegn som er lette å forveksle", () => {
    expect(PAIRING_KEYS).toHaveLength(31);
    expect(PAIRING_KEYS).not.toMatch(/[ILO01]/);
  });
});
