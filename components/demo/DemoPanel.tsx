"use client";

/**
 * DEMOPANEL – kun for demo. Ligger i prosjektet, men rutes bort i produksjon
 * (app/(demo)/demo-panel/page.tsx gir 404 når NEXT_PUBLIC_DEMO_MODE=false).
 */
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { IconArrowLeft, IconHome, IconPause, IconPlay } from "@/components/cart/icons";
import { PaceChip } from "@/components/cart/PaceChip";
import { formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

const SPEEDS = [1, 5, 20];

export function DemoPanel() {
  const t = useT();
  const rt = useCartRuntime();
  const router = useRouter();
  const sim = useRuntime((s) => s.sim);
  const demo = useRuntime((s) => s.demo);
  const phase = useRuntime((s) => s.phase);
  const hole = useRuntime((s) => s.round.currentHole);
  const speed = useRuntime((s) => s.speedKmh);
  const battery = useRuntime((s) => s.battery);
  const session = useRuntime((s) => s.session);
  const pace = useRuntime((s) => s.pace);
  const now = useRuntime((s) => s.now);
  const holes = useRuntime((s) => s.course.holes.length);

  const btn = "h-16 rounded-2xl px-5 text-2xl font-bold border border-rule bg-paper active:bg-sand disabled:opacity-40";
  const on = "!bg-brand !text-forest-950 !border-brand";

  return (
    <main className="h-full overflow-y-auto bg-paper px-8 py-6 text-ink">
      <header className="mb-6 flex items-center gap-6">
        <button type="button" onClick={() => router.back()} className={`${btn} flex items-center gap-2`}>
          <IconArrowLeft size={30} /> {t.demo.back}
        </button>
        <div>
          <h1 className="text-4xl font-extrabold">{t.demo.title}</h1>
          <p className="text-xl font-semibold text-wait">{t.demo.subtitle}</p>
        </div>
        <div className="ml-auto text-right text-xl font-bold tabular">
          <p>{t.demo.status}: {phase} · hull {hole} · {speed != null ? Math.round(speed) : "–"} km/t · {formatTime(now)}</p>
          <div className="mt-1 flex justify-end"><PaceChip pace={pace} /></div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-5">
        <Card title={t.demo.simulation}>
          {sim ? (
            <div className="flex flex-wrap gap-3">
              <button type="button" className={`${btn} flex items-center gap-2 ${sim.playing ? "" : on}`} onClick={() => (sim.playing ? rt.demo.pause() : rt.demo.play())}>
                {sim.playing ? <IconPause size={28} /> : <IconPlay size={28} />}
                {sim.playing ? t.demo.pause : t.demo.play}
              </button>
              {SPEEDS.map((s) => (
                <button key={s} type="button" className={`${btn} w-24 ${sim.speed === s ? on : ""}`} onClick={() => rt.demo.setSpeed(s)}>
                  {s}×
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xl text-ink-2">GPS-modus (NEXT_PUBLIC_LOCATION_SOURCE=gps)</p>
          )}
        </Card>

        <Card title={t.demo.sendMessage}>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={btn} onClick={() => rt.demo.sendMessage("info")}>{t.messages.type.info}</button>
            <button type="button" className={`${btn} !border-wait text-wait`} onClick={() => rt.demo.sendMessage("pace")}>{t.messages.type.pace}</button>
            <button type="button" className={`${btn} !border-stop text-stop`} onClick={() => rt.demo.sendMessage("weather")}>{t.messages.type.weather}</button>
          </div>
        </Card>

        <Card title={t.demo.jumpToHole} wide>
          <div className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-2">
            {Array.from({ length: holes }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" disabled={!sim} className={`h-16 rounded-xl border border-rule text-2xl font-extrabold ${n === hole ? "bg-forest-900 text-on-dark" : "bg-paper"}`} onClick={() => rt.demo.jumpToHole(n)}>
                {n}
              </button>
            ))}
            <button type="button" disabled={!sim} className="grid h-16 place-items-center rounded-xl border border-rule bg-paper" onClick={() => rt.demo.jumpToClubhouse()} aria-label={t.demo.toClubhouse}>
              <IconHome size={30} />
            </button>
          </div>
        </Card>

        <Card title={t.demo.pace}>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={`${btn} ${demo.extraPaceMinutes === 7 ? on : ""}`} onClick={() => rt.demo.setExtraPace(demo.extraPaceMinutes === 7 ? 0 : 7)}>
              {t.demo.behind7}
            </button>
            <button type="button" className={`${btn} ${demo.queued ? on : ""}`} onClick={() => rt.demo.setQueued(!demo.queued)}>
              {t.demo.queued}
            </button>
          </div>
        </Card>

        <Card title={t.demo.hazards}>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={`${btn} ${demo.hazards.walker ? on : ""}`} onClick={() => rt.demo.setHazard("walker", !demo.hazards.walker)}>{t.demo.walker}</button>
            <button type="button" className={`${btn} ${demo.hazards.greenkeeper ? on : ""}`} onClick={() => rt.demo.setHazard("greenkeeper", !demo.hazards.greenkeeper)}>{t.demo.greenkeeper}</button>
          </div>
        </Card>

        <Card title={`${t.demo.battery}: ${battery ?? "–"}%`}>
          <input type="range" min={0} max={100} step={1} value={battery ?? 0} onChange={(e) => rt.demo.setBattery(Number(e.target.value))} className="h-12 w-full accent-[#1c5640]" />
        </Card>

        <Card title={`${t.demo.rental}${session ? ` (${formatTime(session.validTo)})` : ""}`}>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={!session} className={btn} onClick={() => rt.demo.rentalEndsIn(14)}>{t.demo.rentalSoon}</button>
            <button type="button" disabled={!session} className={`${btn} text-stop`} onClick={() => rt.demo.rentalEndsIn(-0.05)}>{t.demo.rentalExpired}</button>
          </div>
        </Card>

        <Card title={t.demo.session}>
          <button type="button" disabled={!session} className={btn} onClick={() => void rt.endSession()}>{t.demo.endSession}</button>
        </Card>
      </div>
    </main>
  );
}

function Card({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`rounded-[22px] border border-rule bg-card p-5 ${wide ? "col-span-2" : ""}`}>
      <h2 className="mb-4 text-2xl font-extrabold text-ink-2">{title}</h2>
      {children}
    </section>
  );
}
