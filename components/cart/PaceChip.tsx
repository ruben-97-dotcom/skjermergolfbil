"use client";

import type { PaceStatus } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";

export type PaceTone = "go" | "caution" | "wait" | "neutral";

export function paceLabel(p: PaceStatus, t: ReturnType<typeof useT>): { text: string; tone: PaceTone } {
  switch (p.state) {
    case "notStarted":
      return { text: t.pace.notStarted, tone: "neutral" };
    case "onTime":
      return { text: t.pace.onTime, tone: "go" };
    case "slightlyBehind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), tone: "caution" };
    case "behind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), tone: "wait" };
    case "queued":
      return { text: t.pace.queued, tone: "neutral" };
  }
}

const TONE: Record<PaceTone, string> = {
  go: "bg-go-soft text-go",
  caution: "bg-caution-soft text-caution",
  wait: "bg-wait-soft text-wait",
  neutral: "bg-mist text-ink-2",
};

export function PaceChip({ pace, large = false }: { pace: PaceStatus; large?: boolean }) {
  const t = useT();
  const { text, tone } = paceLabel(pace, t);
  return (
    <span className={`inline-flex items-center gap-2 rounded-full font-semibold whitespace-nowrap ${TONE[tone]} ${large ? "px-5 py-2.5 text-2xl" : "px-3.5 py-1.5 text-lg"}`}>
      <span className="size-2.5 rounded-full bg-current" />
      {text}
    </span>
  );
}
