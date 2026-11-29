"use client";

/**
 * Hullkart uten Mapbox: en flyfoto-aktig illustrasjon av hullet, rotert slik at
 * tee er nederst og greenen øverst (som i designskissen). To lag:
 *  - AerialBase: statisk terreng (endres bare ved hullbytte)
 *  - overlegg: senterlinje, avstandsmerker, blindsone, folk og bilen
 * Med NEXT_PUBLIC_MAPBOX_TOKEN brukes ekte satellittkart i stedet (HoleMap.tsx).
 */
import { memo, useMemo } from "react";
import { bearingDeg, distanceMeters } from "@/lib/domain/geo";
import { blindZonePolygon, distanceMarkers } from "@/lib/domain/holeGeometry";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityLabel } from "./entityStyle";

const W = 800;
const H = 1000;
type Pt = { x: number; y: number };

export function SchematicHoleMap({ hole, cart, heading, entities }: { hole: Hole; cart: LatLng | null; heading: number | null; entities: CourseEntity[] }) {
  const t = useT();
  const proj = useMemo(() => makeProjection(hole), [hole]);
  const markers = useMemo(() => distanceMarkers(hole), [hole]);
  const blind = useMemo(() => blindZonePolygon(hole, 80).map(proj.toPx), [hole, proj]);
  const tee = proj.toPx(hole.tee);
  const gm = proj.toPx(hole.green.middle);
  const cartP = cart && distanceMeters(cart, hole.green.middle) < hole.lengthMeters * 1.6 ? proj.toPx(cart) : null;
  const cartRot = heading != null ? heading - bearingDeg(hole.tee, hole.green.middle) : 0;
  const visible = entities.filter((e) => e.holeNumber === hole.number);

  return (
    <div className="relative h-full w-full">
      <AerialBase hole={hole} />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={`Hull ${hole.number}`}>
        {/* senterlinje */}
        <line x1={tee.x} y1={tee.y - 20} x2={gm.x} y2={gm.y + 30} stroke="#ffffff" strokeOpacity="0.85" strokeWidth="3" strokeDasharray="10 10" />

        {/* blindsone */}
        {hole.blindSpot && (
          <g>
            <polygon points={blind.map((p) => `${p.x},${p.y}`).join(" ")} fill="#0a2419" fillOpacity="0.18" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="8 8" />
            <Pill x={Math.min(...blind.map((p) => p.x)) - 14} y={(blind[0]!.y + blind[1]!.y) / 2} anchor="end" bg="#0a2419" bgOpacity={0.78} color="#ffffff" text={t.hole.blindSpot.toUpperCase()} size={20} />
          </g>
        )}

        {/* avstandsmerker */}
        {markers.map((m) => {
          const p = proj.toPx(m.position);
          return (
            <g key={m.meters}>
              <circle cx={p.x} cy={p.y} r="6" fill="#ffffff" />
              <Pill x={p.x - 22} y={p.y} anchor="end" bg="#ffffff" color="#0d1f16" text={`${m.meters} m`} size={22} />
            </g>
          );
        })}

        {/* folk på hullet */}
        {visible.map((e) => {
          const p = proj.toPx(e.position);
          const st = ENTITY_STYLE[e.kind];
          const right = p.x < W * 0.62;
          return (
            <g key={e.id}>
              <circle cx={p.x} cy={p.y} r="13" fill={st.color} stroke="#ffffff" strokeWidth="4" />
              <Pill x={right ? p.x + 22 : p.x - 22} y={p.y} anchor={right ? "start" : "end"} bg={st.color} color={st.label} text={entityLabel(e, t)} size={22} dot />
            </g>
          );
        })}

        {/* bilen */}
        {cartP && (
          <g transform={`translate(${cartP.x} ${cartP.y}) rotate(${cartRot})`}>
            <circle r="30" fill="#ffffff" fillOpacity="0.28" />
            <circle r="17" fill="#0e3122" stroke="#ffffff" strokeWidth="5" />
            <path d="M0 -30 L10 -18 L-10 -18 Z" fill="#ffffff" />
          </g>
        )}
      </svg>
    </div>
  );
}

/** Avrundet etikett (tekstbredde anslått, holder for korte norske ord). */
function Pill({ x, y, text, bg, color, size, anchor, bgOpacity = 1, dot = false }: { x: number; y: number; text: string; bg: string; color: string; size: number; anchor: "start" | "end"; bgOpacity?: number; dot?: boolean }) {
  const w = text.length * size * 0.56 + size * (dot ? 1.9 : 1.2);
  const h = size * 1.75;
  const left = anchor === "start" ? x : x - w;
  return (
    <g>
      <rect x={left} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} fillOpacity={bgOpacity} style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))" }} />
      {dot && <circle cx={left + size * 0.8} cy={y} r={size * 0.22} fill={color} />}
      <text x={left + (dot ? size * 1.35 : size * 0.6)} y={y + size * 0.36} fill={color} style={{ fontSize: size, fontWeight: 750, letterSpacing: "-0.01em" }}>
        {text}
      </text>
    </g>
  );
}

/** Statisk «flyfoto» av hullet. Tilfeldige elementer er seedet med hullnummeret, så tegningen er stabil. */
const AerialBase = memo(function AerialBase({ hole }: { hole: Hole }) {
  const scene = useMemo(() => buildScene(hole), [hole]);
  const id = `h${hole.number}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <filter id={`${id}-mottle`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed={hole.number} />
          <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.28  0 0 0 0 0.10  0 0 0 0.9 -0.25" />
        </filter>
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={hole.number + 7} />
          <feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.12  0 0 0 0 0.04  0 0 0 0.5 -0.12" />
        </filter>
        <pattern id={`${id}-stripes`} width="64" height="64" patternUnits="userSpaceOnUse" patternTransform={`rotate(${scene.stripeAngle})`}>
          <rect width="32" height="64" fill="#ffffff" fillOpacity="0.07" />
        </pattern>
        <radialGradient id={`${id}-green`} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#9fda6c" />
          <stop offset="100%" stopColor="#77bd4c" />
        </radialGradient>
        <radialGradient id={`${id}-vignette`} cx="50%" cy="50%" r="75%">
          <stop offset="60%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
        <clipPath id={`${id}-fw`}>
          <path d={scene.fairway} />
        </clipPath>
      </defs>

      {/* rough */}
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="#4d8a35" />
      <rect x={-200} y={-200} width={W + 400} height={H + 400} filter={`url(#${id}-mottle)`} />
      <rect x={-200} y={-200} width={W + 400} height={H + 400} filter={`url(#${id}-grain)`} />

      {/* semi-rough-kant og fairway med klippestriper */}
      <path d={scene.fairway} fill="#5e9e3c" stroke="#5a9839" strokeWidth={scene.s * 7} strokeLinejoin="round" />
      <path d={scene.fairway} fill="#6eb247" />
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill={`url(#${id}-stripes)`} clipPath={`url(#${id}-fw)`} />

      {/* kjørevei */}
      <polyline points={scene.cartPath.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#d8cfb4" strokeWidth={Math.max(5, scene.s * 2.4)} strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />

      {/* trær: skygge, krone, lys side */}
      {scene.trees.map((tr, i) => (
        <circle key={`s${i}`} cx={tr.x + tr.r * 0.35} cy={tr.y + tr.r * 0.4} r={tr.r} fill="#000" fillOpacity="0.28" />
      ))}
      {scene.trees.map((tr, i) => (
        <g key={`t${i}`}>
          <circle cx={tr.x} cy={tr.y} r={tr.r} fill={tr.dark ? "#1c4426" : "#245631"} />
          <circle cx={tr.x - tr.r * 0.25} cy={tr.y - tr.r * 0.28} r={tr.r * 0.55} fill="#3a7a45" fillOpacity="0.55" />
        </g>
      ))}

      {/* bunkere */}
      {scene.bunkers.map((b, i) => (
        <g key={`b${i}`} transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}>
          <ellipse rx={b.rx + 3} ry={b.ry + 3} fill="#4f7d38" />
          <ellipse rx={b.rx} ry={b.ry} fill="#eadfb8" />
          <ellipse rx={b.rx * 0.8} ry={b.ry * 0.55} cy={b.ry * 0.25} fill="#f6eed2" />
        </g>
      ))}

      {/* tee */}
      <rect x={scene.tee.x - scene.s * 9} y={scene.tee.y - scene.s * 5} width={scene.s * 18} height={scene.s * 10} rx={scene.s * 2} fill="#86c75a" stroke="#a9dc81" strokeWidth="2" />

      {/* green med forgreen og flagg */}
      <ellipse cx={scene.green.x} cy={scene.green.y} rx={scene.greenR * 1.22} ry={scene.greenR * 1.08} fill="#68ad44" />
      <ellipse cx={scene.green.x} cy={scene.green.y} rx={scene.greenR} ry={scene.greenR * 0.86} fill={`url(#${id}-green)`} />
      <line x1={scene.green.x} y1={scene.green.y} x2={scene.green.x} y2={scene.green.y - 46} stroke="#ffffff" strokeWidth="4" />
      <path d={`M${scene.green.x} ${scene.green.y - 46} l26 9 -26 9z`} fill="#e23b3b" />
      <ellipse cx={scene.green.x} cy={scene.green.y} rx="5" ry="3" fill="#0d1f16" />

      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill={`url(#${id}-vignette)`} />
    </svg>
  );
});

// ---------- geometri ----------

/** Projiserer lat/lng til SVG-koordinater med tee nederst og green øverst. s = piksler per meter. */
function makeProjection(hole: Hole) {
  const rot = (bearingDeg(hole.tee, hole.green.middle) * Math.PI) / 180;
  const mPerLng = 111_320 * Math.cos((hole.tee.lat * Math.PI) / 180);
  const s = Math.min((H - 300) / Math.max(hole.lengthMeters, 100), 3.4);
  const span = hole.lengthMeters * s;
  const teeY = H / 2 + span / 2 + 10;
  const toLocal = (p: LatLng): Pt => {
    const x = (p.lng - hole.tee.lng) * mPerLng;
    const y = (p.lat - hole.tee.lat) * 111_320;
    return { x: x * Math.cos(rot) - y * Math.sin(rot), y: x * Math.sin(rot) + y * Math.cos(rot) };
  };
  const toPx = (p: LatLng): Pt => {
    const l = toLocal(p);
    return { x: W / 2 + l.x * s, y: teeY - l.y * s };
  };
  return { s, toPx, teeY };
}

function rng(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildScene(hole: Hole) {
  const { s, toPx } = makeProjection(hole);
  const rand = rng(hole.number * 31 + hole.lengthMeters);
  const tee = toPx(hole.tee);
  const green = toPx(hole.green.middle);
  const len = tee.y - green.y;
  const greenR = Math.max(16, Math.min(15 * s, 70));
  const bend = (rand() - 0.5) * 40 * s; // svak dogleg

  // Fairway: bredde varierer langs hullet; par 3 har kort forgreen i stedet.
  const pts = 24;
  const startT = hole.par === 3 ? 0.62 : 0.2;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= pts; i++) {
    const t = startT + ((1 - startT) * i) / pts;
    const cx = W / 2 + Math.sin(t * Math.PI) * bend;
    const cy = tee.y - len * t;
    const half = (16 + 6 * Math.sin(t * 5 + hole.number) + (t > 0.9 ? -4 : 0)) * s;
    left.push({ x: cx - half, y: cy });
    right.push({ x: cx + half, y: cy });
  }
  const outline = [...left, ...right.reverse()];
  const fairway = smoothClosed(outline);

  // Trær langs begge sider og bak greenen.
  const trees: { x: number; y: number; r: number; dark: boolean }[] = [];
  const count = 70;
  for (let i = 0; i < count; i++) {
    const t = -0.1 + rand() * 1.25;
    const side = rand() < 0.5 ? -1 : 1;
    const dist = (40 + rand() * 70) * s;
    const cx = W / 2 + Math.sin(Math.min(Math.max(t, 0), 1) * Math.PI) * bend;
    const x = cx + side * dist;
    const y = tee.y - len * t + (rand() - 0.5) * 20;
    if (Math.hypot(x - green.x, y - green.y) < greenR * 2.2) continue;
    if (Math.hypot(x - tee.x, y - tee.y) < 18 * s) continue;
    trees.push({ x, y, r: Math.max(10, (5 + rand() * 6) * s), dark: rand() < 0.5 });
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.1 + rand() * 0.8);
    const d = greenR * (2.6 + rand() * 1.6);
    trees.push({ x: green.x + Math.cos(a) * d, y: green.y + Math.sin(a) * d, r: Math.max(10, (5 + rand() * 5) * s), dark: rand() < 0.5 });
  }

  const bunkers = [
    { x: green.x - greenR * 1.45, y: green.y + greenR * 0.55, rx: greenR * 0.55, ry: greenR * 0.3, rot: -25 },
    ...(rand() < 0.7 ? [{ x: green.x + greenR * 1.4, y: green.y - greenR * 0.1, rx: greenR * 0.42, ry: greenR * 0.26, rot: 30 }] : []),
    ...(hole.par > 3 && rand() < 0.6 ? [{ x: W / 2 + (rand() < 0.5 ? -1 : 1) * 22 * s, y: tee.y - len * 0.62, rx: 10 * s, ry: 5 * s, rot: rand() * 40 - 20 }] : []),
  ];

  const cartPath: Pt[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    cartPath.push({ x: W / 2 + 34 * s + Math.sin(t * Math.PI) * bend + Math.sin(t * 9) * 6, y: tee.y + 10 - (len + 10) * t * 0.93 });
  }

  return { s, tee, green, greenR, fairway, trees, bunkers, cartPath, stripeAngle: 0 };
}

/** Glatt lukket kurve gjennom punktene (Catmull-Rom → Bézier). */
function smoothClosed(p: Pt[]): string {
  const n = p.length;
  let d = `M${p[0]!.x},${p[0]!.y}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n]!;
    const p1 = p[i]!;
    const p2 = p[(i + 1) % n]!;
    const p3 = p[(i + 2) % n]!;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`;
  }
  return `${d}Z`;
}
