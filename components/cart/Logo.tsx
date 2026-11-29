"use client";

import { useRouter } from "next/navigation";
import { env } from "@/lib/config/env";
import { useLongPress } from "@/lib/hooks/useLongPress";

/** SafeGolf-ordmerke. Langt trykk åpner demopanelet (kun i demomodus). */
export function Logo({ size = "md", tone = "light" }: { size?: "md" | "lg"; tone?: "light" | "dark" }) {
  const router = useRouter();
  const press = useLongPress(() => env.demoMode && router.push("/demo-panel"));
  const h = size === "lg" ? 52 : 30;
  return (
    <div {...press} className="flex items-center gap-2.5" role="img" aria-label="SafeGolf">
      <svg width={h * 0.78} height={h} viewBox="0 0 40 50" aria-hidden>
        <path d="M20 2 37 8v14c0 12-7.5 20-17 25C10.5 42 3 34 3 22V8Z" fill={tone === "light" ? "#14422f" : "#0a2419"} stroke="#3bd57f" strokeWidth="2.5" />
        <circle cx="20" cy="15" r="4.2" fill="#ff5a4f" />
        <circle cx="20" cy="25" r="4.2" fill="#ffc23d" />
        <circle cx="20" cy="35" r="4.2" fill="#3bd57f" />
      </svg>
      <span className={`font-extrabold tracking-[-0.03em] ${tone === "light" ? "text-on-dark" : "text-ink"} ${size === "lg" ? "text-[44px]" : "text-[26px]"}`}>SafeGolf</span>
    </div>
  );
}
