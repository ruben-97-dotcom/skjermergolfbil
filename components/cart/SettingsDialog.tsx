"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight } from "./icons";
import { Popup } from "./Popup";

/** Innstillinger for runden: turneringsmodus og lengdene spillerne slår. Nullstilles når turen er ferdig. */
export function SettingsDialog({ onLengths, onClose }: { onLengths: () => void; onClose: () => void }) {
  const t = useT();
  const s = t.settings;
  const rt = useCartRuntime();
  const tournament = useRuntime((r) => r.tournament);
  const model = useRuntime((r) => r.course.model3d);
  const tee = useRuntime((r) => r.tee) ?? model?.tee;
  const reach = useRuntime((r) => r.reach);
  return (
    <Popup onClose={onClose} width={720} label={s.title}>
      <div className="flex flex-col gap-4 p-8">
        <h2 className="display pr-20 text-[32px] font-bold leading-tight text-forest">{s.title}</h2>
        <button type="button" role="switch" aria-checked={tournament} onClick={() => rt.setTournament(!tournament)} className="flex items-center gap-5 rounded-[22px] bg-mist px-6 py-5 text-left active:bg-mist-2">
          <span className="min-w-0 flex-1">
            <b className="block text-[22px] font-semibold text-ink">{s.tournament}</b>
            <span className="mt-1 block text-lg font-medium leading-snug text-ink-2">{s.tournamentText}</span>
          </span>
          <span aria-hidden className={`flex h-10 w-[72px] shrink-0 items-center rounded-full p-1 transition-colors ${tournament ? "bg-brand" : "bg-ink-3"}`}>
            <span className={`size-8 rounded-full bg-white transition-transform ${tournament ? "translate-x-8" : ""}`} />
          </span>
        </button>
        {model && (
          <div className="rounded-[22px] bg-mist px-6 py-5">
            <b className="text-[22px] font-semibold text-ink">{s.tee}</b>
            <div className="mt-3 flex gap-2.5" role="group" aria-label={s.tee}>
              {model.tees.map((name, i) => (
                <button key={name} type="button" aria-pressed={i === tee} onClick={() => rt.setTee(i)} className={`h-14 flex-1 rounded-2xl text-xl font-semibold ${i === tee ? "bg-forest text-white" : "bg-white text-ink active:bg-mist-2"}`}>{name}</button>
              ))}
            </div>
          </div>
        )}
        <button type="button" onClick={onLengths} className="flex items-center gap-5 rounded-[22px] bg-mist px-6 py-5 text-left text-ink active:bg-mist-2">
          <span className="min-w-0 flex-1">
            <b className="block text-[22px] font-semibold">{t.shot.lengths}</b>
            <span className="mt-1 block text-lg font-medium leading-snug text-ink-2">{fmt(s.lengthsText, { m: reach })}</span>
          </span>
          <IconArrowRight size={28} />
        </button>
      </div>
    </Popup>
  );
}
