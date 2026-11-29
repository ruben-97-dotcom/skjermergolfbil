// Genererer config/courses/demo.json: 18 plassholder-hull rundt ett midtpunkt.
// Bytt CENTER under til et punkt du kjenner (f.eks. din egen klubb) og kjør:
//   npm run course:generate
// Formatet er det samme som ekte baner bruker (se lib/domain/course.ts).
import { writeFileSync } from "node:fs";

/** >>> BYTT DETTE MIDTPUNKTET (klubbhuset) <<< */
const CENTER = { lat: 59.9617, lng: 10.6416 };

const M_PER_DEG_LAT = 111_320;
const mPerDegLng = M_PER_DEG_LAT * Math.cos((CENTER.lat * Math.PI) / 180);
const r = (n) => Math.round(n * 1e6) / 1e6;
const toLatLng = ({ x, y }) => ({ lat: r(CENTER.lat + y / M_PER_DEG_LAT), lng: r(CENTER.lng + x / mPerDegLng) });
const move = (p, headingDeg, m) => {
  const h = (headingDeg * Math.PI) / 180;
  return { x: p.x + Math.sin(h) * m, y: p.y + Math.cos(h) * m };
};

// par, hcp-indeks, lengde (m), blindhull (kamera)
const SPEC = [
  [4, 7, 340, false], [5, 3, 470, false], [3, 15, 150, false], [4, 1, 380, true], [4, 11, 320, false],
  [3, 17, 140, false], [5, 5, 480, false], [4, 9, 271, true], [4, 13, 330, false],
  [4, 8, 350, false], [3, 16, 160, false], [5, 2, 490, true], [4, 10, 340, false], [4, 6, 370, false],
  [3, 18, 135, false], [4, 4, 390, true], [5, 12, 460, false], [4, 14, 310, false],
];
const TARGET_MIN = { 3: 10, 4: 13, 5: 16 };

const holes = [];
function buildLoop(startIndex, startHeading, turn) {
  let pos = { x: turn > 0 ? 60 : -60, y: 40 };
  let heading = startHeading;
  for (let i = 0; i < 9; i++) {
    const [par, hcpIndex, length, blind] = SPEC[startIndex + i];
    const tee = pos;
    const mid = move(tee, heading, length);
    holes.push({
      number: startIndex + i + 1,
      par,
      hcpIndex,
      lengthMeters: length,
      targetMinutes: TARGET_MIN[par],
      tee: toLatLng(tee),
      green: { front: toLatLng(move(tee, heading, length - 14)), middle: toLatLng(mid), back: toLatLng(move(tee, heading, length + 14)) },
      blindSpot: blind,
      cameraId: blind ? `cam-hole-${startIndex + i + 1}` : null,
    });
    heading += turn;
    pos = move(mid, heading, 45); // neste tee litt forbi greenen
  }
}
buildLoop(0, 20, 40); // ut-ni i en sløyfe mot øst
buildLoop(9, -20, -40); // inn-ni i en sløyfe mot vest

const course = {
  id: "demo",
  clubId: "demo-club",
  name: "SafeGolf Demobane",
  center: CENTER,
  clubhouse: { center: CENTER, radiusMeters: 45 },
  firstTeeRadiusMeters: 30,
  holes,
};
writeFileSync(new URL("../config/courses/demo.json", import.meta.url), JSON.stringify(course, null, 2) + "\n");
console.log(`Skrev demo.json med ${holes.length} hull rundt ${CENTER.lat}, ${CENTER.lng}`);
