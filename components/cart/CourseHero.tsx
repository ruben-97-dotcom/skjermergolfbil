"use client";

import type { ReactNode } from "react";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Mørkegrønn flate med banens stemningsbilde under en grønn toning. */
export function CourseHero({ children, className = "" }: { children: ReactNode; className?: string }) {
  const hero = useRuntime((s) => s.course.heroImage);
  return (
    <section className={`relative overflow-hidden bg-forest-950 text-on-dark ${className}`}>
      {hero && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,36,25,0.82)_0%,rgba(10,36,25,0.35)_45%,rgba(10,36,25,0.9)_100%)]" />
      <div className="relative flex h-full flex-col">{children}</div>
    </section>
  );
}
