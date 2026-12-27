"use client";

import { CameraTile } from "@/components/cart/CameraTile";
import { DistanceBlock } from "@/components/cart/DistanceBlock";
import { EntityList } from "@/components/cart/EntityList";
import { PaceChip } from "@/components/cart/PaceChip";
import { useRoundUi } from "@/components/cart/RoundUi";
import { SafetyCard } from "@/components/cart/SafetyCard";
import { useHoleData, useRoundElapsed } from "@/components/cart/useHoleData";
import { fmt, formatDuration } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Infopanelet for hullet: SafeGolf-svaret, kameraet, hvem som er på hullet, avstand til green og tempo. Kartet ligger bak. */
export default function HolePage() {
  const t = useT();
  const { course, hole, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const pace = useRuntime((s) => s.pace);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const elapsed = useRoundElapsed();
  const { openCamera } = useRoundUi();
  const chosen = useRuntime((s) => s.tee) ?? course.model3d?.tee ?? 0;
  const tee = course.model3d?.tees[chosen] ?? hole.model3d?.tees[0]?.name;
  return (
    <div className="flex min-h-0 flex-col gap-3 p-5">
      <div className="flex items-center gap-3.5">
        <span className="display text-[60px] font-bold leading-[0.82] text-forest">{hole.number}</span>
        <div className="min-w-0">
          <p className="display text-[23px] font-semibold leading-tight text-ink">{fmt(t.top.hole, { n: hole.number })}</p>
          <p className="whitespace-nowrap text-lg font-medium text-ink-2">
            {fmt(t.top.par, { n: hole.par })} · {hole.teeLengths?.[chosen] ?? hole.lengthMeters} m · {fmt(t.hole.hcp, { n: hole.hcpIndex })}
          </p>
        </div>
        {tee && <span className="ml-auto whitespace-nowrap rounded-full bg-mist px-3.5 py-1.5 text-base font-semibold text-ink-2">{fmt(t.dock.fromTee, { tee })}</span>}
      </div>

      <SafetyCard safety={safety} />

      {/* Kameraet og hvem som er på hullet, side om side */}
      {hole.cameraId ? (
        <div className="grid h-[112px] grid-cols-[188px_minmax(0,1fr)] gap-3.5">
          <CameraTile hole={hole} online={cameraOnline} onClick={openCamera} />
          <EntityList safety={safety} />
        </div>
      ) : (
        <EntityList safety={safety} />
      )}

      <div className="rounded-[22px] bg-mist px-5 pb-2.5 pt-3.5">
        <DistanceBlock d={distances} />
        <p className="mt-1 text-center text-base font-medium text-ink-3">{t.hole.toGreen}</p>
      </div>

      <div className="flex items-center justify-between px-1 pt-0.5">
        <PaceChip pace={pace} />
        <p className="text-lg font-medium text-ink-2">
          <span className="display mr-1.5 text-xl font-semibold text-ink">{formatDuration(elapsed)}</span>
          {t.hole.roundTime}
        </p>
      </div>
    </div>
  );
}
