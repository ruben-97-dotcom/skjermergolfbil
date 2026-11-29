"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityListName } from "./entityStyle";
import { IconCheck, IconGroup, IconKeeper, IconWalker } from "./icons";

const ICON = { group: IconGroup, walker: IconWalker, greenkeeper: IconKeeper };

/** Hvem er foran på hullet, nærmest først (kort i høyrepanelet). */
export function EntityList({ safety }: { safety: SafetyAssessment }) {
  const t = useT();
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[18px] border border-rule bg-card">
      {safety.onHole.length === 0 ? (
        <p className="m-auto flex items-center gap-3 px-4 text-xl font-semibold text-ink-2">
          <IconCheck size={30} className="text-go" /> {t.hole.noneAhead}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-rule overflow-y-auto">
          {safety.onHole.map(({ entity, distanceMeters }) => {
            const Icon = ICON[entity.kind];
            const st = ENTITY_STYLE[entity.kind];
            return (
              <li key={entity.id} className="flex items-center gap-3 px-3.5 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: st.color, color: st.label }}>
                  <Icon size={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[20px] font-bold leading-tight text-ink">{entityListName(entity, t)}</p>
                  <p className="truncate text-base font-medium text-ink-3">{entity.inBlindSpot ? t.safety.inBlindSpot : t.safety.visible}</p>
                </div>
                <span className="tabular whitespace-nowrap text-[24px] font-extrabold text-ink">{Number.isFinite(distanceMeters) ? `${distanceMeters} m` : "–"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
