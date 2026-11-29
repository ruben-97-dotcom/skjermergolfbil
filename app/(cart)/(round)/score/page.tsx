"use client";

import { useState } from "react";
import { useScores } from "@/components/cart/useScores";
import { getHole, parTotal } from "@/lib/domain/course";
import { stepStrokes, strokesFor, totals } from "@/lib/domain/score";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";

export default function ScorePage() {
  const t = useT();
  const course = useRuntime((s) => s.course);
  const currentHole = useRuntime((s) => s.round.currentHole);
  const players = useRuntime((s) => s.session?.players ?? []);
  const { scores, setStrokes } = useScores();
  const [selected, setSelected] = useState(currentHole);
  const hole = getHole(course, selected);
  const front = course.holes.slice(0, 9);
  const back = course.holes.slice(9, 18);

  const cell = "h-12 text-center tabular text-xl font-bold";

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 p-4">
      {/* Føring for valgt hull: store +/- knapper */}
      <section className="flex min-h-0 flex-col gap-3 rounded-3xl border border-line bg-night-900 p-5">
        <p className="text-[40px] font-extrabold leading-none">{fmt(t.score.current, { n: hole.number, p: hole.par })}</p>
        <div className="flex flex-1 flex-col justify-center gap-4">
          {players.map((p) => {
            const v = strokesFor(scores, p.id, hole.number);
            return (
              <div key={p.id} className="flex items-center gap-4 rounded-2xl bg-night-800 p-3">
                <p className="min-w-0 flex-1 truncate text-[30px] font-extrabold">{p.firstName}</p>
                <button type="button" aria-label="−" onClick={() => setStrokes(p.id, hole.number, stepStrokes(v, hole.par, -1))} className="size-[84px] rounded-2xl border border-line bg-night-700 text-[52px] font-extrabold leading-none active:bg-night-600">
                  −
                </button>
                <span className={`w-24 text-center tabular text-[72px] font-extrabold leading-none ${v == null ? "text-ink-mute" : v < hole.par ? "text-go" : v > hole.par ? "text-wait" : ""}`}>{v ?? "–"}</span>
                <button type="button" aria-label="+" onClick={() => setStrokes(p.id, hole.number, stepStrokes(v, hole.par, 1))} className="size-[84px] rounded-2xl bg-brand text-[52px] font-extrabold leading-none text-night-950 active:brightness-90">
                  +
                </button>
              </div>
            );
          })}
        </div>
        <button type="button" disabled className="flex h-16 items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line text-2xl font-bold text-ink-soft">
          {t.score.sendGolfBox}
          <span className="rounded-full bg-night-700 px-3 py-0.5 text-lg">{t.score.comingSoon}</span>
        </button>
      </section>

      {/* Hele kortet */}
      <section className="min-h-0 overflow-auto rounded-3xl border border-line bg-night-900 p-4">
        {[front, back].map((nine, idx) => (
          <table key={idx} className="mb-4 w-full table-fixed border-separate border-spacing-1">
            <thead>
              <tr className="text-lg text-ink-soft">
                <th className="w-28 text-left">{t.score.hole}</th>
                {nine.map((h) => (
                  <th key={h.number}>
                    <button type="button" onClick={() => setSelected(h.number)} className={`h-12 w-full rounded-xl text-xl font-extrabold ${h.number === selected ? "bg-brand text-night-950" : h.number === currentHole ? "bg-night-700 text-brand" : "bg-night-800 text-ink"}`}>
                      {h.number}
                    </button>
                  </th>
                ))}
                <th className="w-20 text-xl text-ink">{idx === 0 ? t.score.out : t.score.in}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-ink-soft">
                <td className="text-lg font-bold">{t.score.par}</td>
                {nine.map((h) => <td key={h.number} className={cell}>{h.par}</td>)}
                <td className={cell}>{parTotal(nine)}</td>
              </tr>
              {players.map((p) => {
                const tot = totals(scores, p.id, course.holes);
                return (
                  <tr key={p.id}>
                    <td className="truncate text-xl font-extrabold">{p.firstName}</td>
                    {nine.map((h) => (
                      <td key={h.number} className={`${cell} rounded-lg ${h.number === selected ? "bg-night-700" : ""}`} onClick={() => setSelected(h.number)}>
                        {strokesFor(scores, p.id, h.number) ?? ""}
                      </td>
                    ))}
                    <td className={`${cell} text-2xl`}>{(idx === 0 ? tot.out : tot.in) || ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
        <div className="flex justify-end gap-6 px-2 text-2xl font-extrabold">
          {players.map((p) => (
            <span key={p.id}>
              {p.firstName}: <span className="tabular text-brand">{totals(scores, p.id, course.holes).total || "–"}</span>
              <span className="ml-2 text-lg text-ink-soft">({t.score.total})</span>
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
