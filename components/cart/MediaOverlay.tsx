"use client";

import type { Hole } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { CameraTile } from "./CameraTile";

/** Fullskjerm for kamera eller 3D-flyover (klubbens film av hullet). Lukkes med knappen eller trykk på bakgrunnen. */
export function MediaOverlay({ kind, hole, cameraOnline, onClose }: { kind: "camera" | "flyover"; hole: Hole; cameraOnline: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <div className="absolute inset-0 z-30 flex flex-col gap-4 bg-forest-950/95 p-5 animate-rise" onClick={onClose}>
      <div className="flex items-center justify-between text-on-dark">
        <p className="text-3xl font-extrabold">{kind === "camera" ? fmt(t.hole.cameraTitle, { n: hole.number }) : fmt(t.hole.flyover, { n: hole.number })}</p>
        <button type="button" onClick={onClose} className="h-16 rounded-2xl bg-brand px-10 text-2xl font-extrabold text-forest-950">
          {t.common.close}
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl" onClick={(e) => e.stopPropagation()}>
        {kind === "camera" ? (
          <CameraTile hole={hole} online={cameraOnline} large />
        ) : (
          <video
            src={hole.media?.flyoverVideo ?? undefined}
            poster={hole.media?.poster ?? undefined}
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
