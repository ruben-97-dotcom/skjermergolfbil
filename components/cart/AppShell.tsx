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
    <div className="fixed inset-0 overflow-hidden bg-night-950" onPointerDown={unlockAudio}>
      <RuntimeProvider fallback={<div className="grid h-full place-items-center text-ink-soft">SafeGolf</div>}>{children}</RuntimeProvider>
    </div>
  );
}
