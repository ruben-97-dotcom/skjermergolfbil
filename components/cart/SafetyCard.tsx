"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { IconCheck, IconStop, IconWarn } from "./icons";

const REACH = 250;
const STYLE = {
  clear: { box: "bg-go-soft border-go/35", mark: "text-go", word: "text-go", Icon: IconCheck },
  caution: { box: "bg-caution-soft border-caution/35", mark: "text-caution", word: "text-caution", Icon: IconWarn },
  danger: { box: "bg-wait-soft border-wait-mark/45", mark: "text-wait-mark", word: "text-wait", Icon: IconStop },
};

/** SafeGolf-svaret, slik appen viser det: «Vent med å slå · 1 spiller innenfor 250 m · Bakerste 210 m». */
export function SafetyCard({ safety, size = "md" }: { safety: SafetyAssessment; size?: "md" | "lg" }) {
  const t = useT();
  const s = STYLE[safety.level];
  const title = safety.level === "clear" ? t.safety.clear : safety.level === "danger" ? t.safety.danger : t.safety.caution;
  const groups = safety.onHole.filter((o) => o.entity.kind === "group");
  const players = groups.reduce((n, g) => n + (g.entity.playerCount ?? 1), 0);
  const within = safety.onHole.filter((o) => o.distanceMeters <= REACH).length;
  const sub =
    safety.level === "clear"
      ? fmt(t.dock.noneWithin, { m: REACH })
      : fmt(t.dock.within, { n: players === 1 ? t.dock.player1 : fmt(t.dock.playersN, { n: players || within }), m: REACH });
  const lg = size === "lg";
  return (
    <div className={`rounded-[24px] border-2 ${s.box}`} role="status">
      <div className={`flex items-center gap-4 px-5 ${lg ? "py-5" : "py-4"}`}>
        <s.Icon size={lg ? 56 : 40} className={`${s.mark} shrink-0`} />
        <div className="min-w-0 flex-1">
          <p className={`display font-bold leading-[1.05] ${s.word} ${lg ? "text-[42px]" : "text-[clamp(24px,2.3vw,32px)]"}`}>{title}</p>
          <p className="mt-0.5 text-lg font-medium leading-snug text-ink-2">{sub}</p>
        </div>
        {safety.nearestMeters != null && (
          <div className="shrink-0 text-right">
            <p className="text-base font-semibold text-ink-2">{t.safety.rear}</p>
            <p className={`display font-bold leading-none text-ink ${lg ? "text-[80px]" : "text-[clamp(48px,4.6vw,64px)]"}`}>
              {safety.nearestMeters}
              <span className="ml-1 text-[0.36em] font-semibold">m</span>
            </p>
          </div>
        )}
      </div>
      {safety.level !== "clear" && safety.nearestMeters != null && (
        <p className={`border-t px-5 py-3 text-lg font-semibold ${s.word} border-current/15`}>{fmt(t.dock.orStop, { m: safety.nearestMeters })}</p>
      )}
    </div>
  );
}
