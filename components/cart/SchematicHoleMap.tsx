"use client";

/**
 * Fallback uten Mapbox-token: en stilisert tegning av hullet, rotert slik at
 * tee er nederst og greenen øverst. Viser bilen, avstandsmarkører, blindsone
 * og folk på hullet.
 */
import { useMemo } from "react";
import { bearingDeg, distanceMeters } from "@/lib/domain/geo";
import { blindZonePolygon, distanceMarkers } from "@/lib/domain/holeGeometry";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityLabel } from "./entityStyle";

const W = 800;
const H = 1000;

export function SchematicHoleMap({ hole, cart, heading, entities, alignLeft = false }: { hole: Hole; cart: LatLng | null; heading: number | null; entities: CourseEntity[]; alignLeft?: boolean }) {
  const t = useT();
  const proj = useMemo(() => makeProjection(hole), [hole]);
  const markers = useMemo(() => distanceMarkers(hole), [hole]);
  const blind = useMemo(() => blindZonePolygon(hole).map(proj), [hole, proj]);
  const tee = proj(hole.tee);
  const gf = proj(hole.green.front);
  const gm = proj(hole.green.middle);
  const gb = proj(hole.green.back);
  const greenR = Math.max(28, Math.hypot(gb.x - gf.x, gb.y - gf.y) / 2 + 10);
  const cartP = cart && distanceMeters(cart, hole.green.middle) < hole.lengthMeters * 1.6 ? proj(cart) : null;
  const cartRot = heading != null ? heading - bearingDeg(hole.tee, hole.green.middle) : 0;
  const visible = entities.filter((e) => e.holeNumber === hole.number);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={alignLeft ? "xMinYMid meet" : "xMidYMid meet"} className="h-full w-full" role="img" aria-label={`Hull ${hole.number}`}>
      <defs>
        <radialGradient id="rough" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#123323" />
          <stop offset="100%" stopColor="#07120d" />
        </radialGradient>
        <linearGradient id="fairway" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#1d5a3a" />
          <stop offset="100%" stopColor="#2a7a4e" />
        </linearGradient>
        <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#ffc928" fillOpacity="0.08" />
          <line x1="0" y1="0" x2="0" y2="14" stroke="#ffc928" strokeOpacity="0.45" strokeWidth="4" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#rough)" />
      {/* fairway */}
      <line x1={tee.x} y1={tee.y} x2={gm.x} y2={gm.y} stroke="url(#fairway)" strokeWidth={110} strokeLinecap="round" />
      {/* blindsone */}
      {hole.blindSpot && (
        <g>
          <polygon points={blind.map((p) => `${p.x},${p.y}`).join(" ")} fill="url(#hatch)" stroke="#ffc928" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="10 8" />
          <text x={blind[0]!.x - 12} y={(blind[0]!.y + blind[1]!.y) / 2} textAnchor="end" className="fill-wait text-[26px] font-extrabold uppercase tracking-wider">{t.hole.blindSpot}</text>
        </g>
      )}
      {/* green */}
      <circle cx={gm.x} cy={gm.y} r={greenR} fill="#3fbf6f" stroke="#a6f4c5" strokeWidth="4" />
      <line x1={gm.x} y1={gm.y} x2={gm.x} y2={gm.y - 70} stroke="#f4f8f6" strokeWidth="5" />
      <path d={`M${gm.x} ${gm.y - 70} l34 12 -34 12z`} fill="#ff4d4d" />
      {/* tee */}
      <rect x={tee.x - 34} y={tee.y - 14} width="68" height="28" rx="8" fill="#2a7a4e" stroke="#a6f4c5" strokeWidth="3" />
      {/* avstandsmarkører */}
      {markers.map((m) => {
        const p = proj(m.position);
        return (
          <g key={m.meters}>
            <line x1={p.x - 70} y1={p.y} x2={p.x + 70} y2={p.y} stroke="#f4f8f6" strokeOpacity="0.35" strokeWidth="3" strokeDasharray="6 8" />
            <rect x={p.x - 150} y={p.y - 22} width="92" height="44" rx="12" fill="#040807" fillOpacity="0.85" />
            <text x={p.x - 104} y={p.y + 10} textAnchor="middle" className="fill-ink text-[28px] font-extrabold">{m.meters}</text>
          </g>
        );
      })}
      {/* folk på hullet */}
      {visible.map((e) => {
        const p = proj(e.position);
        const st = ENTITY_STYLE[e.kind];
        const label = entityLabel(e, t);
        const w = label.length * 16 + 28;
        const lx = p.x > W / 2 ? p.x - 26 - w : p.x + 26;
        return (
          <g key={e.id}>
            <circle cx={p.x} cy={p.y} r="18" fill={st.color} stroke="#040807" strokeWidth="5" />
            <rect x={lx} y={p.y - 22} width={w} height="44" rx="22" fill={st.color} />
            <text x={lx + 14} y={p.y + 9} className="fill-night-950 text-[26px] font-extrabold">{label}</text>
          </g>
        );
      })}
      {/* bilen */}
      {cartP && (
        <g transform={`translate(${cartP.x} ${cartP.y}) rotate(${cartRot})`}>
          <circle r="34" fill="#3ddc84" fillOpacity="0.25" />
          <circle r="20" fill="#3ddc84" stroke="#040807" strokeWidth="5" />
          <path d="M0 -32 L12 -16 L-12 -16 Z" fill="#f4f8f6" />
        </g>
      )}
    </svg>
  );
}

/** Projiserer lat/lng til SVG-koordinater med tee nederst og green øverst. */
function makeProjection(hole: Hole) {
  const rot = (bearingDeg(hole.tee, hole.green.middle) * Math.PI) / 180;
  const mPerLng = 111_320 * Math.cos((hole.tee.lat * Math.PI) / 180);
  const local = (p: LatLng) => {
    const x = (p.lng - hole.tee.lng) * mPerLng;
    const y = (p.lat - hole.tee.lat) * 111_320;
    return { x: x * Math.cos(rot) - y * Math.sin(rot), y: x * Math.sin(rot) + y * Math.cos(rot) };
  };
  const len = Math.max(hole.lengthMeters, 120);
  const scale = (H - 260) / len;
  return (p: LatLng) => {
    const l = local(p);
    return { x: W / 2 + l.x * scale, y: H - 130 - l.y * scale };
  };
}
