"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { gameBag, type ClubId } from "@/lib/domain/course3d/shot";
import { LENGTH_STEP, setLength, toBag } from "@/lib/domain/lengths";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { Popup } from "./Popup";
import { usePopupRoot } from "./RoundUi";

/** «Lengdene mine»: hvor langt spilleren slår med hver kølle. Køller uten eget tall følger etter de som er lagt inn. */
export function LengthsDialog({ playerId, onClose }: { playerId: string; onClose: () => void }) {
  const t = useT();
  const s = t.shot;
  const rt = useCartRuntime();
  const root = usePopupRoot();
  const players = useRuntime((r) => r.session?.players);
  const lengths = useRuntime((r) => r.lengths);
  const [who, setWho] = useState(playerId);
  const own = lengths[who];
  const clubs = useMemo(() => gameBag(toBag(own ?? {})), [own]);
  const change = (club: ClubId, meters: number | null) => rt.setLengths(who, setLength(own ?? {}, club, meters));
  if (!root) return null;
  return createPortal(
    <Popup onClose={onClose} width={980} label={s.lengths}>
      <div className="flex flex-col gap-4 p-8">
        <div className="pr-20">
          <h2 className="display text-[32px] font-bold leading-tight text-forest">{s.lengths}</h2>
          <p className="mt-1 text-lg font-medium text-ink-2">{s.lengthsText}</p>
        </div>
        {(players?.length ?? 0) > 1 && (
          <div className="flex gap-2" role="group" aria-label={s.player}>
            {players!.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === who} onClick={() => setWho(p.id)} className={`h-14 min-w-0 flex-1 truncate rounded-2xl px-3 text-xl font-semibold ${p.id === who ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}>{p.firstName}</button>
            ))}
          </div>
        )}
        <ul className="grid grid-cols-3 gap-2.5">
          {clubs.map((c) => {
            const mine = own?.[c.id];
            const now = mine ?? Math.round(c.carry / LENGTH_STEP) * LENGTH_STEP;
            return (
              <li key={c.id} className="flex items-center rounded-[20px] bg-mist py-1.5 pl-4 pr-1">
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-lg font-semibold leading-tight text-ink">{s.clubNames[c.id]}</b>
                  <span className={`display text-[22px] font-bold leading-tight ${mine ? "text-brand" : "text-ink-3"}`}>{fmt(t.hole.meters, { m: Math.round(mine ?? c.carry) })}</span>
                </span>
                <button type="button" aria-label={fmt(s.shorter, { club: s.clubNames[c.id] })} onClick={() => change(c.id, now - LENGTH_STEP)} className="grid size-14 place-items-center text-3xl font-semibold text-ink active:bg-mist-2">−</button>
                <button type="button" aria-label={fmt(s.longer, { club: s.clubNames[c.id] })} onClick={() => change(c.id, now + LENGTH_STEP)} className="grid size-14 place-items-center text-3xl font-semibold text-ink active:bg-mist-2">+</button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-base font-medium leading-snug text-ink-2">{s.lengthsPrivacy}</p>
          {own && Object.keys(own).length > 0 && <button type="button" onClick={() => rt.setLengths(who, {})} className="h-14 rounded-2xl bg-mist px-6 text-xl font-semibold text-ink active:bg-mist-2">{s.reset}</button>}
          <button type="button" onClick={onClose} className="h-14 rounded-2xl bg-brand px-9 text-xl font-bold text-white active:bg-forest-2">{s.done}</button>
        </div>
      </div>
    </Popup>,
    root,
  );
}
