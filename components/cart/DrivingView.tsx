"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { DistanceBlock } from "./DistanceBlock";
import { PaceChip } from "./PaceChip";
import { SafetyCard } from "./SafetyCard";
import { useHoleData } from "./useHoleData";

/** Kjøremodus (> 5 km/t): panelet viser bare avstand og status i store tall. Ingen tastatur eller scoreføring. */
export function DrivingView() {
  const t = useT();
  const { hole, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const pace = useRuntime((s) => s.pace);
  const speed = useRuntime((s) => s.speedKmh);
  return (
    <div className="flex h-full flex-col gap-5 p-6 animate-rise">
      <div className="flex items-center justify-between">
        <p className="display text-[44px] font-bold leading-none text-ink">
          {fmt(t.top.hole, { n: hole.number })} <span className="font-semibold text-ink-3">· {fmt(t.top.par, { n: hole.par })}</span>
        </p>
        <PaceChip pace={pace} />
      </div>
      <div className="flex flex-1 flex-col justify-center">
        <DistanceBlock d={distances} huge />
        <p className="mt-2 text-center text-xl font-medium text-ink-3">{t.driving.toGreen}</p>
      </div>
      <SafetyCard safety={safety} size="lg" />
      <p className="text-center text-lg font-semibold text-ink-3 tabular">
        {t.driving.driving} · {speed != null ? Math.round(speed) : "–"} km/t
      </p>
    </div>
  );
}
