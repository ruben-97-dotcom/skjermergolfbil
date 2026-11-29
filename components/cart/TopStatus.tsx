"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { Battery } from "./Battery";
import { Clock } from "./Clock";
import { Logo } from "./Logo";

/** Tynn statuslinje som flyter over kartet (som i en Tesla): logo til venstre, bilens status til høyre. */
export function TopStatus() {
  const t = useT();
  const cart = useRuntime((s) => s.session?.cart.number);
  const camera = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const pill = "glass flex h-12 items-center gap-4 rounded-full px-5";
  return (
    <header className="pointer-events-none absolute inset-x-4 top-3 z-20 flex items-center justify-between">
      <div className={`${pill} pointer-events-auto`}>
        <Logo height={22} />
      </div>
      <div className={`${pill} text-lg font-semibold text-ink`}>
        <span className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${camera ? "bg-brand-bright" : "bg-ink-3"}`} />
          {camera ? t.top.cameraLive : t.top.cameraOffline}
        </span>
        {cart != null && <span className="text-ink-2">{fmt(t.top.cart, { n: cart })}</span>}
        <Battery />
        <Clock className="display text-xl font-semibold" />
      </div>
    </header>
  );
}
