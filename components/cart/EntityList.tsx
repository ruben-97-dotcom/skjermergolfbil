"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityLabel } from "./entityStyle";
import { IconGroup, IconKeeper, IconWalker } from "./icons";

const ICON = { group: IconGroup, walker: IconWalker, greenkeeper: IconKeeper };

export function EntityList({ safety }: { safety: SafetyAssessment }) {
  const t = useT();
  if (safety.onHole.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {safety.onHole.map(({ entity, distanceMeters }) => {
        const Icon = ICON[entity.kind];
        return (
          <li key={entity.id} className="flex items-center gap-3 rounded-2xl bg-night-800 px-4 py-1.5">
            <Icon size={30} style={{ color: ENTITY_STYLE[entity.kind].color }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-bold">{entityLabel(entity, t)}</p>
              <p className="text-base font-semibold text-ink-soft">{entity.inBlindSpot ? t.safety.inBlindSpot : t.safety.visible}</p>
            </div>
            <span className="tabular text-2xl font-extrabold">{Number.isFinite(distanceMeters) ? `${distanceMeters} m` : "–"}</span>
          </li>
        );
      })}
    </ul>
  );
}
