"use client";

import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBattery } from "./icons";

export function Battery({ big = false, tone = "dark" }: { big?: boolean; tone?: "dark" | "light" }) {
  const level = useRuntime((s) => s.battery);
  if (level == null) return null;
  const icon = level <= 15 ? "text-stop" : level <= 30 ? "text-caution" : tone === "dark" ? "text-ink" : "text-white";
  return (
    <span className={`flex items-center gap-1.5 font-semibold tabular ${big ? "text-3xl" : "text-lg"} ${tone === "dark" ? "text-ink" : "text-white"}`}>
      <IconBattery size={big ? 40 : 26} level={level} className={icon} />
      {level}%
    </span>
  );
}
