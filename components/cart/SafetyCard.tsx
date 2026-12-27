"use client";

import type { SafetyAssessment } from "@/lib/domain/safety";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconCheck, IconStop, IconWarn } from "./icons";

const STYLE = {
  clear: { box: "bg-go-soft border-go/30", mark: "text-go", word: "text-go", Icon: IconCheck },
  caution: { box: "bg-caution-soft border-caution/30", mark: "text-caution", word: "text-caution", Icon: IconWarn },
  danger: { box: "bg-wait-soft border-wait-mark/40", mark: "text-wait-mark", word: "text-wait", Icon: IconStop },
};

/** SafeGolf-svaret på én linje, der det ikke er plass til hele kortet (slagsimulatoren). */
export function SafetyLine({ safety }: { safety: SafetyAssessment }) {
  const t = useT();
  const s = STYLE[safety.level];
  return (
    <p className={`display flex items-center gap-2.5 whitespace-nowrap rounded-2xl border px-4 py-2 text-xl font-bold ${s.box} ${s.word}`} role="status">
      <s.Icon size={24} className={`${s.mark} shrink-0`} />
      {t.safety[safety.level]}
      {safety.nearestMeters != null && <span className="ml-auto text-ink">{fmt(t.hole.meters, { m: safety.nearestMeters })}</span>}
    </p>
  );
}

/** SafeGolf-svaret, slik appen viser det: «Vent med å slå · 4 spillere innenfor 250 m · Bakerste 148 m». */
export function SafetyCard({ safety, size = "md" }: { safety: SafetyAssessment; size?: "md" | "lg" }) {
  const t = useT();
  const reach = useRuntime((r) => r.reach);
  const s = STYLE[safety.level];
  const title = safety.level === "clear" ? t.safety.clear : safety.level === "danger" ? t.safety.danger : t.safety.caution;
  const players = safety.onHole.filter((o) => o.entity.kind === "group").reduce((n, g) => n + (g.entity.playerCount ?? 1), 0);
  const others = safety.onHole.filter((o) => o.entity.kind !== "group").length;
  const count = players + others;
  const sub =
    safety.level === "clear"
      ? fmt(t.dock.noneWithin, { m: reach })
      : fmt(t.dock.within, { n: players > 0 && others === 0 ? (players === 1 ? t.dock.player1 : fmt(t.dock.playersN, { n: players })) : fmt(t.dock.peopleN, { n: count }), m: reach });
  const lg = size === "lg";
  return (
    <div className={`rounded-[22px] border ${s.box}`} role="status">
      <div className={`flex items-end gap-3 ${lg ? "px-6 pb-5 pt-5" : "px-[18px] pb-3.5 pt-4"}`}>
        <div className="min-w-0 flex-1">
          <p className={`display flex items-center gap-2.5 whitespace-nowrap font-bold ${s.word} ${lg ? "text-[40px]" : "text-[26px]"}`}>
            <s.Icon size={lg ? 42 : 28} className={`${s.mark} shrink-0`} />
            {title}
          </p>
          <p className={`mt-1.5 font-medium leading-snug text-ink-2 ${lg ? "text-2xl" : "text-lg"}`}>{sub}</p>
        </div>
        {safety.nearestMeters != null && (
          <div className="shrink-0 text-right">
            <p className={`font-semibold text-ink-2 ${lg ? "text-xl" : "text-base"}`}>{t.safety.rear}</p>
            <p className={`display font-bold leading-[0.95] text-ink ${lg ? "text-[84px]" : "text-[56px]"}`}>
              {safety.nearestMeters}
              <span className="ml-1 text-[0.4em] font-semibold">m</span>
            </p>
          </div>
        )}
      </div>
      {safety.level !== "clear" && safety.nearestMeters != null && (
        <p className={`border-t border-current/15 font-semibold ${s.word} ${lg ? "px-6 py-3.5 text-xl" : "px-[18px] py-2.5 text-[17px]"}`}>{fmt(t.dock.orStop, { m: safety.nearestMeters })}</p>
      )}
    </div>
  );
}
