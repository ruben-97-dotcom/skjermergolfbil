"use client";

import { useRouter } from "next/navigation";
import { env } from "@/lib/config/env";
import { useLongPress } from "@/lib/hooks/useLongPress";

/** SafeGolf-logo. Langt trykk åpner demopanelet (kun i demomodus). */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const router = useRouter();
  const press = useLongPress(() => env.demoMode && router.push("/demo-panel"));
  const h = size === "lg" ? 56 : 34;
  return (
    <div {...press} className="flex items-center gap-3" role="img" aria-label="SafeGolf">
      <svg width={h * 0.8} height={h} viewBox="0 0 40 50" aria-hidden>
        <path d="M20 2 37 8v14c0 12-7.5 20-17 25C10.5 42 3 34 3 22V8Z" fill="#0f5b3a" stroke="#3ddc84" strokeWidth="2.5" />
        <circle cx="20" cy="15" r="4.2" fill="#ff4d4d" />
        <circle cx="20" cy="25" r="4.2" fill="#ffc928" />
        <circle cx="20" cy="35" r="4.2" fill="#34d27a" />
      </svg>
      <span className={`font-extrabold tracking-tight ${size === "lg" ? "text-5xl" : "text-[28px]"}`}>
        Safe<span className="text-brand">Golf</span>
      </span>
    </div>
  );
}
