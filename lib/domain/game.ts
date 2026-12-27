/**
 * Spillformene på skjermen: stillingen regnes ut fra scorekortet, aldri lagret for seg.
 * Handicap brukes som det står (avrundet), uten slope og banevurdering, og stillingen er derfor veiledende.
 */
import type { Hole, Player, Score } from "./types";
import { strokesFor } from "./score";

export const GAME_FORMATS = ["stableford", "strokes", "matchplay", "skins", "bestball", "scramble"] as const;
export type GameFormat = (typeof GAME_FORMATS)[number];
export interface Game {
  format: GameFormat;
  holes: 9 | 18;
  /** Første hull: 1 eller 10 (bare for ni hull). */
  start: 1 | 10;
  withHcp: boolean;
}
type GameHole = Pick<Hole, "number" | "par" | "hcpIndex">;

/** Hvor mange som må være med. Lagspill går også med bare ett lag (to spillere) mot banen. */
export const PLAYERS_NEEDED: Record<GameFormat, readonly [number, number]> = { stableford: [1, 4], strokes: [1, 4], matchplay: [2, 2], skins: [2, 4], bestball: [2, 4], scramble: [2, 4] };
export const canPlay = (format: GameFormat, players: number) => players >= PLAYERS_NEEDED[format][0] && players <= PLAYERS_NEEDED[format][1];

export function gameHoles(game: Game, holes: readonly GameHole[]): GameHole[] {
  const from = game.holes === 9 ? game.start : 1;
  return holes.filter((h) => h.number >= from && h.number < from + game.holes);
}

/** Slagene en spiller får på hvert hull. Vanskeligste hull først. Ni hull gir halvt handicap. Pluss-handicap gir slag tilbake på de letteste. */
export function strokesGiven(hcp: number, holes: readonly GameHole[]): Record<number, number> {
  const order = [...holes].sort((a, b) => a.hcpIndex - b.hcpIndex);
  const n = order.length;
  const total = Math.round((hcp * n) / 18);
  return Object.fromEntries(
    order.map((h, i) => {
      if (total >= 0) return [h.number, Math.floor(total / n) + (i < total % n ? 1 : 0)];
      return [h.number, -(Math.floor(-total / n) + (n - 1 - i < -total % n ? 1 : 0)) || 0];
    }),
  );
}

export interface Side {
  players: string[];
  /** Poeng, skins, eller slag i forhold til par. I matchspill antall hull vunnet. */
  score: number;
  /** Antall hull som er talt med. */
  thru: number;
}
export interface Standing {
  sides: Side[];
  /** Sidene som leder (flere når det er likt). Tom før noe er spilt. */
  leaders: number[];
  /** Hull som gjenstår å føre. */
  left: number;
  /** Matchspill: avgjort når ledelsen er større enn hullene som er igjen. */
  decided: boolean;
  /** Skins: hvor mange som ligger i potten fra delte hull. */
  pot: number;
}

export function standing(game: Game, players: readonly Player[], scores: Score[], courseHoles: readonly GameHole[]): Standing {
  const holes = gameHoles(game, courseHoles);
  const team = game.format === "bestball" || game.format === "scramble";
  const groups = team ? (players.length > 2 ? [players.slice(0, 2), players.slice(2)] : [players.slice()]) : players.map((p) => [p]);
  const low = Math.min(...players.map((p) => p.hcp ?? 0));
  const given = new Map(
    players.map((p) => {
      // I matchspill får den med høyest handicap bare forskjellen. I scramble deles handicapet på laget.
      const hcp = !game.withHcp ? 0 : game.format === "matchplay" ? (p.hcp ?? 0) - low : (p.hcp ?? 0);
      return [p.id, strokesGiven(hcp, holes)];
    }),
  );
  const teamGiven = groups.map((g) => (game.format === "scramble" && game.withHcp ? strokesGiven(scrambleHcp(g), holes) : null));

  /** Netto på hullet. null når det ikke er ført nok. I scramble føres slagene på den første på laget. */
  const net = (g: number, h: GameHole): number | null => {
    const side = groups[g]!;
    if (game.format === "scramble") {
      const s = strokesFor(scores, side[0]!.id, h.number);
      return s === null ? null : s - (teamGiven[g]?.[h.number] ?? 0);
    }
    const all = side.map((p) => {
      const s = strokesFor(scores, p.id, h.number);
      return s === null ? null : s - given.get(p.id)![h.number]!;
    });
    return all.some((s) => s === null) ? null : Math.min(...(all as number[]));
  };

  const sides: Side[] = groups.map((g) => ({ players: g.map((p) => p.id), score: 0, thru: 0 }));
  let left = 0;
  let pot = 0;
  let decided = false;
  let open = true; // skins må telles i rekkefølge: en pott kan ikke deles ut over et hull som mangler
  for (const h of holes) {
    const nets = groups.map((_, i) => net(i, h));
    const complete = nets.every((n) => n !== null);
    if (!complete) left++;
    if (game.format === "matchplay" || game.format === "skins") {
      if (!complete) {
        if (game.format === "skins") open = false;
        continue;
      }
      if (!open || decided) continue;
      sides.forEach((s) => s.thru++);
      const best = Math.min(...(nets as number[]));
      const winners = nets.flatMap((n, i) => (n === best ? [i] : []));
      if (game.format === "skins") {
        if (winners.length === 1) {
          sides[winners[0]!]!.score += 1 + pot;
          pot = 0;
        } else pot++;
      } else if (winners.length === 1) sides[winners[0]!]!.score++;
      continue;
    }
    nets.forEach((n, i) => {
      if (n === null) return;
      sides[i]!.thru++;
      sides[i]!.score += game.format === "stableford" ? Math.max(0, 2 + h.par - n) : n - h.par;
    });
  }
  if (game.format === "matchplay") decided = sides.length === 2 && Math.abs(sides[0]!.score - sides[1]!.score) > left;
  const played = sides.some((s) => s.thru > 0);
  const most = game.format !== "strokes" && game.format !== "bestball" && game.format !== "scramble";
  const counted = sides.filter((s) => s.thru > 0).map((s) => s.score);
  const top = most ? Math.max(...counted) : Math.min(...counted);
  const leaders = played ? sides.flatMap((s, i) => (s.thru > 0 && s.score === top ? [i] : [])) : [];
  return { sides, leaders, left, decided, pot };
}

/** To på laget: 35 % av det laveste og 15 % av det høyeste handicapet. */
function scrambleHcp(team: readonly Player[]): number {
  const [a = 0, b = 0] = team.map((p) => p.hcp ?? 0).sort((x, y) => x - y);
  return a * 0.35 + b * 0.15;
}
