"use client";

import { useEffect } from "react";
import { playChime } from "@/lib/audio/chime";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconClock, IconHome } from "./icons";

/** Varsel 15 min før leietiden går ut, og når tiden er ute. */
export function RentalNotice() {
  const t = useT();
  const rt = useCartRuntime();
  const notice = useRuntime((s) => s.rentalNotice);
  const validTo = useRuntime((s) => s.session?.validTo ?? 0);
  const driving = useRuntime((s) => s.driving);

  useEffect(() => {
    if (notice) playChime("rental");
  }, [notice]);

  if (!notice) return null;
  const expired = notice === "expired";
  const title = expired ? t.rental.expired : fmt(t.rental.warning, { time: formatTime(validTo) });
  const sub = expired ? t.rental.expiredSub : t.rental.warningSub;
  const band = expired ? "bg-stop text-white" : "bg-wait text-white";
  const Icon = expired ? IconHome : IconClock;

  if (driving) {
    return (
      <div className={`pointer-events-none absolute inset-x-4 bottom-4 z-30 flex items-center gap-4 rounded-2xl px-5 py-4 shadow-2xl animate-rise ${band}`} role="status">
        <Icon size={44} />
        <p className="text-[30px] font-extrabold">{title}</p>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid place-items-center bg-ink/50 p-8" role="alertdialog" aria-modal>
      <div className="w-full max-w-[820px] overflow-hidden rounded-[30px] bg-surface shadow-[var(--shadow-float)] animate-rise">
        <div className={`flex items-center gap-4 px-8 py-6 ${band}`}>
          <Icon size={60} />
          <p className="display text-[44px] font-semibold leading-tight">{title}</p>
        </div>
        <div className="p-8">
          <p className="text-[28px] font-semibold text-ink">{sub}</p>
          <button type="button" onClick={() => rt.dismissRentalNotice()} className="mt-8 h-24 w-full rounded-[22px] bg-forest text-[36px] font-semibold text-white">
            {t.common.ok}
          </button>
        </div>
      </div>
    </div>
  );
}
