"use client";

import { useT } from "@/lib/i18n/useT";

/** Front / midt / bak av green. `huge` brukes i kjøremodus. */
export function DistanceBlock({ d, huge = false }: { d: { front: number; middle: number; back: number } | null; huge?: boolean }) {
  const t = useT();
  const v = (n: number | undefined) => (n == null ? "–" : n);
  // Fire sifre (bilen er langt fra hullet) får litt mindre skrift, så ingenting kuttes.
  const long = !!d && Math.max(d.front, d.middle, d.back) >= 1000;
  const side = `display font-semibold leading-none text-ink ${huge ? (long ? "text-[72px]" : "text-[92px]") : long ? "text-[44px]" : "text-[56px]"}`;
  const mid = `display font-bold leading-[0.9] text-forest ${huge ? (long ? "text-[112px]" : "text-[156px]") : long ? "text-[60px]" : "text-[84px]"}`;
  const label = `font-semibold uppercase tracking-[0.08em] text-ink-3 ${huge ? "text-lg" : "text-[15px]"}`;
  return (
    <div className="flex items-end justify-between gap-2">
      <div className="flex flex-col items-start gap-1.5">
        <span className={label}>{t.hole.front}</span>
        <span className={side}>{v(d?.front)}</span>
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <span className={`${label} !text-go`}>{t.hole.middle}</span>
        <span className={mid}>{v(d?.middle)}</span>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <span className={label}>{t.hole.back}</span>
        <span className={side}>{v(d?.back)}</span>
      </div>
    </div>
  );
}
