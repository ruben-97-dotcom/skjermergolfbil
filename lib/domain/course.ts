import type { Course, Geofence, Hole } from "./types";

/**
 * Validerer banedata (fra config/courses/*.json nå, fra Supabase senere).
 * Kaster en lesbar feil hvis noe mangler, så feil banefiler oppdages tidlig.
 */
export function parseCourse(raw: unknown): Course {
  const c = raw as Course;
  const fail = (msg: string): never => {
    throw new Error(`Ugyldig banedata (${c?.id ?? "ukjent"}): ${msg}`);
  };
  if (!c || typeof c !== "object") fail("ikke et objekt");
  if (!c.id || !c.name) fail("mangler id/navn");
  if (!Array.isArray(c.holes) || c.holes.length === 0) fail("mangler hull");
  if (!c.clubhouse?.center || !(c.clubhouse.radiusMeters > 0)) fail("mangler klubbhus-geofence");
  const seenIdx = new Set<number>();
  c.holes.forEach((h, i) => {
    if (h.number !== i + 1) fail(`hull ${i + 1} har nummer ${h.number}`);
    if (![3, 4, 5, 6].includes(h.par)) fail(`hull ${h.number}: ugyldig par`);
    if (!(h.targetMinutes > 0)) fail(`hull ${h.number}: mangler måltid`);
    if (!h.tee || !h.green?.front || !h.green?.middle || !h.green?.back) fail(`hull ${h.number}: mangler koordinater`);
    if (seenIdx.has(h.hcpIndex)) fail(`hull ${h.number}: hcp-indeks ${h.hcpIndex} brukt to ganger`);
    seenIdx.add(h.hcpIndex);
  });
  return c;
}

export function getHole(course: Course, n: number): Hole {
  const h = course.holes[Math.min(Math.max(n, 1), course.holes.length) - 1];
  if (!h) throw new Error(`Hull ${n} finnes ikke`);
  return h;
}

export function firstTeeFence(course: Course): Geofence {
  return { center: course.holes[0]!.tee, radiusMeters: course.firstTeeRadiusMeters };
}

export function parTotal(holes: Hole[]): number {
  return holes.reduce((s, h) => s + h.par, 0);
}
