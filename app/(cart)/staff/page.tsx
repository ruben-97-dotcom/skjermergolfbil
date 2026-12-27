"use client";

import Link from "next/link";
import { useState } from "react";
import { Battery } from "@/components/cart/Battery";
import { Clock } from "@/components/cart/Clock";
import { IconLock, IconUnlock } from "@/components/cart/icons";
import { Logo } from "@/components/cart/Logo";
import { ClubLinkRow, PairScreenDialog } from "@/components/cart/PairScreen";
import { Scaled } from "@/components/cart/Scaled";
import { env } from "@/lib/config/env";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

/** Ansattmodus (masterkode). TODO: logg hvem som brukte masterkoden når Supabase-auth finnes. */
export default function StaffPage() {
  const t = useT();
  const rt = useCartRuntime();
  const locked = useRuntime((s) => s.cartLocked);
  const speed = useRuntime((s) => s.speedKmh);
  const [pairing, setPairing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const big = "flex h-32 items-center justify-center gap-4 rounded-3xl text-[36px] font-extrabold active:scale-[0.98]";
  return (
    <Scaled className="bg-mist">
    <main className="flex h-full flex-col gap-8 px-16 py-10 text-ink">
      <header className="flex items-center justify-between">
        <Logo height={34} />
        <Clock className="text-4xl" />
      </header>
      <h1 className="text-6xl font-extrabold tracking-[-0.03em] text-wait">{t.staff.title}</h1>
      <div className="flex gap-10 text-3xl font-bold">
        <span>{t.staff.status}: <span className={locked ? "text-stop" : "text-go"}>{locked ? t.staff.locked : t.staff.unlocked}</span></span>
        <span>{t.staff.speed}: <span className="tabular">{speed != null ? Math.round(speed) : "–"} km/t</span></span>
        <Battery big tone="dark" />
      </div>
      <div className="grid grid-cols-2 gap-6">
        <button type="button" className={`${big} bg-brand text-white`} onClick={() => { setError(null); void rt.staffUnlock(); }}>
          <IconUnlock size={48} /> {t.staff.unlock}
        </button>
        <button type="button" className={`${big} bg-forest text-white`} onClick={async () => setError((await rt.staffLock()) ? null : t.staff.lockRefused)}>
          <IconLock size={48} /> {t.staff.lock}
        </button>
      </div>
      <ClubLinkRow onConnect={() => setPairing(true)} />
      <p className="min-h-10 text-3xl font-bold text-stop" role="alert">{error}</p>
      <div className="mt-auto flex justify-between">
        {env.demoMode ? <Link href="/demo-panel" className="rounded-2xl border border-line bg-surface px-8 py-5 text-2xl font-bold">{t.staff.demoPanel}</Link> : <span />}
        <button type="button" className="rounded-2xl bg-mist px-8 py-5 text-2xl font-bold" onClick={() => void rt.endSession()}>
          {t.staff.exit}
        </button>
      </div>
    </main>
    {pairing && <PairScreenDialog onClose={() => setPairing(false)} />}
    </Scaled>
  );
}
