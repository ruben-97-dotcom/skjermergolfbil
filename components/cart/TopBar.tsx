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
  return (
    <header className="flex h-[72px] shrink-0 items-center gap-5 border-b border-line bg-night-900 px-5">
      <Logo />
      <p className="text-2xl font-extrabold">
        {fmt(t.top.hole, { n: hole.number })}
        <span className="ml-3 font-bold text-ink-soft">
          {fmt(t.top.par, { n: hole.par })} · {hole.lengthMeters} m
        </span>
      </p>
      <div className="ml-auto flex items-center gap-3">
        {hole.cameraId && (
          <span className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-lg font-bold ${camera ? "border-go/50 bg-go-bg text-go" : "border-line bg-night-800 text-ink-soft"}`}>
            <span className={`size-2.5 rounded-full ${camera ? "bg-go" : "bg-ink-mute"}`} />
            {camera ? t.top.cameraLive : t.top.cameraOffline}
          </span>
        )}
        {cart != null && <span className="rounded-full border border-line bg-night-800 px-4 py-1.5 text-lg font-bold">{fmt(t.top.cart, { n: cart })}</span>}
        <Battery />
        <Clock className="text-2xl" />
      </div>
    </header>
  );
}
