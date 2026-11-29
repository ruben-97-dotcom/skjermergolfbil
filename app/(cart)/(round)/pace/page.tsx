"use client";

import { useMemo } from "react";
import { PaceChip } from "@/components/cart/PaceChip";
import { buildCheckpoints } from "@/lib/domain/pace";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Tidslinje over kontrollpunkter: måltid vs. faktisk tid, og avvik. */
export default function PacePage() {
  const t = useT();
  const course = useRuntime((s) => s.course);
  const pace = useRuntime((s) => s.pace);
  const completions = useRuntime((s) => s.round.completions);
  const currentHole = useRuntime((s) => s.round.currentHole);
  const cps = useMemo(() => (pace.startedAt ? buildCheckpoints(course.holes, pace.startedAt, completions) : []), [course, pace.startedAt, completions]);

  const deltaText = (d: number | null) => (d == null ? "" : `${d > 0 ? "+" : ""}${Math.round(d)}`);
  const deltaColor = (d: number | null) => (d == null ? "" : d > 5 ? "text-wait" : d > 1 ? "text-caution" : "text-go");

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 p-5">
      <div className="flex items-center gap-5 rounded-[22px] bg-forest-900 px-6 py-4 text-on-dark">
        <PaceChip pace={pace} large />
        {pace.startedAt && (
          <p className="text-2xl font-bold text-on-dark-2">
            {fmt(t.pace.startedFrom, { time: formatTime(pace.startedAt) })} ({pace.startSource === "firstTee" ? t.pace.sourceFirstTee : t.pace.sourceBooking})
          </p>
        )}
        {pace.state === "queued" && <p className="ml-auto max-w-[40%] text-xl font-semibold">{t.pace.queuedInfo}</p>}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-4">
        {[cps.slice(0, 9), cps.slice(9, 18)].map((half, i) => (
          <ol key={i} className="flex min-h-0 flex-col justify-between rounded-[22px] border border-rule bg-card p-4">
            <li className="grid grid-cols-[64px_1fr_1fr_88px] px-2 text-lg font-bold uppercase tracking-wide text-ink-3">
              <span>{t.pace.hole}</span><span>{t.pace.target}</span><span>{t.pace.actual}</span><span className="text-right">{t.pace.delta}</span>
            </li>
            {half.map((c) => {
              const isCurrent = c.holeNumber === currentHole;
              const done = c.actualAt != null;
              return (
                <li key={c.holeNumber} className={`relative grid grid-cols-[64px_1fr_1fr_88px] items-center rounded-xl px-2 py-1 text-2xl font-bold tabular text-ink ${isCurrent ? "bg-go-soft" : ""}`}>
                  <span className="flex items-center gap-2">
                    <span className={`size-3.5 rounded-full ${done ? "bg-go" : isCurrent ? "bg-forest-900 animate-pulse-slow" : "border-2 border-rule"}`} />
                    {c.holeNumber}
                  </span>
                  <span className="text-ink-2">{formatTime(c.targetAt)}</span>
                  <span>{c.actualAt ? formatTime(c.actualAt) : "–"}</span>
                  <span className={`text-right font-extrabold ${deltaColor(c.deltaMinutes)}`}>{deltaText(c.deltaMinutes)}</span>
                </li>
              );
            })}
          </ol>
        ))}
      </div>
    </main>
  );
}
