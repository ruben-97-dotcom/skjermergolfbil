import { describe, expect, it } from "vitest";
import { pinPlacement } from "./green";

// En rektangulær green: 20 m dyp (langs 200–220), 16 m bred (side −6 til 10).
const green = [
  { langs: 200, side: -6 },
  { langs: 220, side: -6 },
  { langs: 220, side: 10 },
  { langs: 200, side: 10 },
];

describe("pinPlacement", () => {
  it("måler inn fra forkant og fra sidekantene", () => {
    expect(pinPlacement(green, { langs: 212, side: 5 })).toEqual({ fromFront: 12, fromBack: 8, depth: 20, fromLeft: 11, fromRight: 5, width: 16 });
  });

  it("bruker dybden og bredden der pinnen står, ikke greenens største mål", () => {
    // Trekant med spissen mot tee: smal foran, bred bak.
    const tri = [
      { langs: 200, side: 0 },
      { langs: 220, side: -10 },
      { langs: 220, side: 10 },
    ];
    const p = pinPlacement(tri, { langs: 210, side: 0 })!;
    expect(p.fromFront).toBeCloseTo(10);
    expect(p.fromBack).toBeCloseTo(10);
    expect(p.width).toBeCloseTo(10); // halvveis inn er trekanten 10 m bred
    expect(p.fromLeft).toBeCloseTo(5);
  });

  it("gir null når pinnen ligger utenfor green eller kanten mangler", () => {
    expect(pinPlacement(green, { langs: 230, side: 0 })).toBeNull();
    expect(pinPlacement(green, { langs: 210, side: 14 })).toBeNull();
    expect(pinPlacement([], { langs: 210, side: 0 })).toBeNull();
  });

  it("tåler at kanten er oppgitt i motsatt rekkefølge", () => {
    expect(pinPlacement([...green].reverse(), { langs: 205, side: 0 })?.fromFront).toBe(5);
  });
});
