"use client";

import { useT } from "@/lib/i18n/useT";

/** Avstand til front/midt/bak av green – store tall (≥ 64 px). */
export function DistanceBlock({ d, huge = false }: { d: { front: number; middle: number; back: number } | null; huge?: boolean }) {
  const t = useT();
  const v = (n: number | undefined) => (n == null ? "–" : n);
  return (
    <div className="@container"><div className="flex items-end justify-between gap-2">
      <div className="flex flex-col items-start">
        <span className="text-xl font-bold uppercase tracking-wide text-ink-soft">{t.hole.front}</span>
        <span className={`tabular font-extrabold leading-none ${huge ? "text-[clamp(80px,11cqw,140px)]" : "text-[clamp(64px,12cqw,84px)]"}`}>{v(d?.front)}</span>
      </div>
      <div className="flex flex-col items-center">
        <span className="text-xl font-bold uppercase tracking-wide text-brand">{t.hole.middle}</span>
        <span className={`tabular font-extrabold leading-[0.9] text-brand ${huge ? "text-[clamp(150px,24cqw,280px)]" : "text-[clamp(80px,20cqw,140px)]"}`}>{v(d?.middle)}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-xl font-bold uppercase tracking-wide text-ink-soft">{t.hole.back}</span>
        <span className={`tabular font-extrabold leading-none ${huge ? "text-[clamp(80px,11cqw,140px)]" : "text-[clamp(64px,12cqw,84px)]"}`}>{v(d?.back)}</span>
      </div>
    </div></div>
  );
}
