"use client";

import { useEffect, useState } from "react";

/** Designlerretet: grensesnittet er tegnet for 1280 × 800 (8" liggende) og skaleres til skjermen. */
export const CANVAS = { width: 1280, height: 800 } as const;

export interface Canvas {
  /** Skaleringsfaktor fra lerret til skjerm. */
  scale: number;
  /** Lerretets størrelse i designpiksler (minst 1280 × 800; større på den aksen skjermen har til overs). */
  width: number;
  height: number;
}

function measure(): Canvas {
  if (typeof window === "undefined") return { scale: 1, ...CANVAS };
  const w = window.innerWidth || CANVAS.width;
  const h = window.innerHeight || CANVAS.height;
  const scale = Math.min(w / CANVAS.width, h / CANVAS.height);
  return { scale, width: w / scale, height: h / scale };
}

export function useCanvas(): Canvas {
  const [c, setC] = useState<Canvas>({ scale: 1, ...CANVAS });
  useEffect(() => {
    const on = () => setC(measure());
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return c;
}
