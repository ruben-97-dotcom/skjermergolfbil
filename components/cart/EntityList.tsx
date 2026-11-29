"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { ENTITY_STYLE } from "./entityStyle";
import { IconGroup, IconKeeper, IconWalker } from "./icons";

const ICON = { group: IconGroup, walker: IconWalker, greenkeeper: IconKeeper };

/** Hvem er på hullet: «Greenkeeper på hullet, ca. 140 m unna». */
export function EntityList({ safety }: { safety: SafetyAssessment }) {
  const t = useT();
  if (safety.onHole.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2 px-1">
      {safety.onHole.map(({ entity, distanceMeters }) => {
        const Icon = ICON[entity.kind];
        const st = ENTITY_STYLE[entity.kind];
        const who =
          entity.kind === "group"
            ? (entity.playerCount ?? 1) === 1 ? t.dock.player1 : fmt(t.dock.playersN, { n: entity.playerCount ?? 1 })
            : entity.kind === "walker" ? t.safety.walker : t.safety.greenkeeper;
        const where = entity.kind === "group" ? t.dock.inFairway : t.dock.onHole;
        return (
          <li key={entity.id} className="flex items-center gap-3 text-lg font-semibold text-ink">
            <span className="grid size-[30px] shrink-0 place-items-center rounded-full" style={{ background: st.color, color: st.label }}>
              <Icon size={18} />
            </span>
            <span className="min-w-0 flex-1 truncate">
              {who} <span className="font-medium text-ink-2">{where}</span>
            </span>
            <span className="display shrink-0 text-xl font-semibold">{Number.isFinite(distanceMeters) ? `${distanceMeters} m` : "–"}</span>
          </li>
        );
      })}
    </ul>
  );
}
