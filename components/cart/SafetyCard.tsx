"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt, joinNames } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { entityLabel } from "./entityStyle";
import { IconCheck, IconStop, IconWarn } from "./icons";

const STYLE = {
  clear: { box: "bg-go-bg border-go/70", text: "text-go", Icon: IconCheck },
  caution: { box: "bg-wait-bg border-wait/70", text: "text-wait", Icon: IconWarn },
  danger: { box: "bg-stop-bg border-stop", text: "text-stop", Icon: IconStop },
};

/** Stor SafeGolf-status: «Klar til å slå» / «Vent med å slå» + avstand til bakerste. */
export function SafetyCard({ safety, compact = false }: { safety: SafetyAssessment; compact?: boolean }) {
  const t = useT();
  const s = STYLE[safety.level];
  const title = safety.level === "clear" ? t.safety.clear : safety.level === "danger" ? t.safety.danger : t.safety.caution;
  const who = safety.onHole.map((o) => entityLabel(o.entity, t));
  const sub = safety.level === "clear" ? t.safety.clearSub : fmt(t.safety.whoAhead, { who: joinNames(who, t.safety.andJoin) });

  return (
    <div className={`flex items-center gap-4 rounded-3xl border-[3px] px-5 transition-colors duration-500 ${s.box} ${compact ? "py-3" : "py-4"}`} role="status">
      <s.Icon size={compact ? 52 : 64} className={`${s.text} shrink-0`} />
      <div className="min-w-0 flex-1">
        <p className={`font-extrabold leading-tight ${s.text} ${compact ? "text-[34px]" : "text-[clamp(30px,2.6vw,42px)]"}`}>{title}</p>
        <p className="truncate text-xl font-semibold text-ink">{sub}</p>
      </div>
      {safety.nearestMeters != null && (
        <div className="text-right">
          <p className="text-lg font-bold uppercase tracking-wide text-ink-soft">{t.safety.rear}</p>
          <p className={`tabular text-[clamp(44px,4vw,64px)] font-extrabold leading-none ${s.text}`}>
            {safety.nearestMeters}
            <span className="ml-1 text-2xl">m</span>
          </p>
        </div>
      )}
    </div>
  );
}
