"use client";

/**
 * Hele banen i 3D: den samme modellen som i Clubkey-appen (public/courses/<bane>/bane3d, components/game3d). Lastes én gang og
 * brukes på alle hull. Styres med fingrene: dra = snu, to fingre = zoom og flytt, trykk = mål. Folk, bilen, flagget og målingen
 * er merker som ligger oppå bildet og følger terrenget.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { DIST, PITCH, type Orbit } from "@/components/game3d/scene";
import { useWorld, type World } from "@/components/game3d/useWorld";
import { conditionsNow, NO_WIND } from "@/lib/domain/course3d/conditions";
import { bearing, distance, lineLength, move, pointOn, type Point } from "@/lib/domain/course3d/course";
import { greenGrid } from "@/lib/domain/course3d/green";
import { toCourse, toMap } from "@/lib/domain/course3d/place";
import { distanceMeters } from "@/lib/domain/geo";
import type { SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { ENTITY_STYLE } from "./entityStyle";
import type { MapMeasurement, MapViewRequest } from "./mapTypes";

const OVERVIEW_PITCH = 0.72;
const GREEN_PITCH = 0.82;
/** Bilen må flytte seg så langt før oversikten rammes inn på nytt. */
const REFRAME_M = 10;
const TAP_PX = 9;

/** Merkene oppå bildet: `at` er stedet, `up` er meter over bakken. */
interface Mark {
  id: string;
  at: Point;
  up: number;
  node: React.ReactNode;
}

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export function Course3D({ id, credit, hole, cart, heading, entities, safety, insets, scale, pin, viewRequest, clearMeasure, slope, shot, onUserMoved, onMeasure, onFlyoverEnd, onWorld }: {
  id: string;
  credit: string;
  hole: Hole;
  cart: LatLng | null;
  heading: number | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  /** Det linjene og panelet dekker, i skjermpiksler. */
  insets: Insets;
  /** Fra designpiksler til skjermpiksler, så merkene er like store som resten. */
  scale: number;
  pin: LatLng | null;
  viewRequest: MapViewRequest;
  clearMeasure: number;
  /** Vis helningen på greenen i green-visningen. */
  slope: boolean;
  /** Slagsimulatoren styrer bildet: dra = sikt, og `left` er meter fra ballen til flagget (null = ballen er i lufta). */
  shot: { aim: RefObject<((dx: number) => void) | null>; left: number | null } | null;
  onUserMoved: () => void;
  onMeasure: (m: MapMeasurement | null) => void;
  onFlyoverEnd: (aborted: boolean) => void;
  onWorld: (w: World | null) => void;
}) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const weather = useRuntime((s) => s.weather);
  const conditions = useMemo(() => (weather ? conditionsNow(weather) : NO_WIND), [weather]);
  const { world, failed, attempt, retry } = useWorld(id, canvas, conditions);
  useEffect(() => onWorld(world), [world, onWorld]);

  const pinAt = pin ?? hole.green.middle;
  const p = useMemo(() => toCourse(id, pinAt)!, [id, pinAt]);
  const line = useMemo(() => (hole.line ?? [hole.tee, hole.green.middle]).map((q) => toCourse(id, q)!), [id, hole]);
  const green = useMemo(() => (hole.green.outline ?? [hole.green.front, hole.green.back]).map((q) => toCourse(id, q)!), [id, hole]);
  const me = useMemo(() => (cart ? toCourse(id, cart) : null), [id, cart]);
  // Står bilen et helt annet sted, vises hullet fra tee.
  const onHole = !!me && distance(me, p) < lineLength(line) + 80;
  const step = onHole ? `${Math.round(me![0] / REFRAME_M)},${Math.round(me![1] / REFRAME_M)}` : "tee";
  const busy = shot !== null;

  /* ---------------------------------------------------------- kameraet */

  const orbit = useRef<Orbit | null>(null);
  const [size, setSize] = useState("");
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize(`${el.clientWidth}x${el.clientHeight}`));
    watch.observe(el);
    return () => watch.disconnect();
  }, [attempt]);

  const look = useCallback(
    (o: Orbit, quick = false, snap = false) => {
      orbit.current = o;
      world?.scene.setView({ kind: "orbit", ...o, quick }, snap);
    },
    [world],
  );
  const overview = useCallback(
    (snap = false) => {
      if (!world) return;
      const from = onHole ? me! : line[0]!;
      const total = lineLength(line);
      // Svinger hullet, må svingen være med. Punkter bak bilen er ikke interessante.
      const ahead = line.slice(1, -1).filter((q) => distance(q, p) < distance(from, p));
      look(world.scene.fitOrbit([from, ...ahead, p, ...green, ...(total < 150 ? [] : [move(p, bearing(from, p), 12)])], bearing(from, p), OVERVIEW_PITCH), false, snap);
    },
    // `step` erstatter posisjonen: bildet skal ikke justeres for hver meter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, step, line, p, green, look],
  );

  const { view, seq } = viewRequest;
  const framed = useRef("");
  const moved = useRef(false);
  useEffect(() => {
    if (!world || busy) {
      framed.current = "";
      return;
    }
    const { scene } = world;
    scene.setCover(insets);
    const fresh = framed.current !== `${hole.number}:${view}:${seq}`;
    if (fresh) moved.current = false;
    else if (moved.current) return; // brukeren har flyttet bildet selv
    const first = framed.current === "";
    framed.current = `${hole.number}:${view}:${seq}`;
    if (view === "overview") overview(first);
    else if (view === "green") look(scene.fitOrbit([...green, p], bearing(line.at(-2)!, p), GREEN_PITCH));
  }, [world, busy, insets, size, view, seq, hole.number, overview, green, line, p, look]);

  // Flyover: fra utslaget og inn over greenen, langs spillelinja.
  const flight = useRef<{ m: number; yaw: number } | null>(null);
  const ended = useRef(onFlyoverEnd);
  ended.current = onFlyoverEnd;
  useEffect(() => {
    if (view === "flyover" && !busy) flight.current = { m: 0, yaw: bearing(line[0]!, pointOn(line, 60)) };
    return () => void (flight.current = null);
  }, [view, seq, busy, line]);

  /* ---------------------------------------------------------- det som tegnes i terrenget */

  const [target, setTarget] = useState<Point | null>(null);
  useEffect(() => setTarget(null), [clearMeasure, hole.number, busy]);
  useEffect(() => {
    world?.scene.setHole({ tees: [line[0]!], tee: 0, pin: p });
  }, [world, line, p]);
  useEffect(() => {
    if (!world) return;
    const dir = heading == null ? bearing(me ?? line[0]!, p) : (heading * Math.PI) / 180;
    world.scene.setCart(me && !busy ? { x: me[0], z: me[1], dir, speed: 0, steer: 0 } : null);
  }, [world, busy, me, heading, line, p]);
  useEffect(() => {
    if (!world || busy) return;
    const { course, scene } = world;
    const show = view === "green" && slope;
    const target3d = course.head.holes.find((h) => h.n === hole.number);
    scene.setGrid(show && target3d ? greenGrid(course, target3d, line.at(-2)!, p) : null);
    return () => scene.setGrid(null);
  }, [world, busy, view, slope, hole.number, line, p]);
  const from = me ?? line[0]!;
  useEffect(() => {
    if (!world || busy) return;
    const { course, scene } = world;
    const path = (a: Point, b: Point) => Array.from({ length: 41 }, (_, i) => {
      const q: Point = [a[0] + ((b[0] - a[0]) * i) / 40, a[1] + ((b[1] - a[1]) * i) / 40];
      return { x: q[0], y: course.heightAt(q[0], q[1]), z: q[1] };
    });
    scene.setBall(null);
    scene.setGolfer(null);
    scene.setAim(null);
    scene.clearTrail();
    scene.setPlan(target ? [path(from, target), path(target, p)] : null);
    return () => scene.setPlan(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, busy, target, from[0], from[1], p]);
  const measured = useRef(onMeasure);
  measured.current = onMeasure;
  useEffect(() => {
    if (!world) return;
    if (!target) return measured.current(null);
    const { course } = world;
    const map = toMap(id, target);
    measured.current({
      fromHere: distanceMeters(toMap(id, from), map),
      toPin: distanceMeters(map, pinAt),
      heightDiff: course.heightAt(target[0], target[1]) - course.heightAt(from[0], from[1]),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, target, from[0], from[1], pinAt, id]);

  /* ---------------------------------------------------------- merkene */

  const pinMeters = shot ? shot.left : Math.round(distanceMeters(toMap(id, from), pinAt));
  const marks: Mark[] = [];
  if (pinMeters !== null) marks.push({ id: "pin", at: p, up: Math.max(2.6, (shot ? pinMeters : 0) / 30), node: <span className="display rounded-full bg-white px-3 py-1 text-[20px] font-bold text-forest shadow-[var(--shadow-float)]">{fmt(t.hole.meters, { m: Math.round(pinMeters) })}</span> });
  if (!shot) {
    if (me) marks.push({ id: "me", at: me, up: 0, node: <span className="mb-[-11px] block size-[22px] rounded-full border-[4px] border-white bg-brand shadow-[0_2px_8px_rgba(0,0,0,0.4)] animate-beacon" /> });
    for (const { entity: e, distanceMeters: m } of [...safety.onHole].reverse()) {
      const color = ENTITY_STYLE[e.kind];
      const people = e.members?.length ? e.members : [e.position];
      people.forEach((q, i) => marks.push({ id: `${e.id}${i}`, at: toCourse(id, q)!, up: 0, node: <span className="mb-[-9px] block size-[18px] rounded-full border-[3px] border-white shadow-[0_2px_8px_rgba(0,0,0,0.4)]" style={{ background: color.color }} /> }));
      const n = e.playerCount ?? 1;
      const who = e.kind === "group" ? (n === 1 ? t.dock.player1 : fmt(t.dock.playersN, { n })) : e.kind === "walker" ? t.safety.walker : t.safety.greenkeeper;
      marks.push({
        id: `${e.id}-navn`,
        at: toCourse(id, e.position)!,
        up: 0,
        node: <span className="mb-4 block whitespace-nowrap rounded-full px-3 py-1 text-[17px] font-bold shadow-[var(--shadow-float)]" style={{ background: color.color, color: color.label }}>{Number.isFinite(m) ? `${who} · ${fmt(t.hole.meters, { m })}` : who}</span>,
      });
    }
    if (target) marks.push({ id: "maal", at: target, up: 0, node: <span className="mb-[-15px] block size-[30px] rounded-full border-[5px] border-white bg-forest/50 shadow-[0_2px_10px_rgba(0,0,0,0.5)]" /> });
  }
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const live = useRef({ marks, scale });
  live.current = { marks, scale };
  useEffect(() => {
    if (!world) return;
    const { scene } = world;
    scene.onFrame = (dt) => {
      const f = flight.current;
      if (f) {
        const total = lineLength(line);
        f.m += dt * Math.max(total / 11, 16);
        const at = pointOn(line, Math.min(f.m, total));
        const to = pointOn(line, Math.min(f.m + 70, total));
        if (distance(at, to) > 15) f.yaw += Math.atan2(Math.sin(bearing(at, to) - f.yaw), Math.cos(bearing(at, to) - f.yaw)) * (1 - Math.exp(-dt * 1.6));
        const k = Math.min(f.m / total, 1);
        orbit.current = { at, dist: 95 - 35 * k, yaw: f.yaw, pitch: 0.4 + 0.12 * k };
        scene.setView({ kind: "orbit", ...orbit.current });
        if (f.m > total + 25) {
          flight.current = null;
          ended.current(false);
        }
      }
      for (const m of live.current.marks) {
        const el = nodes.current.get(m.id);
        if (!el) continue;
        const q = scene.toScreen(m.at, m.up);
        el.style.visibility = q ? "visible" : "hidden";
        if (q) el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) scale(${live.current.scale}) translate(-50%, -100%)`;
      }
    };
    return () => void (scene.onFrame = null);
  }, [world, line]);

  /* ---------------------------------------------------------- fingrene */

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const press = useRef<{ x: number; y: number; at: number; far: boolean } | null>(null);
  const place = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const el = canvas.current!;
    // Demorammen er skalert, så skjermens piksler er ikke nødvendigvis lerretets.
    return { x: ((e.clientX - r.left) * el.clientWidth) / r.width, y: ((e.clientY - r.top) * el.clientHeight) / r.height };
  };
  const steer = (o: Orbit) => {
    if (flight.current) {
      flight.current = null;
      ended.current(true);
    }
    moved.current = true;
    onUserMoved();
    look({ ...o, pitch: Math.min(Math.max(o.pitch, PITCH[0]), PITCH[1]), dist: Math.min(Math.max(o.dist, DIST[0]), DIST[1]) }, true);
  };
  const onMove = (e: React.PointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (!before || !world) return;
    const now = place(e);
    if (press.current && Math.hypot(now.x - press.current.x, now.y - press.current.y) > TAP_PX) press.current.far = true;
    if (!press.current?.far) return;
    const [dx, dy] = [now.x - before.x, now.y - before.y];
    fingers.current.set(e.pointerId, now);
    if (shot) return shot.aim.current?.(dx);
    const o = orbit.current;
    if (!o) return;
    if (fingers.current.size < 2) return steer({ ...o, yaw: o.yaw + dx * 0.005, pitch: o.pitch + dy * 0.004 });
    const other = [...fingers.current].find(([k]) => k !== e.pointerId)![1];
    const [was, is] = [Math.hypot(before.x - other.x, before.y - other.y), Math.hypot(now.x - other.x, now.y - other.y)];
    steer({ ...world.scene.dragOrbit(o, dx / 2, dy / 2), dist: o.dist * (was / Math.max(is, 1)) });
  };
  const onUp = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    const d = press.current;
    if (fingers.current.size > 0) return;
    press.current = null;
    if (!d || d.far || !world || e.type !== "pointerup" || e.timeStamp - d.at > 600) return;
    if (shot) return world.scene.skip();
    const at = world.scene.pick(d.x, d.y);
    if (at) setTarget(at);
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-forest">
      <canvas key={attempt} ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${world ? "opacity-100" : "opacity-0"}`} />
      <div
        className="absolute inset-0 touch-none"
        role="img"
        aria-label={fmt(t.model3d.label, { n: hole.number })}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const at = place(e);
          fingers.current.set(e.pointerId, at);
          press.current = fingers.current.size === 1 ? { ...at, at: e.timeStamp, far: false } : { ...at, at: e.timeStamp, far: true };
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => orbit.current && !shot && steer({ ...orbit.current, dist: orbit.current.dist * Math.exp(e.deltaY * 0.0012) })}
      />
      {world && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {marks.map((m) => (
            <div key={m.id} ref={(el) => void (el ? nodes.current.set(m.id, el) : nodes.current.delete(m.id))} className="absolute left-0 top-0 origin-top-left" style={{ visibility: "hidden" }}>
              {m.node}
            </div>
          ))}
        </div>
      )}
      {!world && (
        <div className="absolute inset-y-0 left-0 grid place-items-center text-center text-white" style={{ right: insets.right }} aria-live="polite">
          <div className="pointer-events-auto flex flex-col items-center gap-4">
            <p className="text-xl font-semibold">{failed ? t.model3d.failed : t.model3d.loading}</p>
            {failed && <button type="button" onClick={retry} className="h-14 rounded-full bg-white px-7 text-xl font-semibold text-forest">{t.model3d.retry}</button>}
          </div>
        </div>
      )}
      {world && <p className="pointer-events-none absolute whitespace-nowrap text-[11px] leading-none text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]" style={{ bottom: insets.bottom + 6 * scale, right: insets.right + 8 * scale }}>{credit}</p>}
    </div>
  );
}
