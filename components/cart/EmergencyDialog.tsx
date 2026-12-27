"use client";

/**
 * Nød: det første er alltid å ringe 113 fra en telefon. Skjermen viser hvor man er, møtepunktet og nærmeste hjertestarter, og kan slå alarm
 * til klubben når knappen holdes inne i to sekunder. Skjermen varsler ALDRI 113, spør ikke om hva som har skjedd eller hvem det gjelder, og
 * lagrer ingenting.
 */
import { useEffect, useRef, useState } from "react";
import { HOLD_MS, nearestDefibrillator, readable } from "@/lib/domain/emergency";
import { distanceMeters } from "@/lib/domain/geo";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { Popup } from "./Popup";

export function EmergencyDialog({ onClose }: { onClose: () => void }) {
  const t = useT().emergency;
  const rt = useCartRuntime();
  const { emergency } = rt.services;
  const course = useRuntime((s) => s.course);
  const hole = useRuntime((s) => s.round.currentHole);
  const at = useRuntime((s) => s.fix?.position ?? null);
  const alarm = useRuntime((s) => s.alarm);
  const meet = course.emergency?.meetingPoint;
  const aed = nearestDefibrillator(course, at);
  const away = (m: number | null) => (m === null ? "" : ` · ${fmt(t.meters, { m })}`);
  const box = "rounded-[20px] bg-mist px-5 py-4";
  const label = "text-base font-semibold text-ink-2";
  const value = "mt-0.5 text-[22px] font-semibold leading-tight text-ink";
  return (
    <Popup onClose={onClose} width={960} ring label={t.title}>
      <div className="flex flex-col gap-4 p-7">
        {emergency.demo && <p className="mr-20 rounded-2xl bg-caution-soft px-5 py-2.5 text-lg font-semibold text-caution">{t.demo}</p>}
        <div className="pr-20">
          <h2 className="display text-[46px] font-bold leading-none text-stop">{t.call}</h2>
          <p className="mt-2 text-xl font-medium leading-snug text-ink">{t.callText}</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className={box}>
            <p className={label}>{t.where}</p>
            <p className="display text-[34px] font-bold leading-tight text-ink">{fmt(t.hole, { n: hole })}</p>
            <p className="mt-1 text-[22px] font-semibold tabular text-ink">{at ? readable(at) : t.noPosition}</p>
            <p className="text-lg font-medium text-ink-2">{course.name}</p>
          </div>
          <div className="grid gap-3">
            {meet && <div className={box}><p className={label}>{t.meeting}</p><p className={value}>{meet.name}{away(at && Math.round(distanceMeters(at, meet.position)))}</p></div>}
            {aed && <div className={box}><p className={label}>{t.aed}</p><p className={value}>{aed.name}{away(aed.meters)}</p></div>}
          </div>
        </div>
        {course.emergency?.example && !emergency.demo && <p className="text-base font-medium text-ink-2">{t.example}</p>}
        {emergency.available &&
          (alarm.status === "sending" || alarm.status === "sent" || alarm.status === "seen" ? (
            <div className="flex items-center gap-4 rounded-[22px] bg-go-soft px-6 py-4" role="status">
              <p className="min-w-0 flex-1 text-[22px] font-semibold leading-snug text-ink">{alarm.status === "sending" ? t.sending : fmt(alarm.status === "seen" ? t.seen : t.sent, { time: formatTime(alarm.at) })}</p>
              <button type="button" onClick={() => void emergency.cancel()} className="h-16 rounded-2xl bg-white px-6 text-xl font-semibold text-ink active:bg-mist">{t.cancel}</button>
            </div>
          ) : (
            <div>
              <HoldButton label={t.hold} onDone={() => void rt.sendAlarm()} />
              <p className="mt-2 text-center text-lg font-medium text-ink-2" role="status">{alarm.status === "failed" ? <b className="text-stop">{t.failed}</b> : alarm.status === "cancelled" ? t.cancelled : t.holdText}</p>
            </div>
          ))}
      </div>
    </Popup>
  );
}

/** Må holdes inne, så alarmen ikke går ved et uhell. Med tastatur holdes mellomrom eller Enter. */
function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const [holding, setHolding] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!holding) return;
    const timer = setTimeout(() => {
      setHolding(false);
      done.current();
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [holding]);
  const stop = () => setHolding(false);
  return (
    <button
      type="button"
      onPointerDown={() => setHolding(true)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && setHolding(true)}
      onKeyUp={stop}
      className="relative h-[88px] w-full touch-none overflow-hidden rounded-[22px] bg-stop text-[26px] font-bold text-white"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 bg-ink/35" style={{ width: holding ? "100%" : 0, transition: holding ? `width ${HOLD_MS}ms linear` : "none" }} />
      <span className="relative">{label}</span>
    </button>
  );
}
