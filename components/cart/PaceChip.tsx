"use client";

import type { PaceStatus } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";

export function paceLabel(p: PaceStatus, t: ReturnType<typeof useT>) {
  switch (p.state) {
    case "notStarted":
      return { text: t.pace.notStarted, tone: "neutral" as const };
    case "onTime":
      return { text: t.pace.onTime, tone: "go" as const };
    case "slightlyBehind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), tone: "wait" as const };
    case "behind":
      return { text: fmt(t.pace.behind, { n: p.deltaMinutes }), tone: "stop" as const };
    case "queued":
      return { text: t.pace.queued, tone: "neutral" as const };
  }
}

const TONE = {
  go: "bg-go-bg text-go border-go/50",
  wait: "bg-wait-bg text-wait border-wait/50",
  stop: "bg-stop-bg text-stop border-stop/60",
  neutral: "bg-night-700 text-ink border-line",
};

export function PaceChip({ pace, large = false }: { pace: PaceStatus; large?: boolean }) {
  const t = useT();
  const { text, tone } = paceLabel(pace, t);
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border-2 font-extrabold whitespace-nowrap ${TONE[tone]} ${large ? "px-6 py-3 text-3xl" : "px-4 py-1.5 text-xl"}`}>
      <span className="size-3 rounded-full bg-current" />
      {text}
    </span>
  );
}
