"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE, entityListName } from "./entityStyle";
import { IconGroup, IconKeeper, IconWalker } from "./icons";

const ICON = { group: IconGroup, walker: IconWalker, greenkeeper: IconKeeper };

/** Hvem er på hullet: «Greenkeeper på hullet, ca. 140 m unna». */
export function EntityList({ safety }: { safety: SafetyAssessment }) {
  const t = useT();
  if (safety.onHole.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2.5">
      {safety.onHole.map(({ entity, distanceMeters }) => {
        const Icon = ICON[entity.kind];
        const st = ENTITY_STYLE[entity.kind];
        return (
          <li key={entity.id} className="flex items-center gap-3 text-lg font-semibold text-ink">
            <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: st.color, color: st.label }}>
              <Icon size={19} />
            </span>
            <span className="min-w-0 flex-1 truncate">
              {fmt(t.dock.aheadLine, { who: entityListName(entity, t), m: Number.isFinite(distanceMeters) ? Math.round(distanceMeters / 10) * 10 : "–" })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
