"use client";

import type { ReactNode } from "react";
import { useCanvas } from "@/lib/hooks/useCanvas";

/**
 * Skalerer innholdet fra designlerretet (1280 × 800) til skjermen. Bruk designpiksler inni –
 * ikke vw/vh. Med `passThrough` slipper trykk gjennom til det som ligger bak (kartet);
 * barn som skal ta imot trykk må da ha `pointer-events-auto`.
 */
export function Scaled({ children, passThrough = false, className = "" }: { children: ReactNode; passThrough?: boolean; className?: string }) {
  const { scale, width, height } = useCanvas();
  return (
    <div
      className={`absolute left-0 top-0 origin-top-left ${passThrough ? "pointer-events-none" : ""} ${className}`}
      style={{ width, height, transform: `scale(${scale})` }}
    >
      {children}
    </div>
  );
}
