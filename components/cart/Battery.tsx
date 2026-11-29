"use client";

import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBattery } from "./icons";

export function Battery({ big = false, tone = "light" }: { big?: boolean; tone?: "light" | "dark" }) {
  const level = useRuntime((s) => s.battery);
  if (level == null) return null;
  const color = level <= 15 ? "text-stop" : level <= 30 ? "text-caution" : tone === "light" ? "text-brand" : "text-go";
  return (
    <span className={`flex items-center gap-2 font-bold tabular ${big ? "text-4xl" : "text-xl"} ${tone === "light" ? "text-on-dark" : "text-ink"}`}>
      <IconBattery size={big ? 48 : 30} level={level} className={color} />
      {level}%
    </span>
  );
}
