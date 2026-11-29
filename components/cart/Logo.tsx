"use client";

import { useRouter } from "next/navigation";
import { assetUrl, env } from "@/lib/config/env";
import { useLongPress } from "@/lib/hooks/useLongPress";

/** SafeGolf-ordmerket (fra merkevaren). Langt trykk åpner demopanelet (kun i demomodus). */
export function Logo({ height = 26, tone = "dark" }: { height?: number; tone?: "dark" | "light" }) {
  const router = useRouter();
  const press = useLongPress(() => env.demoMode && router.push("/demo-panel"));
  return (
    <div {...press} role="img" aria-label="SafeGolf" className="shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={assetUrl(tone === "dark" ? "/brand/safegolf-farge.svg" : "/brand/safegolf-negativ.svg")} alt="" style={{ height }} className="pointer-events-none w-auto" draggable={false} />
    </div>
  );
}
