"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScreenSizeContext } from "@/lib/hooks/useCanvas";

/**
 * Flaten appen tegner på. Fyller forelderen (hele vinduet, eller skjermen i demorammen), måler seg selv
 * og gir størrelsen videre til useCanvas(), så grensesnittet skaleres etter skjermen – ikke etter vinduet.
 */
export function ScreenRoot({ children, onPointerDown }: { children: ReactNode; onPointerDown?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-forest" onPointerDown={onPointerDown}>
      <ScreenSizeContext.Provider value={size}>{children}</ScreenSizeContext.Provider>
    </div>
  );
}
