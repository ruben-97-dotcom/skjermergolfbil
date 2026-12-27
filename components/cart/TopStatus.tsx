"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { Battery } from "./Battery";
import { Clock } from "./Clock";
import { IconExit } from "./icons";
import { Logo } from "./Logo";

/** Tynn statuslinje som flyter over kartet: logo til venstre; «Avslutt runden» og bilens status til høyre. */
export function TopStatus({ onEndRound, onEmergency }: { onEndRound?: () => void; onEmergency: () => void }) {
  const t = useT();
  // Er skjermen koblet til portalen, er det nummeret klubben kjenner bilen som.
  const cart = useRuntime((s) => s.clubLink?.cart ?? s.session?.cart.number);
  const camera = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const pill = "glass pointer-events-auto flex h-11 items-center rounded-full px-5";
  return (
    <header className="absolute inset-x-4 top-3.5 z-20 flex items-center justify-between">
      <div className={pill}>
        <Logo height={21} />
      </div>
      <div className="flex items-center gap-2.5">
      <button type="button" onClick={onEmergency} className={`${pill} text-lg font-bold text-stop active:bg-mist`}>
        {t.emergency.button}
      </button>
      {onEndRound && (
        <button type="button" onClick={onEndRound} className={`${pill} gap-2 text-lg font-semibold text-ink active:bg-mist`}>
          <IconExit size={22} />
          {t.endRound.button}
        </button>
      )}
      <div className={`${pill} gap-5 text-lg font-semibold text-ink`}>
        <span className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${camera ? "bg-brand-bright" : "bg-ink-3"}`} />
          {camera ? t.top.cameraLive : t.top.cameraOffline}
        </span>
        {cart != null && <span className="text-ink-2">{fmt(t.top.cart, { n: cart })}</span>}
        <Battery />
        <Clock className="display text-xl font-semibold" />
      </div>
      </div>
    </header>
  );
}
