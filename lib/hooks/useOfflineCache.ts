"use client";

import { useEffect } from "react";
import { env } from "@/lib/config/env";
import type { Course } from "@/lib/domain/types";

/** Filene banen trenger på nettbrettet: 3D-modeller og bilder (ikke film). */
export function courseAssets(course: Course): string[] {
  const urls = new Set<string>();
  if (course.heroImage) urls.add(course.heroImage);
  if (course.turnOrder?.image) urls.add(course.turnOrder.image);
  for (const h of course.holes) {
    if (h.model3d) urls.add(h.model3d.url);
    if (h.media?.cameraStill) urls.add(h.media.cameraStill);
    if (h.media?.poster) urls.add(h.media.poster);
  }
  return [...urls].filter((u) => u.startsWith("/"));
}

/**
 * Lagrer appen og banens 3D-modeller på nettbrettet (public/sw.js), så de ikke lastes ned over mobilnettet
 * hver gang. Bare i produksjonsbygg – i utvikling ville lagringen skjult endringer. Den statiske demosiden
 * har alt innebygd og trenger det ikke.
 */
export function useOfflineCache(course: Course) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || env.assetBase !== "") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    void (async () => {
      try {
        await navigator.serviceWorker.register("/sw.js");
        const reg = await navigator.serviceWorker.ready;
        if (!cancelled) reg.active?.postMessage({ type: "safegolf:precache", urls: courseAssets(course) });
      } catch (e) {
        console.warn("Lagring på nettbrettet er ikke tilgjengelig", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [course]);
}
