"use client";

import { createContext, useContext } from "react";

/** Designlerretet: grensesnittet er tegnet for 1280 × 800 (8" liggende) og skaleres til skjermen. */
export const CANVAS = { width: 1280, height: 800 } as const;

/**
 * Størrelsen på «skjermen» appen tegner på, i ekte piksler. Settes av <ScreenRoot>: hele vinduet
 * på nettbrettet, eller skjermen i nettbrett-rammen på demosiden.
 */
export const ScreenSizeContext = createContext<{ width: number; height: number } | null>(null);

export interface Canvas {
  /** Skaleringsfaktor fra lerret til skjerm. */
  scale: number;
  /** Lerretets størrelse i designpiksler (minst 1280 × 800; større på den aksen skjermen har til overs). */
  width: number;
  height: number;
}

export function useCanvas(): Canvas {
  const screen = useContext(ScreenSizeContext);
  const w = screen?.width || CANVAS.width;
  const h = screen?.height || CANVAS.height;
  const scale = Math.min(w / CANVAS.width, h / CANVAS.height);
  return { scale, width: w / scale, height: h / scale };
}
