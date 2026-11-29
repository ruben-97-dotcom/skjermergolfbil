"use client";

import { useT } from "@/lib/i18n/useT";
import { IconBackspace } from "./icons";

/** Stort numerisk tastatur (knapper ≥ 72 px). */
export function Keypad({ onDigit, onBackspace, onClear, disabled }: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  disabled?: boolean;
}) {
  const t = useT();
  const key =
    "h-[clamp(72px,11vh,104px)] rounded-2xl text-[40px] font-bold tabular transition-colors active:scale-[0.97] disabled:opacity-40";
  return (
    <div className="grid w-full grid-cols-3 gap-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
        <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={`${key} bg-night-700 active:bg-night-600 border border-line`}>
          {d}
        </button>
      ))}
      <button type="button" disabled={disabled} onClick={onClear} className={`${key} !text-2xl bg-night-850 text-ink-soft border border-line`}>
        {t.lock.clear}
      </button>
      <button type="button" disabled={disabled} onClick={() => onDigit("0")} className={`${key} bg-night-700 active:bg-night-600 border border-line`}>
        0
      </button>
      <button type="button" disabled={disabled} onClick={onBackspace} aria-label={t.lock.erase} className={`${key} grid place-items-center bg-night-850 text-ink-soft border border-line`}>
        <IconBackspace size={40} />
      </button>
    </div>
  );
}
