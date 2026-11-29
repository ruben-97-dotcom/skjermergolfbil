"use client";

import { useMemo } from "react";
import { getHole } from "@/lib/domain/course";
import { greenDistances } from "@/lib/domain/geo";
import { useRuntime } from "@/lib/state/RuntimeProvider";

/** Felles data for hullvisning og kjøremodus. */
export function useHoleData() {
  const course = useRuntime((s) => s.course);
  const holeNo = useRuntime((s) => s.round.currentHole);
  const fix = useRuntime((s) => s.fix);
  const hole = useMemo(() => getHole(course, holeNo), [course, holeNo]);
  const distances = fix ? greenDistances(fix.position, hole.green) : null;
  return { course, hole, fix, distances };
}

export function useRoundElapsed() {
  const now = useRuntime((s) => s.now);
  const startedAt = useRuntime((s) => s.pace.startedAt ?? s.session?.startedAt ?? null);
  return startedAt != null ? Math.max(0, now - startedAt) : 0;
}
