"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { Battery } from "./Battery";
import { Clock } from "./Clock";
import { Logo } from "./Logo";
import { useHoleData } from "./useHoleData";

export function TopBar() {
  const t = useT();
  const { hole } = useHoleData();
  const cart = useRuntime((s) => s.session?.cart.number);
  const camera = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const chip = "flex items-center gap-2 rounded-full bg-forest-800 px-4 py-1.5 text-lg font-semibold text-on-dark";
  return (
    <header className="flex h-[68px] shrink-0 items-center gap-6 bg-forest-950 px-5 text-on-dark">
      <Logo />
      <p className="flex items-baseline gap-3 text-[22px] font-bold">
        {fmt(t.top.hole, { n: hole.number })}
        <span className="font-semibold text-on-dark-2">
          {fmt(t.top.par, { n: hole.par })} · {hole.lengthMeters} m
        </span>
      </p>
      <div className="ml-auto flex items-center gap-3">
        {hole.cameraId && (
          <span className={chip}>
            <span className={`size-2.5 rounded-full ${camera ? "bg-brand" : "bg-on-dark-2"}`} />
            {camera ? t.top.cameraLive : t.top.cameraOffline}
          </span>
        )}
        {cart != null && <span className={chip}>{fmt(t.top.cart, { n: cart })}</span>}
        <Battery />
        <Clock className="ml-1 text-[22px]" />
      </div>
    </header>
  );
}
