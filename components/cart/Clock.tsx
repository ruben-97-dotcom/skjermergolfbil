"use client";

import { formatTime } from "@/lib/i18n";
import { useRuntime } from "@/lib/state/RuntimeProvider";

export function Clock({ className = "" }: { className?: string }) {
  const now = useRuntime((s) => s.now);
  return <span className={`tabular font-bold ${className}`}>{formatTime(now)}</span>;
}
