"use client";

import { useEffect } from "react";

/** Holder skjermen våken (Screen Wake Lock API). Ber om lås på nytt når appen blir synlig igjen. */
export function useWakeLock() {
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request(type: "screen"): Promise<WakeLockSentinel> } };
    if (!nav.wakeLock) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        if (document.visibilityState === "visible" && !cancelled) sentinel = await nav.wakeLock!.request("screen");
      } catch {
        /* f.eks. lavt batteri eller ikke tillatt – prøv igjen ved neste berøring */
      }
    };
    const onVisible = () => void request();
    void request();
    document.addEventListener("visibilitychange", onVisible);
    // iOS krever ofte brukergest før wake lock gis.
    document.addEventListener("pointerdown", onVisible, { once: true });
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release().catch(() => {});
    };
  }, []);
}
