"use client";

import { useT } from "@/lib/i18n/useT";

/** Avstand til front/midt/bak av green – store tall (kjøremodus). */
export function DistanceBlock({ d }: { d: { front: number; middle: number; back: number } | null }) {
  const t = useT();
  const v = (n: number | undefined) => (n == null ? "–" : n);
  const side = "tabular font-extrabold leading-none tracking-[-0.03em] text-ink text-[clamp(80px,11cqw,140px)]";
  return (
    <div className="@container">
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col items-start">
          <span className="text-2xl font-bold uppercase tracking-wide text-ink-2">{t.hole.front}</span>
          <span className={side}>{v(d?.front)}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold uppercase tracking-wide text-go">{t.hole.middle}</span>
          <span className="tabular font-extrabold leading-[0.88] tracking-[-0.04em] text-forest-900 text-[clamp(150px,24cqw,280px)]">{v(d?.middle)}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-2xl font-bold uppercase tracking-wide text-ink-2">{t.hole.back}</span>
          <span className={side}>{v(d?.back)}</span>
        </div>
      </div>
    </div>
  );
}
