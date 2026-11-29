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
  const key = "h-[clamp(72px,11vh,100px)] rounded-2xl text-[40px] font-bold tabular transition active:scale-[0.97] disabled:opacity-40";
  const digit = `${key} bg-card text-ink border border-rule shadow-[0_1px_0_#d9d2c1] active:bg-sand`;
  const aux = `${key} bg-sand text-ink-2 border border-rule active:bg-sand-strong`;
  return (
    <div className="grid w-full grid-cols-3 gap-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
        <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={digit}>
          {d}
        </button>
      ))}
      <button type="button" disabled={disabled} onClick={onClear} className={`${aux} !text-2xl`}>
        {t.lock.clear}
      </button>
      <button type="button" disabled={disabled} onClick={() => onDigit("0")} className={digit}>
        0
      </button>
      <button type="button" disabled={disabled} onClick={onBackspace} aria-label={t.lock.erase} className={`${aux} grid place-items-center`}>
        <IconBackspace size={40} />
      </button>
    </div>
  );
}
