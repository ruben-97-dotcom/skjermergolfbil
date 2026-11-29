"use client";

import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBattery } from "./icons";

export function Battery({ big = false }: { big?: boolean }) {
  const level = useRuntime((s) => s.battery);
  if (level == null) return null;
  const color = level <= 15 ? "text-stop" : level <= 30 ? "text-wait" : "text-go";
  return (
    <span className={`flex items-center gap-2 font-bold tabular ${big ? "text-4xl" : "text-xl"}`}>
      <IconBattery size={big ? 48 : 30} level={level} className={color} />
      {level}%
    </span>
  );
}
