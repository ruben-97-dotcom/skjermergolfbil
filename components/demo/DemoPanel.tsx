"use client";

/**
 * DEMOPANEL – kun for demo. Ligger i prosjektet, men rutes bort i produksjon (proxy.ts gir 404
 * når NEXT_PUBLIC_DEMO_MODE=false). To varianter:
 *  - tee-demo (NEXT_PUBLIC_DEMO_HOLE): bilen står på tee, her velger du hvem som er ute på hullet
 *  - simulert kjøring: start/pause, hastighet og hopp mellom hull
 */
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { IconArrowLeft, IconHome, IconPause, IconPlay } from "@/components/cart/icons";
import { PaceChip } from "@/components/cart/PaceChip";
import { Scaled } from "@/components/cart/Scaled";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import type { DemoScenario } from "@/lib/services/types";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

const SPEEDS = [1, 5, 20];

export function DemoPanel() {
  const t = useT();
  const rt = useCartRuntime();
  const router = useRouter();
  const sim = useRuntime((s) => s.sim);
  const demo = useRuntime((s) => s.demo);
  const fixedHole = useRuntime((s) => s.fixedHole);
  const hole = useRuntime((s) => s.round.currentHole);
  const battery = useRuntime((s) => s.battery);
  const session = useRuntime((s) => s.session);
  const pace = useRuntime((s) => s.pace);
  const holes = useRuntime((s) => s.course.holes.length);

  const btn = "h-14 rounded-[18px] px-5 text-xl font-semibold bg-mist text-ink active:bg-mist-2 disabled:opacity-40";
  const on = "!bg-forest !text-white";
  const scenes: [DemoScenario, string][] = [
    ["fairway", t.demo.sceneFairway],
    ["green", t.demo.sceneGreen],
    ["clear", t.demo.sceneClear],
    ["auto", t.demo.sceneAuto],
  ];

  return (
    <Scaled className="bg-canvas">
      <main className="h-full overflow-y-auto px-8 py-6 text-ink">
        <header className="mb-5 flex items-center gap-5">
          <button type="button" onClick={() => router.back()} className={`${btn} flex items-center gap-2 !bg-forest !text-white`}>
            <IconArrowLeft size={26} /> {t.demo.back}
          </button>
          <div>
            <h1 className="display text-[32px] font-semibold leading-tight">{t.demo.title}</h1>
            <p className="text-lg font-medium text-ink-2">{fixedHole ? fmt(t.demo.teeDemo, { n: fixedHole }) : t.demo.subtitle}</p>
          </div>
          <div className="ml-auto">
            <PaceChip pace={pace} />
          </div>
        </header>

        <div className="grid grid-cols-2 gap-4">
          {fixedHole ? (
            <>
              <Card title={t.demo.scene}>
                <Row>
                  {scenes.map(([id, label]) => (
                    <button key={id} type="button" className={`${btn} ${demo.scenario === id ? on : ""}`} onClick={() => rt.demo.setScenario(id)}>
                      {label}
                    </button>
                  ))}
                </Row>
              </Card>
              <Card title={t.demo.hazards}>
                <Row>
                  <button type="button" className={`${btn} ${demo.hazards.greenkeeper ? on : ""}`} onClick={() => rt.demo.setHazard("greenkeeper", !demo.hazards.greenkeeper)}>{t.demo.greenkeeper}</button>
                  <button type="button" className={`${btn} ${demo.hazards.walker ? on : ""}`} onClick={() => rt.demo.setHazard("walker", !demo.hazards.walker)}>{t.demo.walker}</button>
                </Row>
              </Card>
            </>
          ) : (
            <>
              <Card title={t.demo.simulation}>
                {sim ? (
                  <Row>
                    <button type="button" className={`${btn} flex items-center gap-2 ${sim.playing ? "" : on}`} onClick={() => (sim.playing ? rt.demo.pause() : rt.demo.play())}>
                      {sim.playing ? <IconPause size={24} /> : <IconPlay size={24} />}
                      {sim.playing ? t.demo.pause : t.demo.play}
                    </button>
                    {SPEEDS.map((s) => (
                      <button key={s} type="button" className={`${btn} w-20 ${sim.speed === s ? on : ""}`} onClick={() => rt.demo.setSpeed(s)}>
                        {s}×
                      </button>
                    ))}
                  </Row>
                ) : (
                  <p className="text-lg text-ink-2">GPS (NEXT_PUBLIC_LOCATION_SOURCE=gps)</p>
                )}
              </Card>
              <Card title={t.demo.hazards}>
                <Row>
                  <button type="button" className={`${btn} ${demo.hazards.greenkeeper ? on : ""}`} onClick={() => rt.demo.setHazard("greenkeeper", !demo.hazards.greenkeeper)}>{t.demo.greenkeeper}</button>
                  <button type="button" className={`${btn} ${demo.hazards.walker ? on : ""}`} onClick={() => rt.demo.setHazard("walker", !demo.hazards.walker)}>{t.demo.walker}</button>
                </Row>
              </Card>
              <Card title={t.demo.jumpToHole} wide>
                <div className="grid grid-cols-[repeat(19,minmax(0,1fr))] gap-2">
                  {Array.from({ length: holes }, (_, i) => i + 1).map((n) => (
                    <button key={n} type="button" disabled={!sim} className={`h-14 rounded-[14px] text-xl font-semibold ${n === hole ? "bg-forest text-white" : "bg-mist"}`} onClick={() => rt.demo.jumpToHole(n)}>
                      {n}
                    </button>
                  ))}
                  <button type="button" disabled={!sim} className="grid h-14 place-items-center rounded-[14px] bg-mist" onClick={() => rt.demo.jumpToClubhouse()} aria-label={t.demo.toClubhouse}>
                    <IconHome size={26} />
                  </button>
                </div>
              </Card>
            </>
          )}

          <Card title={t.demo.sendMessage} hint={t.demo.autoHint}>
            <Row>
              <button type="button" className={btn} onClick={() => rt.demo.sendMessage("info")}>{t.messages.type.info}</button>
              <button type="button" className={`${btn} text-wait`} onClick={() => rt.demo.sendMessage("pace")}>{t.messages.type.pace}</button>
              <button type="button" className={`${btn} text-stop`} onClick={() => rt.demo.sendMessage("weather")}>{t.messages.type.weather}</button>
              <button type="button" disabled={!session} className={btn} onClick={() => rt.openOffer()}>{t.demo.showOffer}</button>
            </Row>
          </Card>

          <Card title={t.demo.playThrough}>
            <Row>
              <button type="button" disabled={!session} className={btn} onClick={() => rt.demo.askFromBehind()}>{t.demo.askFromBehind}</button>
            </Row>
          </Card>

          <Card title={t.demo.pace} hint={fixedHole ? t.demo.paceHint : undefined}>
            <Row>
              <button type="button" className={`${btn} ${demo.extraPaceMinutes === 7 ? on : ""}`} onClick={() => rt.demo.setExtraPace(demo.extraPaceMinutes === 7 ? 0 : 7)}>
                {t.demo.behind7}
              </button>
              {!fixedHole && (
                <button type="button" className={`${btn} ${demo.queued ? on : ""}`} onClick={() => rt.demo.setQueued(!demo.queued)}>
                  {t.demo.queued}
                </button>
              )}
            </Row>
          </Card>

          <Card title={`${t.demo.rental}${session ? ` · ${formatTime(session.validTo)}` : ""}`} hint={t.demo.rentalHint}>
            <Row>
              <button type="button" disabled={!session} className={btn} onClick={() => rt.demo.rentalEndsIn(14)}>{t.demo.rentalSoon}</button>
              <button type="button" disabled={!session} className={`${btn} text-stop`} onClick={() => rt.demo.rentalEndsIn(-0.05)}>{t.demo.rentalExpired}</button>
            </Row>
          </Card>

          {fixedHole && (
            <Card title={t.demo.place}>
              <Row>
                <button type="button" className={`${btn} ${demo.place === "tee" ? on : ""}`} onClick={() => rt.demo.setPlace("tee")}>{t.demo.placeTee}</button>
                <button type="button" className={`${btn} ${demo.place === "clubhouse" ? on : ""}`} onClick={() => rt.demo.setPlace("clubhouse")}>{t.demo.placeClubhouse}</button>
              </Row>
            </Card>
          )}

          <Card title={`${t.demo.battery} · ${battery ?? "–"} %`}>
            <input id="demo-battery" type="range" min={0} max={100} step={1} value={battery ?? 0} onChange={(e) => rt.demo.setBattery(Number(e.target.value))} className="h-10 w-full accent-[#17955a]" />
          </Card>

          <Card title={t.demo.session}>
            <button type="button" disabled={!session} className={btn} onClick={() => void rt.endSession()}>{t.demo.endSession}</button>
          </Card>
        </div>
      </main>
    </Scaled>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2.5">{children}</div>;
}

function Card({ title, hint, children, wide }: { title: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`rounded-[24px] bg-surface p-5 ${wide ? "col-span-2" : ""}`}>
      <h2 className="mb-3 text-lg font-semibold text-ink-2">{title}</h2>
      {children}
      {hint && <p className="mt-3 text-base font-medium text-ink-3">{hint}</p>}
    </section>
  );
}
