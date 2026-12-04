/**
 * Pinneplassering: hvor på green pinnen står, slik det står på et pinnekart –
 * meter inn fra forkant, meter fra nærmeste sidekant, og hvor dyp og bred green er der pinnen står.
 * Alt regnes i hullets egne meter (se holeFrame.ts): `langs` framover fra tee mot flagget, `side` til høyre.
 */
import type { HolePoint } from "./holeFrame";

export interface PinPlacement {
  /** Meter fra forkant av green (mot tee) inn til pinnen, målt langs spilleretningen. */
  fromFront: number;
  /** Meter fra pinnen til bakkant. */
  fromBack: number;
  /** Greenens dybde der pinnen står (fromFront + fromBack). */
  depth: number;
  /** Meter fra venstre kant, sett fra tee. */
  fromLeft: number;
  /** Meter fra høyre kant, sett fra tee. */
  fromRight: number;
  /** Greenens bredde der pinnen står (fromLeft + fromRight). */
  width: number;
}

/** Der kanten krysser en rett linje: verdiene av `along` der `across` er lik `at`. */
function crossings(outline: HolePoint[], across: (p: HolePoint) => number, along: (p: HolePoint) => number, at: number): number[] {
  const hits: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]!;
    const b = outline[(i + 1) % outline.length]!;
    const ca = across(a) - at;
    const cb = across(b) - at;
    if (ca === cb || ca > 0 === cb > 0) continue; // kanten ligger på samme side av linja
    hits.push(along(a) + ((along(b) - along(a)) * ca) / (ca - cb));
  }
  return hits;
}

/**
 * Hvor pinnen står på green. Returnerer null når greenkanten mangler (færre enn tre punkter)
 * eller pinnen ligger utenfor kanten – da er dataene feil, og vi viser heller ingenting enn noe galt.
 */
export function pinPlacement(outline: HolePoint[], pin: HolePoint): PinPlacement | null {
  if (outline.length < 3) return null;
  const langs = crossings(outline, (p) => p.side, (p) => p.langs, pin.side);
  const side = crossings(outline, (p) => p.langs, (p) => p.side, pin.langs);
  if (langs.length < 2 || side.length < 2) return null;
  const front = Math.min(...langs);
  const back = Math.max(...langs);
  const left = Math.min(...side);
  const right = Math.max(...side);
  if (pin.langs < front || pin.langs > back || pin.side < left || pin.side > right) return null;
  return {
    fromFront: pin.langs - front,
    fromBack: back - pin.langs,
    depth: back - front,
    fromLeft: pin.side - left,
    fromRight: right - pin.side,
    width: right - left,
  };
}
