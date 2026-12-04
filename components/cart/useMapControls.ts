"use client";

import { useCallback, useEffect, useState } from "react";
import type { MapMeasurement, MapView, MapViewRequest } from "./mapTypes";

/** Hvor lenge bildet står på green etter en flyvning før det glir tilbake til oversikten. */
const HOLD_AFTER_FLIGHT_MS = 2500;

const START = {
  view: "overview" as MapView,
  request: { view: "overview", seq: 0 } as MapViewRequest,
  moved: false,
  measure: null as MapMeasurement | null,
  clearSeq: 0,
  landed: false,
};

/**
 * Tilstanden for kartet på hullskjermen: hvilken visning som står (oversikt, flyover, green ovenfra),
 * om brukeren har flyttet bildet, og målingen til punktet brukeren har trykket på.
 * Nullstilles ved hullbytte, og går tilbake til oversikten i kjøremodus.
 */
export function useMapControls(holeNumber: number, driving: boolean) {
  const [s, setS] = useState(START);
  /** Blir stående når hintet om måling har gjort jobben sin. */
  const [hasMeasured, setHasMeasured] = useState(false);

  // Nytt hull: ny modell, og alt starter på nytt.
  const [forHole, setForHole] = useState(holeNumber);
  if (forHole !== holeNumber) {
    setForHole(holeNumber);
    setS(START);
  }

  const show = useCallback((view: MapView) => {
    setS((p) => ({ ...p, view, moved: false, landed: false, request: { view, seq: p.request.seq + 1 } }));
  }, []);

  // I kjøremodus er det oversikten som gjelder.
  if (driving && s.view !== "overview") show("overview");

  const onUserMoved = useCallback(() => setS((p) => (p.moved ? p : { ...p, moved: true })), []);
  const onMeasure = useCallback((measure: MapMeasurement | null) => {
    setS((p) => ({ ...p, measure }));
    if (measure) setHasMeasured(true);
  }, []);
  const clearMeasure = useCallback(() => setS((p) => ({ ...p, measure: null, clearSeq: p.clearSeq + 1 })), []);
  const onFlyoverEnd = useCallback((aborted: boolean) => {
    // Avbrutt: bildet er brukerens, og «Sentrer» tar det tilbake. Ferdig: stå litt på green først.
    setS((p) => (p.view !== "flyover" ? p : aborted ? { ...p, view: "overview", moved: true } : { ...p, landed: true }));
  }, []);

  useEffect(() => {
    if (s.view !== "flyover" || !s.landed) return;
    const timer = setTimeout(() => show("overview"), HOLD_AFTER_FLIGHT_MS);
    return () => clearTimeout(timer);
  }, [s.view, s.landed, show]);

  return { view: s.view, request: s.request, moved: s.moved, measure: s.measure, clearSeq: s.clearSeq, hasMeasured, show, clearMeasure, onUserMoved, onMeasure, onFlyoverEnd };
}
