"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { Phase } from "@/lib/state/cartRuntime";
import { useRuntime } from "@/lib/state/RuntimeProvider";

const HOME: Record<Phase, string> = { locked: "/", welcome: "/welcome", staff: "/staff", round: "/hole" };
const ALLOWED: Record<Phase, string[]> = {
  locked: ["/"],
  welcome: ["/welcome"],
  staff: ["/staff"],
  round: ["/hole", "/score", "/pace", "/messages"],
};

/** Sørger for at riktig skjerm vises for fasen (f.eks. ingen hullvisning uten gyldig kode). */
export function PhaseGate({ children }: { children: ReactNode }) {
  const phase = useRuntime((s) => s.phase);
  const path = usePathname();
  const router = useRouter();
  const ok = ALLOWED[phase].includes(path);
  useEffect(() => {
    if (!ok) router.replace(HOME[phase]);
  }, [ok, phase, router]);
  return ok ? <>{children}</> : null;
}
