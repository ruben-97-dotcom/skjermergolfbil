"use client";

import type { ReactNode } from "react";
import { DeviceFrame } from "@/components/demo/DeviceFrame";
import { unlockAudio } from "@/lib/audio/chime";
import { env } from "@/lib/config/env";
import { useKioskGuards } from "@/lib/hooks/useKioskGuards";
import { useOfflineCache } from "@/lib/hooks/useOfflineCache";
import { useWakeLock } from "@/lib/hooks/useWakeLock";
import { getDefaultCourse } from "@/lib/services";
import { RuntimeProvider } from "@/lib/state/RuntimeProvider";
import { ScreenRoot } from "./ScreenRoot";

/**
 * Rot-skall: kiosk-beskyttelse, wake lock, lyd-opplåsing, lagring på nettbrettet og runtime. På nettbrettet fyller appen hele vinduet.
 * Med NEXT_PUBLIC_DEMO_FRAME=true (demosiden) vises den i stedet på en nettbrettskjerm i en golfbil.
 */
const course = getDefaultCourse();

export function AppShell({ children }: { children: ReactNode }) {
  useWakeLock();
  useKioskGuards();
  useOfflineCache(course);
  const screen = (
    <ScreenRoot onPointerDown={unlockAudio}>
      <RuntimeProvider fallback={<div className="grid h-full place-items-center text-white/80">SafeGolf</div>}>{children}</RuntimeProvider>
    </ScreenRoot>
  );
  if (env.demoMode && env.demoFrame) return <DeviceFrame>{screen}</DeviceFrame>;
  return <div className="fixed inset-0 overflow-hidden">{screen}</div>;
}
