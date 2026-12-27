"use client";

import { createContext, useContext } from "react";

/** Handlinger rammen for runden (layout) tilbyr fanene, f.eks. å åpne kameraet i full størrelse. */
export interface RoundUi {
  openCamera: () => void;
  /** Der popuper fra panelet tegnes. Panelet klipper og har uskarphet, så de kan ikke ligge inne i det. */
  popupRoot: HTMLElement | null;
}

export const RoundUiContext = createContext<RoundUi>({ openCamera: () => {}, popupRoot: null });

export function useRoundUi(): RoundUi {
  return useContext(RoundUiContext);
}

export const usePopupRoot = () => useContext(RoundUiContext).popupRoot;
