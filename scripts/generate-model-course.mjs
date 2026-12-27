// Lager banefila (config/courses/<bane>.json) av 3D-modellen: tee, green, spillelinje, par og lengder er de samme som i modellen.
//   node scripts/generate-model-course.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

const TARGET_MIN = { 3: 10, 4: 13, 5: 16 };
const SPEC = {
  id: "haugaland",
  name: "Haugaland Golfklubb Test",
  /** Midten av modellen på kartet, og meter per 0,00001 lengdegrad der (samme tall som lib/domain/course3d/place.ts). */
  origin: { lat: 59.55969976, lng: 5.37190056, kx: 0.56534 },
  /** Utslaget appen regner fra: 0 er det bakerste. */
  tee: 1,
  // Mat og drikke tilbys på hull 9, som ender ved klubbhuset.
  turnOrder: { promptHole: 9, pickupAfterHole: 9 },
  blind: [9],
};

const KY = 1.1132;
const buf = inflateSync(readFileSync(new URL(`../public/courses/${SPEC.id}/bane3d/bane.bin`, import.meta.url)));
const head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString("utf8"));
const r = (n) => Math.round(n * 1e7) / 1e7;
const place = ([x, z]) => ({ lat: r(SPEC.origin.lat - z / KY / 1e5), lng: r(SPEC.origin.lng + x / SPEC.origin.kx / 1e5) });

/** Der greenkanten krysser linja man kommer inn langs, foran og bak midten. */
function ends(green, middle, from) {
  const len = Math.hypot(middle[0] - from[0], middle[1] - from[1]);
  const u = [(middle[0] - from[0]) / len, (middle[1] - from[1]) / len];
  const along = (p) => (p[0] - middle[0]) * u[0] + (p[1] - middle[1]) * u[1];
  const side = (p) => (p[0] - middle[0]) * u[1] - (p[1] - middle[1]) * u[0];
  const hits = [];
  green.forEach((a, i) => {
    const b = green[(i + 1) % green.length];
    const [sa, sb] = [side(a), side(b)];
    if (sa > 0 !== sb > 0) hits.push(along(a) + ((along(b) - along(a)) * sa) / (sa - sb));
  });
  const at = (m) => [middle[0] + u[0] * m, middle[1] + u[1] * m];
  return { front: at(Math.min(...hits)), back: at(Math.max(...hits)) };
}

const holes = head.holes.map((h) => {
  const tee = h.tee[SPEC.tee];
  const middle = h.line.at(-1);
  // Linja starter på det bakerste utslaget. Herfra går den fra utslaget vi regner fra.
  const line = [tee, ...h.line.slice(1)];
  const { front, back } = ends(h.green, middle, line.at(-2));
  const blind = SPEC.blind.includes(h.n);
  return {
    number: h.n,
    par: h.par,
    hcpIndex: h.index,
    lengthMeters: h.length[SPEC.tee],
    teeLengths: h.length,
    targetMinutes: TARGET_MIN[h.par],
    tee: place(tee),
    line: line.map(place),
    green: { front: place(front), middle: place(middle), back: place(back), outline: h.green.map(place) },
    blindSpot: blind,
    cameraId: blind ? `cam-${SPEC.id}-${h.n}` : null,
  };
});
const course = {
  id: SPEC.id,
  clubId: "haugaland-test",
  name: SPEC.name,
  model3d: { id: SPEC.id, tees: head.tees, tee: SPEC.tee, credit: "Kart © OpenStreetMap-bidragsytere · Terreng © Kartverket · NIBIO · EOX" },
  center: place(head.clubhouse),
  heroImage: `/courses/${SPEC.id}/kort.webp`,
  turnOrder: SPEC.turnOrder,
  // EKSEMPEL: klubben har ikke lagt inn ekte steder ennå.
  emergency: { example: true, meetingPoint: { name: "Parkeringen ved klubbhuset", position: place(head.clubhouse) }, defibrillators: [{ name: "Klubbhuset", position: place(head.clubhouse) }] },
  clubhouse: { center: place(head.clubhouse), radiusMeters: 45 },
  firstTeeRadiusMeters: 30,
  holes,
};
writeFileSync(new URL(`../config/courses/${SPEC.id}.json`, import.meta.url), JSON.stringify(course, null, 1) + "\n");
console.log(`${SPEC.id}: ${holes.length} hull, par ${holes.reduce((s, h) => s + h.par, 0)}`);
