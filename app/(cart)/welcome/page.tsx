"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Battery } from "@/components/cart/Battery";
import { Clock } from "@/components/cart/Clock";
import { CourseHero } from "@/components/cart/CourseHero";
import { IconArrowRight, IconCart, IconClock, IconGroup, IconWrench } from "@/components/cart/icons";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { ReportProblemDialog } from "@/components/cart/ReportProblem";
import { Logo } from "@/components/cart/Logo";
import { Scaled } from "@/components/cart/Scaled";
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
  const cartNumber = useRuntime((s) => s.clubLink?.cart ?? s.session?.cart.number);
  const [problem, setProblem] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!session) return null;
  const names = joinNames(session.players.map((p) => p.firstName), t.welcome.and);

  return (
    <main className="relative h-full overflow-hidden">
      <CourseHero />
      <Scaled>
      <section className="absolute inset-y-0 left-0 flex w-[56%] flex-col justify-between px-14 py-10 text-white">
        <div className="flex items-center gap-5">
          <Logo tone="light" height={34} />
          <Clock className="display text-3xl font-semibold" />
        </div>
        <div className="animate-rise">
          <p className="text-2xl font-medium text-white/85">{courseName}</p>
          <h1 className="display mt-2 text-[88px] font-semibold leading-[1.02]">{fmt(t.welcome.greeting, { names })}</h1>
        </div>
        <button type="button" onClick={() => setProblem(true)} className="flex h-14 items-center gap-3 self-start rounded-full bg-white/90 px-6 text-xl font-semibold text-ink active:bg-white">
          <IconWrench size={24} />
          {t.problem.button}
        </button>
      </section>

      <section className="glass absolute bottom-6 right-6 top-6 flex w-[460px] flex-col gap-1 rounded-[32px] p-7">
        <Row icon={<IconCart size={30} />} label={fmt(t.welcome.cart, { n: cartNumber ?? "" })} />
        <Row icon={<IconClock size={30} />} label={fmt(t.welcome.validUntil, { time: formatTime(session.validTo) })} />
        <Row icon={<IconGroup size={30} />} label={names} />
        <div className="flex items-center justify-between border-b border-line py-4">
          <span className="text-xl font-medium text-ink-2">{t.welcome.battery}</span>
          <Battery big />
        </div>
        <p className="min-h-8 pt-3 text-xl font-semibold text-stop" role="alert">{error}</p>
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
          className="mt-auto flex h-24 items-center justify-center gap-3 rounded-[24px] bg-brand text-[34px] font-semibold text-white active:bg-forest-2 disabled:opacity-60"
        >
          {busy ? t.welcome.starting : t.welcome.start}
          {!busy && <IconArrowRight size={36} />}
        </button>
      </section>
      {problem && <ReportProblemDialog onClose={() => setProblem(false)} />}
      <MessageOverlay />
      </Scaled>
    </main>
  );
}

function Row({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-line py-4 text-[26px] font-semibold text-ink">
      <span className="text-brand">{icon}</span>
      {label}
    </div>
  );
}
