import { describe, expect, it } from "vitest";
import { canPlay, gameHoles, standing, strokesGiven, type Game } from "./game";
import type { Player, Score } from "./types";

const holes = Array.from({ length: 18 }, (_, i) => ({ number: i + 1, par: 4 as const, hcpIndex: i + 1 }));
const P = (id: string, hcp: number): Player => ({ id, firstName: id, lastName: "", hcp });
const card = (rows: Record<string, number[]>): Score[] => Object.entries(rows).flatMap(([playerId, s]) => s.map((strokes, i) => ({ sessionId: "s", playerId, holeNumber: i + 1, strokes })));
const game = (o: Partial<Game>): Game => ({ format: "strokes", holes: 18, start: 1, withHcp: false, ...o });

describe("slagene man får", () => {
  it("vanskeligste hull først, flere runder over 18, og halvparten på ni hull", () => {
    const s = strokesGiven(20, holes);
    expect([s[1], s[2], s[3], s[18]]).toEqual([2, 2, 1, 1]);
    const nine = strokesGiven(18, gameHoles(game({ holes: 9, start: 10 }), holes));
    expect(Object.values(nine).reduce((a, b) => a + b, 0)).toBe(9);
  });
  it("pluss-handicap gir slag tilbake på de letteste hullene", () => {
    const s = strokesGiven(-2, holes);
    expect([s[18], s[17], s[16], s[1]]).toEqual([-1, -1, 0, 0]);
  });
});

describe("stillingen", () => {
  const two = [P("a", 0), P("b", 18)];
  it("ingen leder før noe er ført", () => {
    const s = standing(game({}), two, [], holes);
    expect(s.leaders).toEqual([]);
    expect(s.left).toBe(18);
  });
  it("slagspill og stableford, med og uten handicap", () => {
    const c = card({ a: [4, 5], b: [5, 5] });
    expect(standing(game({}), two, c, holes).sides.map((s) => s.score)).toEqual([1, 2]);
    const net = standing(game({ withHcp: true }), two, c, holes);
    expect(net.sides.map((s) => s.score)).toEqual([1, 0]);
    expect(net.leaders).toEqual([1]);
    expect(standing(game({ format: "stableford", withHcp: true }), two, c, holes).sides.map((s) => s.score)).toEqual([3, 4]);
    expect(standing(game({ format: "stableford" }), two, card({ a: [9], b: [4] }), holes).sides[0]!.score).toBe(0);
  });
  it("matchspill er avgjort når ledelsen er større enn hullene som er igjen", () => {
    const all = (n: number) => Array.from({ length: n }, () => 4);
    const lost = (n: number) => Array.from({ length: n }, () => 5);
    expect(standing(game({ format: "matchplay" }), two, card({ a: all(9), b: lost(9) }), holes).decided).toBe(false);
    const s = standing(game({ format: "matchplay" }), two, card({ a: all(10), b: lost(10) }), holes);
    expect([s.decided, s.left, s.leaders]).toEqual([true, 8, [0]]);
  });
  it("skins: et delt hull legger seg i potten, og et hull som mangler, stopper tellingen", () => {
    const s = standing(game({ format: "skins" }), two, card({ a: [4, 4, 3], b: [4, 4, 4] }), holes);
    expect(s.sides.map((x) => x.score)).toEqual([3, 0]);
    expect(s.pot).toBe(0);
    const gap = card({ a: [4, 4, 3], b: [4, 4, 4] }).filter((x) => x.holeNumber !== 2);
    expect(standing(game({ format: "skins" }), two, gap, holes).sides.map((x) => x.score)).toEqual([0, 0]);
  });
  it("lagspill: beste ball teller, og i scramble føres én score per lag", () => {
    const four = [P("a", 0), P("b", 0), P("c", 0), P("d", 0)];
    const c = card({ a: [4], b: [6], c: [5], d: [5] });
    expect(standing(game({ format: "bestball" }), four, c, holes).sides.map((s) => s.score)).toEqual([0, 1]);
    expect(standing(game({ format: "scramble" }), four, card({ a: [3], c: [4] }), holes).sides.map((s) => s.score)).toEqual([-1, 0]);
  });
  it("matchspill er for to, og én kan ikke spille skins", () => {
    expect([canPlay("matchplay", 2), canPlay("matchplay", 3), canPlay("skins", 1), canPlay("strokes", 1)]).toEqual([true, false, false, true]);
  });
});
