"use client";

import { assetUrl } from "@/lib/config/env";
import type { Hole } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";
import { IconCamera } from "./icons";

/** «Se kameraet» – flytende kort oppe til høyre, som i SafeGolf-appen. */
export function CameraWidget({ hole, online, onOpen }: { hole: Hole; online: boolean; onOpen: () => void }) {
  const t = useT();
  const src = assetUrl(hole.media?.cameraStill ?? hole.media?.poster);
  return (
    <button type="button" onClick={onOpen} className="glass absolute right-4 top-[76px] z-10 h-[158px] w-[260px] overflow-hidden rounded-[22px] p-1.5 text-left">
      <span className="relative block h-full w-full overflow-hidden rounded-[17px] bg-forest">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <span className="absolute inset-0 bg-forest/45" />
        {online && <span className="absolute left-3 top-3 size-3 rounded-full bg-stop shadow-[0_0_0_4px_rgba(198,40,40,0.25)] animate-pulse-slow" />}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white">
          <IconCamera size={34} />
          <span className="text-xl font-semibold">{t.dock.seeCamera}</span>
        </span>
      </span>
    </button>
  );
}
