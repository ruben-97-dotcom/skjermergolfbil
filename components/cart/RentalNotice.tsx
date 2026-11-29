"use client";

import { useEffect } from "react";
import { playChime } from "@/lib/audio/chime";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconClock, IconHome } from "./icons";
import { Popup } from "./Popup";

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
    <Popup onClose={() => rt.dismissRentalNotice()} label={title}>
      <div className={`flex items-center gap-4 py-6 pl-8 pr-24 ${band}`}>
        <Icon size={52} />
        <p className="display text-[36px] font-bold leading-tight">{title}</p>
      </div>
      <p className="px-8 pb-10 pt-7 text-[28px] font-semibold leading-snug text-ink">{sub}</p>
    </Popup>
  );
}
