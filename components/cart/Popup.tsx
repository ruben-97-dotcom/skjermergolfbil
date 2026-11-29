"use client";

import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/useT";
import { IconX } from "./icons";

/**
 * Popup midt på skjermen, som dekker alt annet til den lukkes. Kan bare lukkes med krysset
 * (eller en knapp inni) – ikke ved å trykke utenfor. Brukes for klubbmeldinger, tilbud og dialoger.
 */
export function Popup({ children, onClose, width = 780, ring = false, label }: {
  children: ReactNode;
  /** Utelat for popuper som bare kan lukkes med en knapp inni. */
  onClose?: () => void;
  width?: number;
  /** Rød ring rundt (lynvarsel). */
  ring?: boolean;
  label?: string;
}) {
  const t = useT();
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center bg-ink/55 p-6 backdrop-blur-sm" role="alertdialog" aria-modal aria-label={label}>
      <div className={`relative max-h-full overflow-hidden rounded-[30px] bg-surface shadow-[var(--shadow-float)] animate-rise ${ring ? "ring-8 ring-stop/50" : ""}`} style={{ width }}>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.closeMessage}
            className="absolute right-4 top-4 z-10 grid size-16 place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_rgba(13,28,19,0.25)] active:scale-95"
          >
            <IconX size={34} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
