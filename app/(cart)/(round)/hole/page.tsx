"use client";

import { CameraTile } from "@/components/cart/CameraTile";
import { DistanceBlock } from "@/components/cart/DistanceBlock";
import { EntityList } from "@/components/cart/EntityList";
import { HoleMap } from "@/components/cart/HoleMap";
import { IconArrowLeft, IconArrowRight } from "@/components/cart/icons";
import { PaceChip } from "@/components/cart/PaceChip";
import { SafetyCard } from "@/components/cart/SafetyCard";
import { useHoleData, useRoundElapsed } from "@/components/cart/useHoleData";
import { fmt, formatDuration } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

export default function HolePage() {
  const t = useT();
  const rt = useCartRuntime();
  const { course, hole, fix, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const pace = useRuntime((s) => s.pace);
  const entities = useRuntime((s) => s.courseStatus?.entities);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const elapsed = useRoundElapsed();

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,11fr)_minmax(0,9fr)] gap-4 p-4">
      {/* Venstre: kart/oversikt over hullet, med kamera som bilde-i-bilde på blindhull */}
      <section className="relative min-h-0 overflow-hidden rounded-3xl border border-line bg-[#0b1d15]">
        <HoleMap hole={hole} cart={fix?.position ?? null} heading={fix?.headingDeg ?? null} entities={entities ?? []} alignLeft={!!hole.cameraId} />
        {hole.cameraId && (
          <div className="absolute bottom-4 right-4 h-[32%] w-[44%] shadow-2xl">
            <CameraTile hole={hole} online={cameraOnline} />
          </div>
        )}
        {!fix && <p className="absolute inset-x-0 top-4 text-center text-xl font-bold text-wait">{t.hole.noPosition}</p>}
      </section>

      {/* Høyre: tall og status */}
      <section className="flex min-h-0 flex-col gap-3">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <p className="text-[40px] font-extrabold leading-none">{fmt(t.top.hole, { n: hole.number })}</p>
          <span className="rounded-xl bg-night-800 px-3 py-1 text-xl font-bold">{fmt(t.top.par, { n: hole.par })}</span>
          <span className="rounded-xl bg-night-800 px-3 py-1 text-xl font-bold text-ink-soft">{fmt(t.hole.hcp, { n: hole.hcpIndex })}</span>
          <div className="ml-auto flex gap-2">
            <button type="button" aria-label={t.hole.prevHole} disabled={hole.number <= 1} onClick={() => rt.setHole(hole.number - 1)} className="grid size-16 place-items-center rounded-2xl border border-line bg-night-800 disabled:opacity-30">
              <IconArrowLeft size={34} />
            </button>
            <button type="button" aria-label={t.hole.nextHole} disabled={hole.number >= course.holes.length} onClick={() => rt.setHole(hole.number + 1)} className="flex h-16 items-center gap-2 rounded-2xl bg-brand px-4 text-2xl font-extrabold text-night-950 disabled:opacity-30">
              <span className="max-[1180px]:hidden">{t.hole.nextHole}</span>
              <IconArrowRight size={34} />
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-night-900 px-4 pb-2 pt-3">
          <DistanceBlock d={distances} />
        </div>

        <SafetyCard safety={safety} />

        <div className="min-h-0 flex-1 overflow-y-auto">
          <EntityList safety={safety} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col justify-center gap-1 rounded-2xl border border-line bg-night-900 px-4 py-3">
            <span className="text-lg font-bold uppercase tracking-wide text-ink-soft">{t.pace.title}</span>
            <PaceChip pace={pace} />
          </div>
          <div className="flex flex-col justify-center rounded-2xl border border-line bg-night-900 px-4 py-3">
            <span className="text-lg font-bold uppercase tracking-wide text-ink-soft">{t.hole.roundTime}</span>
            <span className="tabular text-[40px] font-extrabold leading-none">{formatDuration(elapsed)}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
