"use client";

/** «Spill igjennom»: spør gruppa foran, by gruppa bak, og svar når de spør. Faste valg, og ingen får vite hvem de andre er. */
import { useEffect, useRef } from "react";
import { playChime } from "@/lib/audio/chime";
import { isLive, isYes, PLAY_THROUGH_ANSWERS, wePass } from "@/lib/domain/playThrough";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { Popup } from "./Popup";

/** Åpner seg selv når den andre gruppa spør eller svarer. Vises aldri mens bilen kjører. */
export function PlayThroughDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT().playThrough;
  const { playThrough } = useCartRuntime().services;
  const driving = useRuntime((s) => s.driving);
  const now = useRuntime((s) => s.now);
  const raw = useRuntime((s) => s.playThrough);
  const p = isLive(raw, now) ? raw : null;
  const news = p && (p.from === "them" || p.answer) ? `${p.id}:${p.answer}` : null;
  const heard = useRef<string | null>(null);
  useEffect(() => {
    if (news && heard.current !== news && !(p!.from === "them" && p!.answer)) playChime("info");
    heard.current = news;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [news]);
  if (driving || (!open && !news)) return null;

  const close = () => {
    if (p?.answer) playThrough.clear();
    // Vil man ikke svare, er svaret nei. Da slipper den andre gruppa å vente.
    else if (p?.from === "them") playThrough.answer("no"), playThrough.clear();
    onClose();
  };
  const big = "h-[84px] rounded-[20px] px-6 text-2xl font-semibold";
  const title = !p ? t.title : p.answer ? (p.from === "us" ? fmt(t.theyAnswered, { answer: t.answers[p.answer] }) : t.youAnswered) : p.from === "them" ? t.incoming[p.kind] : t.waiting;
  return (
    <Popup onClose={close} width={760} label={t.title}>
      <div className="px-8 pb-8 pt-9">
        <h2 className="display pr-20 text-[36px] font-bold leading-tight text-forest">{title}</h2>
        {!p && (
          <>
            <p className="mt-2 text-xl font-medium leading-snug text-ink-2">{t.intro}</p>
            <div className="mt-6 grid gap-3">
              <button type="button" onClick={() => playThrough.start("ask")} className={`${big} bg-brand text-white active:bg-forest-2`}>{t.ask}</button>
              <button type="button" onClick={() => playThrough.start("offer")} className={`${big} bg-mist text-ink active:bg-mist-2`}>{t.offer}</button>
            </div>
          </>
        )}
        {p && !p.answer && p.from === "us" && (
          <>
            <p className="mt-2 text-xl font-medium text-ink-2">{t.sent[p.kind]}</p>
            <button type="button" onClick={() => (playThrough.clear(), onClose())} className={`${big} mt-6 w-full bg-mist text-ink active:bg-mist-2`}>{t.withdraw}</button>
          </>
        )}
        {p && !p.answer && p.from === "them" && (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {PLAY_THROUGH_ANSWERS.map((a) => (
              <button key={a} type="button" onClick={() => playThrough.answer(a)} className={`${big} ${a === "now" ? "bg-brand text-white active:bg-forest-2" : "bg-mist text-ink active:bg-mist-2"}`}>{t.answers[a]}</button>
            ))}
          </div>
        )}
        {p?.answer && (
          <>
            {p.from === "them" && <p className="mt-2 text-xl font-medium text-ink-2">{t.answers[p.answer]}</p>}
            {isYes(p.answer) && <p className="mt-5 rounded-[20px] bg-wait-soft px-6 py-5 text-2xl font-semibold leading-snug text-wait">{wePass(p) ? t.waitForSide : t.stepAside}</p>}
            <button type="button" onClick={close} className={`${big} mt-6 w-full bg-brand text-white active:bg-forest-2`}>{t.done}</button>
          </>
        )}
      </div>
    </Popup>
  );
}
