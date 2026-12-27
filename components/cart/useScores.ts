"use client";

import { useCallback, useEffect, useState } from "react";
import type { Score } from "@/lib/domain/types";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

export function useScores() {
  const rt = useCartRuntime();
  const sessionId = useRuntime((s) => s.session?.id ?? null);
  const [scores, setScores] = useState<Score[]>([]);

  useEffect(() => {
    if (sessionId) void rt.services.scores.load(sessionId).then(setScores);
  }, [rt, sessionId]);

  const setStrokes = useCallback(
    (playerId: string, holeNumber: number, strokes: number) => {
      if (!sessionId) return;
      const score = { sessionId, playerId, holeNumber, strokes };
      setScores((prev) => [...prev.filter((s) => !(s.playerId === playerId && s.holeNumber === holeNumber)), score]);
      void rt.services.scores.save(score);
      rt.confirmScore(playerId, false);
    },
    [rt, sessionId],
  );

  return { scores, setStrokes };
}
