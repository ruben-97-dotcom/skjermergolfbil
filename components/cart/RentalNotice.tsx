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
  const box = expired ? "bg-stop-bg border-stop" : "bg-wait-bg border-wait";
  const accent = expired ? "text-stop" : "text-wait";
  const Icon = expired ? IconHome : IconClock;

  if (driving) {
    return (
      <div className={`pointer-events-none absolute inset-x-4 bottom-4 z-30 flex items-center gap-4 rounded-2xl border-[3px] px-5 py-4 animate-rise ${box}`} role="status">
        <Icon size={44} className={accent} />
        <p className="text-[30px] font-extrabold">{title}</p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-night-950/75 p-8" role="alertdialog" aria-modal>
      <div className={`w-full max-w-[820px] rounded-[32px] border-4 p-10 animate-rise ${box}`}>
        <Icon size={72} className={accent} />
        <p className="mt-4 text-[clamp(40px,4vw,56px)] font-extrabold leading-tight">{title}</p>
        <p className="mt-3 text-[28px] font-semibold text-ink">{sub}</p>
        <button type="button" onClick={() => rt.dismissRentalNotice()} className="mt-8 h-24 w-full rounded-2xl bg-ink text-[40px] font-extrabold text-night-950">
          {t.common.ok}
        </button>
      </div>
    </div>
  );
}
