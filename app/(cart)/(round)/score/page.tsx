"use client";

import { useState } from "react";
import { GamePanel } from "@/components/cart/GamePanel";
import { TournamentPanel } from "@/components/cart/TournamentPanel";
import { useScores } from "@/components/cart/useScores";
import { getHole, parTotal } from "@/lib/domain/course";
import { stepStrokes, strokesFor, totals } from "@/lib/domain/score";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

type Tab = "card" | "game" | "tournament";

/** Score: scorekortet, spillet og turneringen. Alt regnes ut fra det samme kortet. */
export default function ScorePage() {
  const t = useT();
  const tournaments = useCartRuntime().services.tournaments.available;
  const { scores, setStrokes } = useScores();
  const [tab, setTab] = useState<Tab>("card");
  const tabs: Tab[] = tournaments ? ["card", "game", "tournament"] : ["card", "game"];
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 p-5">
      <div className="flex shrink-0 gap-1.5 self-start rounded-full bg-mist p-1.5" role="group">
        {tabs.map((x) => (
          <button key={x} type="button" aria-pressed={x === tab} onClick={() => setTab(x)} className={`h-12 rounded-full px-7 text-xl font-semibold ${x === tab ? "bg-forest text-white" : "text-ink active:bg-mist-2"}`}>{t.scoreTabs[x]}</button>
        ))}
      </div>
      {tab === "card" ? <Scorecard scores={scores} setStrokes={setStrokes} /> : tab === "game" ? <GamePanel scores={scores} /> : <TournamentPanel scores={scores} />}
    </main>
  );
}

function Scorecard({ scores, setStrokes }: ReturnType<typeof useScores>) {
  const t = useT();
  const course = useRuntime((s) => s.course);
  const currentHole = useRuntime((s) => s.round.currentHole);
  const players = useRuntime((s) => s.session?.players ?? []);
  const [selected, setSelected] = useState(currentHole);
  const hole = getHole(course, selected);
  const front = course.holes.slice(0, 9);
  const back = course.holes.slice(9, 18);

  // Med tre eller fire spillere blir radene lavere, så hele kortet får plass uten å bla.
  const tight = players.length > 2;
  const cell = `${tight ? "h-[27px] leading-none" : "h-12"} text-center tabular text-xl font-bold`;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[430px_minmax(0,1fr)] gap-4">
      {/* Føring for valgt hull: store +/- knapper */}
      <section className="flex min-h-0 flex-col gap-3 rounded-[24px] bg-surface p-5">
        <p className="text-[40px] font-extrabold leading-none tracking-[-0.02em] text-ink">{fmt(t.score.current, { n: hole.number, p: hole.par })}</p>
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5">
          {players.map((p) => {
            const v = strokesFor(scores, p.id, hole.number);
            return (
              <div key={p.id} className="flex items-center gap-4 rounded-2xl bg-mist py-1.5 pl-4 pr-1.5">
                <p className="min-w-0 flex-1 truncate text-[26px] font-bold text-ink">{p.firstName}</p>
                <button type="button" aria-label="−" onClick={() => setStrokes(p.id, hole.number, stepStrokes(v, hole.par, -1))} className="size-[68px] rounded-2xl border border-line bg-surface text-[52px] font-extrabold leading-none text-ink active:bg-mist-2">
                  −
                </button>
                <span className={`w-20 text-center tabular text-[60px] font-extrabold leading-none ${v == null ? "text-ink-3" : v < hole.par ? "text-go" : v > hole.par ? "text-wait" : "text-ink"}`}>{v ?? "–"}</span>
                <button type="button" aria-label="+" onClick={() => setStrokes(p.id, hole.number, stepStrokes(v, hole.par, 1))} className="size-[68px] rounded-2xl bg-brand text-[52px] font-extrabold leading-none text-white active:bg-forest-2">
                  +
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" disabled className={`${players.length > 3 ? "hidden" : "flex"} h-14 items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line text-xl font-bold text-ink-2`}>
          {t.score.sendGolfBox}
          <span className="rounded-full bg-mist px-3 py-0.5 text-lg">{t.score.comingSoon}</span>
        </button>
      </section>

      {/* Hele kortet */}
      <section className="min-h-0 overflow-auto rounded-[24px] bg-surface p-4">
        {[front, back].map((nine, idx) => (
          <table key={idx} className={`w-full table-fixed border-separate ${tight ? "mb-1.5 border-spacing-0.5" : "mb-4 border-spacing-1"}`}>
            <thead>
              <tr className="text-lg text-ink-2">
                <th className="w-28 text-left">{t.score.hole}</th>
                {nine.map((h) => (
                  <th key={h.number}>
                    <button type="button" onClick={() => setSelected(h.number)} className={`${tight ? "h-11" : "h-12"} w-full rounded-xl text-xl font-extrabold ${h.number === selected ? "bg-forest text-white" : h.number === currentHole ? "bg-brand text-white" : "bg-mist text-ink"}`}>
                      {h.number}
                    </button>
                  </th>
                ))}
                <th className="w-20 text-xl text-ink">{idx === 0 ? t.score.out : t.score.in}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-ink-2">
                <td className="text-lg font-bold">{t.score.par}</td>
                {nine.map((h) => <td key={h.number} className={cell}>{h.par}</td>)}
                <td className={cell}>{parTotal(nine)}</td>
              </tr>
              {players.map((p) => {
                const tot = totals(scores, p.id, course.holes);
                return (
                  <tr key={p.id}>
                    <td className="truncate text-xl font-extrabold leading-none text-ink">{p.firstName}</td>
                    {nine.map((h) => (
                      <td key={h.number} className={`${cell} rounded-lg text-ink ${h.number === selected ? "bg-mist" : ""}`} onClick={() => setSelected(h.number)}>
                        {strokesFor(scores, p.id, h.number) ?? ""}
                      </td>
                    ))}
                    <td className={`${cell} ${tight ? "" : "text-2xl"} text-ink`}>{(idx === 0 ? tot.out : tot.in) || ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
        <div className={`flex justify-end gap-6 px-2 font-extrabold text-ink ${tight ? "text-lg" : "text-2xl"}`}>
          {players.map((p) => (
            <span key={p.id}>
              {p.firstName}: <span className="tabular text-go">{totals(scores, p.id, course.holes).total || "–"}</span>
              {!tight && <span className="ml-2 text-lg text-ink-3">({t.score.total})</span>}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
