"use client";

import { createContext, useContext } from "react";

/** Handlinger rammen for runden (layout) tilbyr fanene, f.eks. å åpne kameraet i full størrelse. */
export interface RoundUi {
  openCamera: () => void;
}

export const RoundUiContext = createContext<RoundUi>({ openCamera: () => {} });

export function useRoundUi(): RoundUi {
  return useContext(RoundUiContext);
}
