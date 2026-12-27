import { describe, expect, it } from "vitest";
import { reachFor, setLength, toBag } from "./lengths";

describe("lengdene spillerne legger inn", () => {
  it("holder seg innenfor det som er mulig, og kan tas bort", () => {
    expect(setLength({}, "D", 900)).toEqual({ D: 350 });
    expect(setLength({}, "PW", 3)).toEqual({ PW: 20 });
    expect(setLength({ D: 210 }, "D", null)).toEqual({});
    expect(toBag({ D: 210 })).toEqual({ D: { carry: 210 } });
  });
  it("gjør aldri avstanden det varsles innenfor kortere enn standarden", () => {
    expect(reachFor([])).toBe(250);
    expect(reachFor([{ D: 120 }, {}])).toBe(250);
    expect(reachFor([{ "7i": 140 }, { D: 240 }])).toBe(290);
  });
});
