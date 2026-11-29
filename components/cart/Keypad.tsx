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
  const key = "display h-[clamp(72px,10.5vh,96px)] rounded-[20px] text-[38px] font-semibold transition active:scale-[0.97] disabled:opacity-40";
  const digit = `${key} bg-mist text-ink active:bg-mist-2`;
  const aux = `${key} text-ink-2 active:bg-mist`;
  return (
    <div className="grid w-full grid-cols-3 gap-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
        <button key={d} type="button" disabled={disabled} onClick={() => onDigit(d)} className={digit}>
          {d}
        </button>
      ))}
      <button type="button" disabled={disabled} onClick={onClear} className={`${aux} !font-sans !text-xl`}>
        {t.lock.clear}
      </button>
      <button type="button" disabled={disabled} onClick={() => onDigit("0")} className={digit}>
        0
      </button>
      <button type="button" disabled={disabled} onClick={onBackspace} aria-label={t.lock.erase} className={`${aux} grid place-items-center`}>
        <IconBackspace size={36} />
      </button>
    </div>
  );
}
