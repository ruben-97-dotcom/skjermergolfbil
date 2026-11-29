"use client";

import type { Hole } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { IconCamera } from "./icons";

/**
 * Kamerarute for blindhull. TODO(fase 3): vis stillbilde/strøm fra SafeGolf-kameraet
 * (hole.cameraId) – f.eks. et signert JPEG-snapshot fra Supabase Storage hvert 2. sekund.
 */
export function CameraTile({ hole, online }: { hole: Hole; online: boolean }) {
  const t = useT();
  return (
    <div className="relative flex h-full min-h-[120px] flex-col justify-end overflow-hidden rounded-2xl border border-line bg-[linear-gradient(180deg,#1b3b2c_0%,#2b6b45_55%,#3d8a57_100%)]">
      <div className="absolute inset-x-0 top-[38%] h-[2px] bg-ink/20" />
      <div className="absolute inset-0 grid place-items-center text-ink/70">
        <IconCamera size={44} />
      </div>
      {online && (
        <span className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-stop px-2 py-0.5 text-base font-extrabold uppercase text-ink">
          <span className="size-2.5 rounded-full bg-ink animate-pulse-slow" />
          {t.hole.live}
        </span>
      )}
      <p className="relative bg-night-950/75 px-3 py-1.5 text-base font-bold">{fmt(t.hole.cameraTitle, { n: hole.number })}</p>
    </div>
  );
}
