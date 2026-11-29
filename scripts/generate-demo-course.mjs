// Genererer banefiler i config/courses/ med PLASSHOLDER-koordinater rundt ett midtpunkt.
// Par, indeks og lengder kan være ekte (Nordvegen: offisielt scorekort 2025),
// men tee/green-koordinatene er konstruert til vi har målt dem inn.
//   npm run course:generate
// Formatet er det samme som ekte baner bruker (se lib/domain/types.ts → Course).
import { writeFileSync } from "node:fs";

const TARGET_MIN = { 3: 10, 4: 13, 5: 16 };

const COURSES = [
  {
    id: "nordvegen",
    name: "Nordvegen Golfklubb",
    clubId: "nordvegen",
    /** >>> BYTT MIDTPUNKT (klubbhuset) her <<<  Hauskevåg, Torvastad. */
    center: { lat: 59.3722, lng: 5.2486 },
    // [par, indeks, lengde hvit tee (m)] – NGK-scorekort 2025
    holes: [
      [4, 13, 300], [3, 3, 192], [4, 5, 341], [3, 17, 122], [4, 9, 259], [4, 1, 330], [4, 11, 296], [4, 15, 271], [3, 7, 122],
      [4, 2, 341], [4, 12, 301], [5, 18, 426], [4, 4, 327], [5, 14, 438], [4, 8, 333], [4, 10, 305], [4, 16, 239], [3, 6, 187],
    ],
    // Hull med SafeGolf-kamera ved blindsone, og klubbens dronefilm.
    blind: [8],
    heroImage: "/courses/nordvegen/velkommen.jpg",
    media: {
      8: {
        flyoverVideo: "/courses/nordvegen/hull-8.mp4",
        poster: "/courses/nordvegen/hull-8-poster.jpg",
        cameraStill: "/courses/nordvegen/hull-8-kamera.jpg",
      },
    },
  },
  {
    id: "demo",
    name: "SafeGolf Demobane",
    clubId: "demo-club",
    center: { lat: 59.9617, lng: 10.6416 },
    holes: [
      [4, 7, 340], [5, 3, 470], [3, 15, 150], [4, 1, 380], [4, 11, 320], [3, 17, 140], [5, 5, 480], [4, 9, 271], [4, 13, 330],
      [4, 8, 350], [3, 16, 160], [5, 2, 490], [4, 10, 340], [4, 6, 370], [3, 18, 135], [4, 4, 390], [5, 12, 460], [4, 14, 310],
    ],
    blind: [4, 8, 12, 16],
    media: {},
  },
];

function build(spec) {
  const C = spec.center;
  const M_PER_DEG_LAT = 111_320;
  const mPerDegLng = M_PER_DEG_LAT * Math.cos((C.lat * Math.PI) / 180);
  const r = (n) => Math.round(n * 1e6) / 1e6;
  const toLatLng = ({ x, y }) => ({ lat: r(C.lat + y / M_PER_DEG_LAT), lng: r(C.lng + x / mPerDegLng) });
  const move = (p, headingDeg, m) => {
    const h = (headingDeg * Math.PI) / 180;
    return { x: p.x + Math.sin(h) * m, y: p.y + Math.cos(h) * m };
  };
  const holes = [];
  const loop = (start, heading, turn) => {
    let pos = { x: turn > 0 ? 60 : -60, y: 40 };
    for (let i = 0; i < 9; i++) {
      const n = start + i + 1;
      const [par, hcpIndex, length] = spec.holes[start + i];
      const tee = pos;
      const mid = move(tee, heading, length);
      const blind = spec.blind.includes(n);
      holes.push({
        number: n,
        par,
        hcpIndex,
        lengthMeters: length,
        targetMinutes: TARGET_MIN[par],
        tee: toLatLng(tee),
        green: { front: toLatLng(move(tee, heading, length - 14)), middle: toLatLng(mid), back: toLatLng(move(tee, heading, length + 14)) },
        blindSpot: blind,
        cameraId: blind ? `cam-${spec.id}-${n}` : null,
        ...(spec.media[n] ? { media: spec.media[n] } : {}),
      });
      heading += turn;
      pos = move(mid, heading, 45);
    }
  };
  loop(0, 20, 40);
  loop(9, -20, -40);
  return {
    id: spec.id,
    clubId: spec.clubId,
    name: spec.name,
    center: C,
    placeholderGeometry: true,
    heroImage: spec.heroImage ?? null,
    clubhouse: { center: C, radiusMeters: 45 },
    firstTeeRadiusMeters: 30,
    holes,
  };
}

for (const spec of COURSES) {
  const course = build(spec);
  writeFileSync(new URL(`../config/courses/${spec.id}.json`, import.meta.url), JSON.stringify(course, null, 2) + "\n");
  console.log(`Skrev ${spec.id}.json (${course.holes.length} hull rundt ${spec.center.lat}, ${spec.center.lng})`);
}
