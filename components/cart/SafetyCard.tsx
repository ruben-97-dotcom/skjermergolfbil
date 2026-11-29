"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt, joinNames } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { entityLabel } from "./entityStyle";
import { IconCheck, IconStop, IconWarn } from "./icons";

const STYLE = {
  clear: { box: "bg-go-soft border-go/45", icon: "text-go", Icon: IconCheck },
  caution: { box: "bg-caution-soft border-caution/50", icon: "text-caution", Icon: IconWarn },
  danger: { box: "bg-wait-soft border-wait/70", icon: "text-wait", Icon: IconStop },
};

/** SafeGolf-status: «Vent med å slå – Greenkeeper og 3 spillere foran – Bakerste 140 m». */
export function SafetyCard({ safety, size = "md" }: { safety: SafetyAssessment; size?: "md" | "lg" }) {
  const t = useT();
  const s = STYLE[safety.level];
  const title = safety.level === "clear" ? t.safety.clear : safety.level === "danger" ? t.safety.danger : t.safety.caution;
  const who = safety.onHole.map((o) => entityLabel(o.entity, t));
  const sub = safety.level === "clear" ? t.safety.clearSub : fmt(t.safety.whoAhead, { who: joinNames(who, t.safety.andJoin) });
  const lg = size === "lg";

  return (
    <div className={`flex items-center gap-4 rounded-[22px] border-2 px-5 transition-colors duration-500 ${s.box} ${lg ? "py-5" : "py-3.5"}`} role="status">
      <s.Icon size={lg ? 72 : 56} className={`${s.icon} shrink-0`} />
      <div className="min-w-0 flex-1">
        <p className={`font-extrabold leading-[1.05] tracking-[-0.02em] text-ink ${lg ? "text-[52px]" : "text-[clamp(30px,2.6vw,40px)]"}`}>{title}</p>
        <p className={`truncate font-semibold text-ink-2 ${lg ? "text-2xl" : "text-xl"}`}>{sub}</p>
      </div>
      {safety.nearestMeters != null && (
        <div className="shrink-0 text-right">
          <p className="text-lg font-semibold text-ink-2">{t.safety.rear}</p>
          <p className={`tabular font-extrabold leading-none tracking-[-0.03em] text-ink ${lg ? "text-[88px]" : "text-[clamp(56px,5vw,72px)]"}`}>
            {safety.nearestMeters}
            <span className="ml-1 text-[0.4em] font-bold">m</span>
          </p>
        </div>
      )}
    </div>
  );
}
