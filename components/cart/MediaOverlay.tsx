"use client";

import { assetUrl } from "@/lib/config/env";
import type { Hole } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { CameraTile } from "./CameraTile";

/** Fullskjerm for kamera eller 3D-flyover (klubbens film av hullet). Lukkes med knappen eller trykk på bakgrunnen. */
export function MediaOverlay({ kind, hole, cameraOnline, onClose }: { kind: "camera" | "flyover"; hole: Hole; cameraOnline: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col gap-4 bg-forest/95 p-5 animate-rise" onClick={onClose}>
      <div className="flex items-center justify-between text-white">
        <p className="display text-3xl font-semibold">{kind === "camera" ? fmt(t.hole.cameraTitle, { n: hole.number }) : fmt(t.hole.flyover, { n: hole.number })}</p>
        <button type="button" onClick={onClose} className="glass h-14 rounded-full px-8 text-xl font-semibold text-ink">
          {t.common.close}
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
        {kind === "camera" ? (
          <CameraTile hole={hole} online={cameraOnline} large />
        ) : (
          <video
            src={assetUrl(hole.media?.flyoverVideo)}
            poster={assetUrl(hole.media?.poster)}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full bg-black object-cover"
          />
        )}
      </div>
    </div>
  );
}
