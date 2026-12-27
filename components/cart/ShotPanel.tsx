"use client";

/**
 * «Simuler slag» på skjermen i bilen: velg spiller og kølle, dra i kartet for å sikte, og se slaget i 3D med lengdene spilleren
 * har lagt inn, i vinden som er nå. Alt regnes ut på nettbrettet, og ingenting sendes. Av i turneringsmodus.
 */
import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import type { World } from "@/components/game3d/useWorld";
import { conditionsNow, NO_WIND, windFor } from "@/lib/domain/course3d/conditions";
import { aroundPin, bearing, distance, move, wrapAngle, type CourseHole, type Point } from "@/lib/domain/course3d/course";
import { canHitFrom } from "@/lib/domain/course3d/place";
import { suggest } from "@/lib/domain/course3d/plan";
import { gameBag, playShot, spreadFor, type ClubId, type ShotResult } from "@/lib/domain/course3d/shot";
import { toBag } from "@/lib/domain/lengths";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowUp, IconX } from "./icons";
import { LengthsDialog } from "./LengthsDialog";
import { SafetyLine } from "./SafetyCard";
import type { Insets } from "./Course3D";

export function ShotPanel({ world, hole, start, pin, insets, aimRef, onLeft, onClose }: {
  world: World;
  hole: CourseHole;
  /** Der bilen står. */
  start: Point | null;
  pin: Point;
  insets: Insets;
  aimRef: RefObject<((dx: number) => void) | null>;
  onLeft: (m: number | null) => void;
  onClose: () => void;
}) {
  const t = useT();
  const s = t.shot;
  const { course, scene } = world;
  const players = useRuntime((r) => r.session?.players);
  const lengths = useRuntime((r) => r.lengths);
  const weather = useRuntime((r) => r.weather);
  const safety = useRuntime((r) => r.safety);
  const conditions = useMemo(() => (weather ? conditionsNow(weather) : NO_WIND), [weather]);
  const [who, setWho] = useState(players?.[0]?.id ?? "");
  const own = lengths[who];
  const clubs = useMemo(() => gameBag(toBag(own ?? {})), [own]);
  const [editing, setEditing] = useState(false);

  // Står ikke bilen på hullet, slår man fra tee.
  const tee = useRuntime((r) => r.tee ?? r.course.model3d?.tee ?? 0);
  const [home] = useState<Point>(() => (start && canHitFrom(course, hole, pin, start) ? start : (hole.tee[tee] ?? hole.line[0]!)));
  const fromTee = home !== start;
  const [ball, setBall] = useState(home);
  const best = useCallback((p: Point) => suggest(course, hole, p, pin, clubs, conditions), [course, hole, pin, clubs, conditions]);
  const [aim, setAim] = useState<{ club: ClubId; dir: number; power: number }>(() => best(home));
  const [phase, setPhase] = useState<"aim" | "flying" | "done">("aim");
  const [result, setResult] = useState<ShotResult | null>(null);
  const [above, setAbove] = useState(false);
  const club = clubs.find((c) => c.id === aim.club) ?? clubs[0]!;

  // Bytter man spiller eller lengder, foreslås kølla på nytt.
  const [forBag, setForBag] = useState(clubs);
  if (forBag !== clubs) {
    setForBag(clubs);
    setAim(best(ball));
    setPhase("aim");
    setResult(null);
  }

  const expected = useMemo(() => {
    const base = { from: ball, dir: aim.dir, club, power: aim.power, conditions };
    const shot = playShot(course, { ...base, cup: pin });
    const spread = spreadFor(club.id, course.surfaceAt(ball[0], ball[1]));
    const zone = Array.from({ length: 14 }, (_, i): Point => {
      const a = (i / 14) * Math.PI * 2;
      return playShot(course, { ...base, trees: false, offset: { angle: Math.sin(a) * spread.angle * 1.3, length: Math.cos(a) * spread.length * 1.3 } }).rest;
    });
    return { shot, zone: shot.tree ? null : zone };
  }, [course, ball, pin, aim, club, conditions]);

  useEffect(() => scene.setCover(insets), [scene, insets]);
  useEffect(() => {
    scene.setView({ kind: "player", from: home, dir: bearing(home, pin), putt: false }, true);
    return () => {
      scene.skip();
      scene.setAim(null);
      scene.setBall(null);
      scene.setGolfer(null);
      scene.clearTrail();
    };
  }, [scene, home, pin]);
  useEffect(() => {
    if (phase !== "aim") return;
    scene.setBall(ball);
    scene.setAim({ path: expected.shot.path, zone: expected.zone });
    scene.setGolfer({ at: ball, dir: aim.dir, putt: false, wood: /^(D|3W|5W)$/.test(aim.club) });
    const { landing, rest } = expected.shot;
    if (above) scene.setView({ kind: "above", from: ball, to: distance(ball, rest) > distance(ball, pin) ? rest : pin, show: [landing, rest, ...aroundPin(pin)] });
    else scene.setView({ kind: "player", from: ball, dir: aim.dir, putt: false, high: true, show: [landing, rest, pin] });
  }, [scene, phase, ball, aim, expected, above, pin, insets]);
  useEffect(() => {
    aimRef.current = (dx) => phase === "aim" && setAim((a) => ({ ...a, dir: a.dir + dx * (above ? 0.0022 : 0.0011) }));
    return () => void (aimRef.current = null);
  }, [aimRef, phase, above]);
  const left = distance(phase === "done" && result ? result.rest : ball, pin);
  useEffect(() => onLeft(phase === "flying" ? null : left), [onLeft, phase, left]);

  const stand = (p: Point) => {
    setBall(p);
    setAim(best(p));
    setPhase("aim");
    setResult(null);
    scene.clearTrail();
    scene.setView({ kind: "player", from: p, dir: bearing(p, pin), putt: false }, true);
  };
  function hit() {
    const r = expected.shot;
    const on = course.surfaceAt(r.landing[0], r.landing[1]);
    setPhase("flying");
    setAbove(false);
    scene.setView({ kind: "player", from: ball, dir: aim.dir, putt: false });
    scene.hit({ path: r.path, step: r.step, landAt: r.landAt, dir: aim.dir, putt: false, power: aim.power, splash: r.end === "out" || on === "road" ? null : on === "water" ? "water" : on === "bunker" ? "sand" : "grass" }, () => {
      setResult(r);
      setPhase("done");
      scene.clearTrail();
      scene.setGolfer(null);
      scene.setAim({ path: r.path, zone: Array.from({ length: 24 }, (_, i) => move(r.rest, (i / 24) * Math.PI * 2, Math.max(2, r.carry / 45))) });
      scene.setView({ kind: "above", from: ball, to: r.rest, show: [r.landing, r.rest, ...(distance(r.rest, pin) < 60 ? aroundPin(pin) : [])] });
    });
  }

  const shown = result ?? expected.shot;
  const holed = shown.end === "holed";
  const lost = shown.end === "water" || shown.end === "out";
  const total = distance(ball, shown.rest);
  const wind = windFor(conditions, aim.dir);
  const side = Math.round(Math.sin(wrapAngle(bearing(ball, shown.rest) - aim.dir)) * total);
  const warning = shown.tree ? s.tree : shown.end === "water" ? s.water : shown.end === "out" ? s.out : null;
  const detail = [warning ?? (result ? (holed ? s.holed : fmt(s.landed, { lie: s.lies[shown.surface] })) : s.expected), Math.abs(side) >= 2 && !holed ? fmt(side < 0 ? s.sideLeft : s.sideRight, { n: Math.abs(side) }) : ""].filter(Boolean).join(" · ");
  const facts: [string, number | null][] = [
    [s.carry, shown.end === "out" ? null : shown.carry],
    [s.total, lost ? null : total],
    [s.left, lost ? null : holed ? 0 : distance(shown.rest, pin)],
  ];

  return (
    <div className="flex min-h-0 flex-col gap-2.5 px-5 pb-3 pt-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="display text-[25px] font-bold leading-tight text-forest">{s.title}</h2>
          <p className="text-base font-medium text-ink-2">{ball !== home ? s.fromBall : fromTee ? s.fromTee : s.fromHere}</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-mist px-3.5 py-2 text-lg font-semibold text-ink" role="img" aria-label={weather ? fmt(s.wind, { n: conditions.wind }) : s.noWind}>
          {/* Pilen viser vinden sett fra slaget: opp er medvind. */}
          {weather && <IconArrowUp size={20} style={{ transform: `rotate(${Math.atan2(wind.right, wind.tail)}rad)` }} />}
          {weather ? fmt(s.wind, { n: conditions.wind }) : s.noWind}
        </span>
        <button type="button" aria-label={s.close} onClick={onClose} className="grid size-12 shrink-0 place-items-center rounded-full bg-mist text-ink active:bg-mist-2">
          <IconX size={24} />
        </button>
      </div>

      {/* Simuleringen skal aldri skjule om det er fritt å slå på ordentlig. */}
      <SafetyLine safety={safety} />

      {(players?.length ?? 0) > 1 && (
        <div className="flex gap-1.5" role="group" aria-label={s.player}>
          {players!.map((pl) => (
            <button key={pl.id} type="button" aria-pressed={pl.id === who} disabled={phase === "flying"} onClick={() => setWho(pl.id)} className={`h-12 min-w-0 flex-1 truncate rounded-2xl px-2 text-lg font-semibold ${pl.id === who ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}>
              {pl.firstName}
            </button>
          ))}
        </div>
      )}

      <dl className="grid grid-cols-3 rounded-[22px] bg-mist px-3 py-2 text-center" aria-live="polite">
        {facts.map(([name, m]) => (
          <div key={name} className="flex flex-col-reverse">
            <dt className="text-base font-medium text-ink-2">{name}</dt>
            <dd className="display text-[32px] font-bold leading-none text-ink">{m === null ? "–" : fmt(t.hole.meters, { m: Math.round(m) })}</dd>
          </div>
        ))}
      </dl>
      <p className={`text-center text-[17px] font-semibold leading-snug ${warning ? "text-wait" : "text-ink-2"}`}>{detail}</p>

      {phase === "done" ? (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => stand(ball)} className="h-16 rounded-[20px] bg-brand text-2xl font-bold text-white active:bg-forest-2">{s.again}</button>
          {result && !lost && canHitFrom(course, hole, pin, result.rest) && (
            <button type="button" onClick={() => stand(result.rest)} className="h-14 rounded-[20px] bg-mist text-xl font-semibold text-ink active:bg-mist-2">{s.next}</button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={s.clubs}>
            {clubs.map((c) => {
              const on = c.id === aim.club;
              return (
                <button key={c.id} type="button" aria-pressed={on} disabled={phase === "flying"} onClick={() => setAim((a) => ({ ...a, club: c.id, power: 1 }))} className={`flex h-[50px] flex-col items-center justify-center rounded-2xl ${on ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}>
                  <b className="text-[17px] font-semibold leading-tight">{s.clubNames[c.id]}</b>
                  <span className={`text-[15px] leading-tight ${on ? "text-white/80" : "text-ink-2"}`}>{fmt(t.hole.meters, { m: Math.round(c.carry) })}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-pressed={above} disabled={phase === "flying"} onClick={() => setAbove((v) => !v)} className={`h-14 rounded-[20px] px-4 text-lg font-semibold ${above ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}>{s.above}</button>
            <div className="flex h-14 items-center rounded-[20px] bg-mist">
              <button type="button" aria-label={s.softer} disabled={phase === "flying" || aim.power <= 0.31} onClick={() => setAim((a) => ({ ...a, power: Math.max(0.3, Math.round(a.power * 10 - 1) / 10) }))} className="grid h-14 w-12 place-items-center text-3xl font-semibold text-ink disabled:opacity-30">−</button>
              <span className="w-[74px] text-center text-[17px] font-semibold leading-tight text-ink">{aim.power >= 0.995 ? s.full : fmt(s.percent, { n: Math.round(aim.power * 100) })}</span>
              <button type="button" aria-label={s.harder} disabled={phase === "flying" || aim.power >= 0.995} onClick={() => setAim((a) => ({ ...a, power: Math.min(1, Math.round(a.power * 10 + 1) / 10) }))} className="grid h-14 w-12 place-items-center text-3xl font-semibold text-ink disabled:opacity-30">+</button>
            </div>
            <button type="button" onClick={phase === "flying" ? () => scene.skip() : hit} className="h-14 min-w-0 flex-1 rounded-[20px] bg-brand text-2xl font-bold text-white active:bg-forest-2">{phase === "flying" ? s.skip : s.hit}</button>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 text-center text-[17px] font-semibold text-brand">{own && Object.keys(own).length ? s.editLengths : s.addLengths}</button>
        </>
      )}
      {editing && <LengthsDialog playerId={who} onClose={() => setEditing(false)} />}
    </div>
  );
}
