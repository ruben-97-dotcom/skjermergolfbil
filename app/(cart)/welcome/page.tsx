"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Battery } from "@/components/cart/Battery";
import { Clock } from "@/components/cart/Clock";
import { CourseHero } from "@/components/cart/CourseHero";
import { IconArrowRight, IconCart, IconClock, IconGroup } from "@/components/cart/icons";
import { Logo } from "@/components/cart/Logo";
import { fmt, formatTime, joinNames } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

export default function WelcomePage() {
  const t = useT();
  const rt = useCartRuntime();
  const router = useRouter();
  const session = useRuntime((s) => s.session);
  const courseName = useRuntime((s) => s.course.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!session) return null;
  const names = joinNames(session.players.map((p) => p.firstName), t.welcome.and);

  return (
    <main className="grid h-full grid-cols-[minmax(0,1.15fr)_minmax(400px,0.85fr)]">
      <CourseHero className="px-[clamp(28px,4vw,72px)] py-[clamp(24px,4vh,48px)]">
        <div className="flex items-center justify-between">
          <Logo size="lg" />
          <Clock className="text-4xl" />
        </div>
        <div className="mt-auto animate-rise">
          <p className="text-2xl font-semibold text-on-dark-2">{courseName}</p>
          <h1 className="mt-2 text-[clamp(56px,6.5vw,96px)] font-extrabold leading-[1.02] tracking-[-0.035em]">{fmt(t.welcome.greeting, { names })}</h1>
        </div>
      </CourseHero>

      <section className="flex flex-col gap-4 bg-paper px-[clamp(24px,3.5vw,56px)] py-[clamp(24px,4vh,48px)]">
        <Info icon={<IconCart size={40} />} label={fmt(t.welcome.cart, { n: session.cart.number })} />
        <Info icon={<IconClock size={40} />} label={fmt(t.welcome.validUntil, { time: formatTime(session.validTo) })} />
        <Info icon={<IconGroup size={40} />} label={names} />
        <div className="flex items-center justify-between rounded-2xl border border-rule bg-card px-6 py-4">
          <span className="text-2xl font-bold text-ink-2">{t.welcome.battery}</span>
          <Battery big tone="dark" />
        </div>
        <p className="min-h-8 text-2xl font-bold text-stop" role="alert">{error}</p>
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
          className="mt-auto flex h-28 items-center justify-center gap-4 rounded-3xl bg-brand text-[40px] font-extrabold text-forest-950 shadow-[0_10px_30px_-10px_rgba(34,184,100,0.7)] active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? t.welcome.starting : t.welcome.start}
          {!busy && <IconArrowRight size={44} />}
        </button>
      </section>
    </main>
  );
}

function Info({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-rule bg-card px-6 py-4 text-[30px] font-extrabold text-ink">
      <span className="text-forest-700">{icon}</span>
      {label}
    </div>
  );
}
