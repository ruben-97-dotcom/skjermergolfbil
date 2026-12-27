"use client";

import { useEffect } from "react";
import { env } from "@/lib/config/env";
import type { Course } from "@/lib/domain/types";
import { MODEL_FILES } from "@/components/game3d/load";

/** Sidene i appen, så den kan bytte side og starte på nytt uten dekning. */
export const APP_PAGES = ["/", "/welcome", "/hole", "/score", "/pace", "/messages", "/staff"];

/** Filene banen trenger på nettbrettet: 3D-modeller og bilder (ikke film). */
export function courseAssets(course: Course): string[] {
  const urls = new Set<string>();
  if (course.heroImage) urls.add(course.heroImage);
  if (course.turnOrder?.image) urls.add(course.turnOrder.image);
  // Hele banen i 3D: hentes én gang, så kartet virker uten dekning.
  if (course.model3d) for (const f of MODEL_FILES) urls.add(`/courses/${course.model3d.id}/bane3d/${f}`);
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
        if (cancelled) return;
        reg.active?.postMessage({ type: "safegolf:precache", urls: courseAssets(course), pages: APP_PAGES });
        // 3D-motoren lastes ellers først når kartet vises. Da kan dekningen være borte.
        if (course.model3d) await import("@/components/game3d/scene");
      } catch (e) {
        console.warn("Lagring på nettbrettet er ikke tilgjengelig", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [course]);
}
