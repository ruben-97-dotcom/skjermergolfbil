"use client";

import { useEffect } from "react";

/**
 * Hindrer zoom (pinch/dobbelttrykk på iOS), kontekstmeny og pull-to-refresh.
 * CSS (globals.css) tar resten: user-select, overscroll-behavior, touch-action.
 */
export function useKioskGuards() {
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    };
    let lastTouchEnd = 0;
    const onTouchEnd = (e: TouchEvent) => {
      const now = Date.now();
      if (now - lastTouchEnd < 300) e.preventDefault();
      lastTouchEnd = now;
    };
    document.addEventListener("gesturestart", prevent);
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("touchend", onTouchEnd, { passive: false });
    return () => {
      document.removeEventListener("gesturestart", prevent);
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", onTouchEnd);
    };
  }, []);
}
