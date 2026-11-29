"use client";

import type { ReactNode } from "react";
import { unlockAudio } from "@/lib/audio/chime";
import { useKioskGuards } from "@/lib/hooks/useKioskGuards";
import { useWakeLock } from "@/lib/hooks/useWakeLock";
import { RuntimeProvider } from "@/lib/state/RuntimeProvider";

/** Rot-skall: kiosk-beskyttelse, wake lock, lyd-opplåsing og runtime. */
export function AppShell({ children }: { children: ReactNode }) {
  useWakeLock();
  useKioskGuards();
  return (
    <div className="fixed inset-0 overflow-hidden bg-forest" onPointerDown={unlockAudio}>
      <RuntimeProvider fallback={<div className="grid h-full place-items-center text-white/80">SafeGolf</div>}>{children}</RuntimeProvider>
    </div>
  );
}
