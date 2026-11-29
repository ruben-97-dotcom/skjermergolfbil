"use client";

import type { PaceStatus } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";

export type PaceTone = "go" | "caution" | "wait" | "neutral";

export function paceLabel(p: PaceStatus, t: ReturnType<typeof useT>): { text: string; short: string; tone: PaceTone } {
  switch (p.state) {
    case "notStarted":
      return { text: t.pace.notStarted, short: "–", tone: "neutral" };
    case "onTime":
      return { text: t.pace.onTime, short: t.pace.onTime, tone: "go" };
    case "slightlyBehind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), short: `+${p.deltaMinutes} min`, tone: "caution" };
    case "behind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), short: `+${p.deltaMinutes} min`, tone: "wait" };
    case "queued":
      return { text: t.pace.queued, short: t.pace.queued, tone: "neutral" };
  }
}

const LIGHT: Record<PaceTone, string> = {
  go: "bg-go-soft text-go border-go/40",
  caution: "bg-caution-soft text-caution border-caution/40",
  wait: "bg-wait-soft text-wait border-wait/50",
  neutral: "bg-sand text-ink-2 border-rule",
};

/** Farge for tempo-tekst på mørk grønn bakgrunn. */
export const ON_DARK: Record<PaceTone, string> = {
  go: "text-brand",
  caution: "text-[#ffd25e]",
  wait: "text-[#ffa25c]",
  neutral: "text-on-dark",
};

export function PaceChip({ pace, large = false }: { pace: PaceStatus; large?: boolean }) {
  const t = useT();
  const { text, tone } = paceLabel(pace, t);
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border font-bold whitespace-nowrap ${LIGHT[tone]} ${large ? "px-6 py-2.5 text-3xl" : "px-4 py-1.5 text-xl"}`}>
      <span className="size-2.5 rounded-full bg-current" />
      {text}
    </span>
  );
}
