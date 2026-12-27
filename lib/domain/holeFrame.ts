/**
 * Hullets egne koordinater, samme som SafeGolf-appen og 3D-modellen bruker:
 * meter framover langs rett linje fra tee mot flagget (`langs`) og meter til
 * siden, positivt til høyre for spilleretningen (`side`).
 */
import type { LatLng } from "./types";

export interface HolePoint {
  langs: number;
  side: number;
}

const M_PER_DEG_LAT = 111_320;

function project(origin: LatLng) {
  const mPerLng = M_PER_DEG_LAT * Math.cos((origin.lat * Math.PI) / 180);
  return {
    toM: (p: LatLng) => ({ x: (p.lng - origin.lng) * mPerLng, y: (p.lat - origin.lat) * M_PER_DEG_LAT }),
    toP: (m: { x: number; y: number }): LatLng => ({ lat: origin.lat + m.y / M_PER_DEG_LAT, lng: origin.lng + m.x / mPerLng }),
  };
}

export function toHoleFrame(tee: LatLng, flag: LatLng, p: LatLng): HolePoint {
  const pr = project(tee);
  const m = pr.toM(flag);
  const q = pr.toM(p);
  const len = Math.hypot(m.x, m.y) || 1;
  const ux = m.x / len;
  const uy = m.y / len;
  return { langs: q.x * ux + q.y * uy, side: q.x * uy - q.y * ux };
}

export function fromHoleFrame(tee: LatLng, flag: LatLng, h: HolePoint): LatLng {
  const pr = project(tee);
  const m = pr.toM(flag);
  const len = Math.hypot(m.x, m.y) || 1;
  const ux = m.x / len;
  const uy = m.y / len;
  return pr.toP({ x: h.langs * ux + h.side * uy, y: h.langs * uy - h.side * ux });
}

/** Et punkt `langs` meter ut på spillelinja og `side` meter til høyre for den, for hull som svinger. */
export function fromHoleLine(line: LatLng[], h: HolePoint): LatLng {
  let left = h.langs;
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const m = project(a).toM(b);
    const len = Math.hypot(m.x, m.y);
    if (left <= len || i === line.length - 2) return fromHoleFrame(a, b, { langs: left, side: h.side });
    left -= len;
  }
  return line[0]!;
}
