"use client";

import { assetUrl } from "@/lib/config/env";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Banens bilde over hele skjermen, med en mørk toning til venstre for teksten. */
export function CourseHero() {
  const hero = useRuntime((s) => s.course.heroImage);
  return (
    <div className="absolute inset-0 bg-forest">
      {hero && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={assetUrl(hero)} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,26,18,0.78)_0%,rgba(8,26,18,0.35)_45%,rgba(8,26,18,0.15)_100%)]" />
    </div>
  );
}
