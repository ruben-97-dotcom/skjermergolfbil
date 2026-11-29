"use client";

import { DistanceBlock } from "@/components/cart/DistanceBlock";
import { EntityList } from "@/components/cart/EntityList";
import { SafetyCard } from "@/components/cart/SafetyCard";
import { useHoleData } from "@/components/cart/useHoleData";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Hullpanelet: hull, SafeGolf-svaret, hvem som er foran og avstand til green. Kartet ligger bak (layout). */
export default function HolePage() {
  const t = useT();
  const { hole, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const tee = hole.model3d?.tees[0];
  return (
    <div className="flex h-full flex-col gap-4 p-5">
      <div className="flex items-center gap-4">
        <span className="display text-[76px] font-bold leading-[0.85] text-forest">{hole.number}</span>
        <div className="min-w-0">
          <p className="display text-[26px] font-semibold leading-tight text-ink">{fmt(t.top.hole, { n: hole.number })}</p>
          <p className="text-lg font-medium text-ink-2">
            {fmt(t.top.par, { n: hole.par })} · {hole.lengthMeters} m · {fmt(t.hole.hcp, { n: hole.hcpIndex })}
          </p>
        </div>
        {tee && <span className="ml-auto rounded-full bg-mist px-3.5 py-1.5 text-base font-semibold text-ink-2">{fmt(t.dock.fromTee, { tee: tee.name })}</span>}
      </div>

      <SafetyCard safety={safety} />
      <div className="min-h-0 flex-1 overflow-y-auto px-1">
        <EntityList safety={safety} />
      </div>

      <div className="rounded-[24px] bg-mist px-5 pb-3 pt-4">
        <DistanceBlock d={distances} />
        <p className="mt-1 text-center text-base font-medium text-ink-3">{t.hole.toGreen}</p>
      </div>
    </div>
  );
}
