"use client";

import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { DistanceBlock } from "./DistanceBlock";
import { IconCart } from "./icons";
import { PaceChip } from "./PaceChip";
import { SafetyCard } from "./SafetyCard";
import { useHoleData } from "./useHoleData";

/** Kjøremodus (> 5 km/t): bare avstand og status, i store tall. Ingen tastatur/scoreføring. */
export function DrivingView() {
  const t = useT();
  const { hole, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const pace = useRuntime((s) => s.pace);
  const speed = useRuntime((s) => s.speedKmh);
  return (
    <main className="flex flex-1 flex-col gap-6 px-[clamp(24px,4vw,64px)] py-6 animate-rise">
      <div className="flex items-center justify-between">
        <p className="text-[clamp(48px,5vw,72px)] font-extrabold leading-none">
          {fmt(t.top.hole, { n: hole.number })} <span className="text-ink-soft">· {fmt(t.top.par, { n: hole.par })}</span>
        </p>
        <div className="flex items-center gap-4">
          <PaceChip pace={pace} large />
          <span className="flex items-center gap-2 rounded-full bg-night-800 px-5 py-3 text-3xl font-extrabold tabular">
            <IconCart size={36} className="text-brand" />
            {speed != null ? Math.round(speed) : "–"} km/t
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center rounded-[32px] border border-line bg-night-900 px-[clamp(24px,4vw,72px)]">
        <DistanceBlock d={distances} huge />
        <p className="mt-2 text-center text-2xl font-bold text-ink-soft">{t.driving.toGreen}</p>
      </div>
      <SafetyCard safety={safety} />
    </main>
  );
}
