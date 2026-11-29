"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Battery } from "@/components/cart/Battery";
import { Clock } from "@/components/cart/Clock";
import { IconArrowRight, IconCart, IconClock } from "@/components/cart/icons";
import { Logo } from "@/components/cart/Logo";
import { fmt, formatTime, joinNames } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

export default function WelcomePage() {
  const t = useT();
  const rt = useCartRuntime();
  const router = useRouter();
  const session = useRuntime((s) => s.session);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!session) return null;

  const names = joinNames(session.players.map((p) => p.firstName), t.welcome.and);

  return (
    <main className="flex h-full flex-col px-[clamp(24px,5vw,96px)] py-[clamp(20px,4vh,56px)]">
      <header className="flex items-center justify-between">
        <Logo size="lg" />
        <Clock className="text-4xl" />
      </header>

      <section className="flex flex-1 flex-col justify-center animate-rise">
        <h1 className="text-[clamp(56px,7vw,104px)] font-extrabold leading-[1.05] tracking-tight">{fmt(t.welcome.greeting, { names })}</h1>
        <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4 text-[clamp(28px,3vw,40px)] font-bold">
          <span className="flex items-center gap-3"><IconCart size={44} className="text-brand" />{fmt(t.welcome.cart, { n: session.cart.number })}</span>
          <span className="flex items-center gap-3"><IconClock size={44} className="text-brand" />{fmt(t.welcome.validUntil, { time: formatTime(session.validTo) })}</span>
          <Battery big />
        </div>
      </section>

      <footer className="flex items-center justify-between gap-6">
        <p className="text-2xl font-bold text-stop" role="alert">{error}</p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const ok = await rt.startRound();
            setBusy(false);
            if (ok) router.replace("/hole");
            else setError(t.welcome.unlockFailed);
          }}
          className="flex h-28 min-w-[420px] items-center justify-center gap-4 rounded-3xl bg-brand px-12 text-[40px] font-extrabold text-night-950 shadow-[0_0_60px_-10px] shadow-brand/60 active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? t.welcome.starting : t.welcome.start}
          {!busy && <IconArrowRight size={44} />}
        </button>
      </footer>
    </main>
  );
}
