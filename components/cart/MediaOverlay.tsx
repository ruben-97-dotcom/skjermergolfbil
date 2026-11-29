"use client";

import type { Hole } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { CameraTile } from "./CameraTile";

/** Kameraet i full størrelse. Lukkes med knappen eller et trykk utenfor bildet. */
export function MediaOverlay({ hole, cameraOnline, onClose }: { hole: Hole; cameraOnline: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col gap-4 bg-forest/95 p-5 animate-rise" onClick={onClose}>
      <div className="flex items-center justify-between text-white">
        <p className="display text-3xl font-semibold">{fmt(t.hole.cameraTitle, { n: hole.number })}</p>
        <button type="button" onClick={onClose} className="glass h-14 rounded-full px-8 text-xl font-semibold text-ink">
          {t.common.close}
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <CameraTile hole={hole} online={cameraOnline} large />
      </div>
    </div>
  );
}
