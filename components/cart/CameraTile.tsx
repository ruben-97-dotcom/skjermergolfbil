"use client";

import { assetUrl } from "@/lib/config/env";
import type { Hole } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { IconCamera } from "./icons";

/**
 * Kamerarute for blindhull. Viser foreløpig klubbens stillbilde av hullet (hole.media.cameraStill).
 * TODO(fase 3): bytt til bilde/strøm fra SafeGolf-kameraet (hole.cameraId), f.eks. signert snapshot hvert 2. sekund.
 */
export function CameraTile({ hole, online, large = false, onClick }: { hole: Hole; online: boolean; large?: boolean; onClick?: () => void }) {
  const t = useT();
  const src = assetUrl(hole.media?.cameraStill ?? hole.media?.poster) ?? null;
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="relative block h-full w-full overflow-hidden rounded-[18px] bg-forest-2 text-left">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-white/80">
          <IconCamera size={48} />
        </div>
      )}
      {online && (
        <span className={`absolute left-3 top-3 flex items-center gap-1.5 rounded-md bg-stop px-2 py-0.5 font-extrabold uppercase text-white ${large ? "text-xl" : "text-sm"}`}>
          <span className="size-2 rounded-full bg-white animate-pulse-slow" />
          {t.hole.live}
        </span>
      )}
      {!large && (
        <p className={`absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(8,26,18,0.85),rgba(8,26,18,0))] px-3 pb-2 pt-6 font-semibold text-white ${large ? "text-2xl" : "text-base"}`}>
        {fmt(t.hole.cameraTitle, { n: hole.number })}
      </p>
      )}
    </button>
  );
}
