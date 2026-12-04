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
    // På hull 8 tilbys bestilling fra kafé og proshop, klart når man runder klubbhuset etter hull 9.
    turnOrder: { promptHole: 8, pickupAfterHole: 9, image: "/courses/nordvegen/klubbhus.jpg" },
    // Hull 8 er målt opp (Kartverkets flyfoto, samme tall som SafeGolf-appen): hvit tee og flagg.
    // Resten av banen legges i en sløyfe rundt det, så simuleringen henger sammen.
    anchor: {
      hole: 8,
      tee: { lat: 59.4006689, lng: 5.2426647 },
      flag: { lat: 59.398865, lng: 5.2447186 },
    },
    model3d: {
      8: {
        url: "/courses/nordvegen/hull-8-3d/3d.html",
        tees: [
          { id: "Hvit", name: "hvit tee", lengthMeters: 271 },
          { id: "Gul", name: "gul tee", lengthMeters: 242 },
          { id: "Rød", name: "rød tee", lengthMeters: 192 },
        ],
      },
    },
    // Greenkanten på hull 8, hentet fra 3D-modellen (Kartverkets flyfoto): meter forbi flagget langs
    // spilleretningen, og meter til høyre for den. Brukes til pinneplasseringen.
    greens: {
      8: {
        outline: [
          [1.0, -9.5], [7.3, -8.3], [13.1, -5.7], [14.1, 1.1], [13.0, 8.2], [8.1, 11.1], [2.9, 11.9], [-2.7, 11.0], [-7.1, 8.6], [-10.4, 0.6], [-7.1, -6.7],
        ],
      },
    },
    heroImage: "/courses/nordvegen/velkommen.jpg",
    media: {
      8: {
        flyoverVideo: "/courses/nordvegen/hull-8.mp4",
        poster: "/courses/nordvegen/hull-8-poster.jpg",
        cameraStill: "/courses/nordvegen/hull-8-kamera-app.webp",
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

/** Sløyfe rundt et målt hull: hull k har kurs ankerkurs + (k − anker)·20°, kjedet fra ankerhullets tee. */
function buildAnchored(spec) {
  const A = spec.anchor;
  const C0 = A.tee;
  const M = 111_320;
  const mLng = M * Math.cos((C0.lat * Math.PI) / 180);
  const r = (n) => Math.round(n * 1e7) / 1e7;
  const toLatLng = ({ x, y }) => ({ lat: r(C0.lat + y / M), lng: r(C0.lng + x / mLng) });
  const fromLatLng = (p) => ({ x: (p.lng - C0.lng) * mLng, y: (p.lat - C0.lat) * M });
  const move = (p, h, m) => ({ x: p.x + Math.sin((h * Math.PI) / 180) * m, y: p.y + Math.cos((h * Math.PI) / 180) * m });
  const flag = fromLatLng(A.flag);
  const anchorHeading = (Math.atan2(flag.x, flag.y) * 180) / Math.PI;
  const anchorStraight = Math.hypot(flag.x, flag.y);
  const n = spec.holes.length;
  const heading = (k) => anchorHeading + (k - A.hole) * 20;
  const straight = (k) => (k === A.hole ? anchorStraight : spec.holes[k - 1][2]);
  const tees = {};
  tees[A.hole] = { x: 0, y: 0 };
  for (let k = A.hole + 1; k <= n; k++) {
    const prevGreen = move(tees[k - 1], heading(k - 1), straight(k - 1));
    tees[k] = move(prevGreen, heading(k), 45);
  }
  for (let k = A.hole - 1; k >= 1; k--) {
    const greenK = move(tees[k + 1], heading(k + 1) + 180, 45); // greenen til hull k ligger 45 m bak neste tee
    tees[k] = move(greenK, heading(k) + 180, straight(k));
  }
  const holes = [];
  for (let k = 1; k <= n; k++) {
    const [par, hcpIndex, length] = spec.holes[k - 1];
    const tee = tees[k];
    const mid = k === A.hole ? flag : move(tee, heading(k), straight(k));
    const h = heading(k);
    // Innmålt greenkant: forkant og bakkant er der kanten krysser spillelinja.
    const edge = spec.greens?.[k]?.outline;
    const onLine = edge ? edge.flatMap(([l0, s0], i) => {
      const [l1, s1] = edge[(i + 1) % edge.length];
      return s0 === s1 || s0 > 0 === s1 > 0 ? [] : [l0 + ((l1 - l0) * s0) / (s0 - s1)];
    }) : [];
    const [frontM, backM] = onLine.length >= 2 ? [Math.min(...onLine), Math.max(...onLine)] : [-12, 12];
    holes.push({
      number: k, par, hcpIndex, lengthMeters: length, targetMinutes: TARGET_MIN[par],
      tee: k === A.hole ? A.tee : toLatLng(tee),
      green: {
        front: toLatLng(move(mid, h, frontM)),
        middle: k === A.hole ? A.flag : toLatLng(mid),
        back: toLatLng(move(mid, h, backM)),
        ...(edge ? { outline: edge.map(([l, s]) => toLatLng(move(move(mid, h, l), h + 90, s))) } : {}),
      },
      blindSpot: spec.blind.includes(k),
      cameraId: spec.blind.includes(k) ? `cam-${spec.id}-${k}` : null,
      ...(spec.media[k] ? { media: spec.media[k] } : {}),
      ...(spec.model3d?.[k] ? { model3d: spec.model3d[k] } : {}),
    });
  }
  // Klubbhuset mellom siste green og første tee.
  const g18 = move(tees[n], heading(n), straight(n));
  const club = { x: (g18.x + tees[1].x) / 2, y: (g18.y + tees[1].y) / 2 };
  return {
    id: spec.id, clubId: spec.clubId, name: spec.name, center: toLatLng(club), placeholderGeometry: true,
    measuredHoles: [A.hole], heroImage: spec.heroImage ?? null,
    ...(spec.turnOrder ? { turnOrder: spec.turnOrder } : {}),
    clubhouse: { center: toLatLng(club), radiusMeters: 45 }, firstTeeRadiusMeters: 30, holes,
  };
}

for (const spec of COURSES) {
  const course = spec.anchor ? buildAnchored(spec) : build(spec);
  writeFileSync(new URL(`../config/courses/${spec.id}.json`, import.meta.url), JSON.stringify(course, null, 2) + "\n");
  console.log(`Skrev ${spec.id}.json (${course.holes.length} hull rundt ${spec.center.lat}, ${spec.center.lng})`);
}
