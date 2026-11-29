"use client";

import { useT } from "@/lib/i18n/useT";

/** Front / midt / bak av green. `huge` brukes i kjøremodus. Tallene er minst 64 px. */
export function DistanceBlock({ d, huge = false }: { d: { front: number; middle: number; back: number } | null; huge?: boolean }) {
  const t = useT();
  const v = (n: number | undefined) => (n == null ? "–" : n);
  const side = `display font-semibold leading-none text-ink ${huge ? "text-[clamp(64px,12cqw,120px)]" : "text-[clamp(52px,13cqw,64px)]"}`;
  const label = "text-base font-semibold uppercase tracking-[0.08em] text-ink-3";
  return (
    <div className="@container">
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col items-start gap-1">
          <span className={label}>{t.hole.front}</span>
          <span className={side}>{v(d?.front)}</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className={`${label} !text-go`}>{t.hole.middle}</span>
          <span className={`display font-bold leading-[0.9] text-forest ${huge ? "text-[clamp(110px,25cqw,240px)]" : "text-[clamp(72px,22cqw,104px)]"}`}>{v(d?.middle)}</span>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={label}>{t.hole.back}</span>
          <span className={side}>{v(d?.back)}</span>
        </div>
      </div>
    </div>
  );
}
