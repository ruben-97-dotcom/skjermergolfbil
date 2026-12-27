/**
 * Nødknappen. Skjermen ringer ikke og varsler ALDRI 113: den sier hva man skal gjøre, og hvor man er. Alarmen til klubben sendes bare når
 * knappen holdes inne, og inneholder hull og sted, aldri hvem det gjelder, hva som har skjedd eller fri tekst.
 */
import { distanceMeters } from "./geo";
import type { Course, EpochMs, LatLng } from "./types";

export const HOLD_MS = 2000;
export interface EmergencyAlarm {
  hole: number;
  position: LatLng | null;
}
export type AlarmState = { status: "idle" } | { status: "sending" } | { status: "failed" } | { status: "sent" | "seen" | "cancelled"; at: EpochMs };

/** Stedet slik det leses opp for 113: seks desimaler er omtrent ti centimeter, fem er en meter. */
export const readable = (p: LatLng) => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;

export function nearestDefibrillator(course: Pick<Course, "emergency">, from: LatLng | null) {
  const all = (course.emergency?.defibrillators ?? []).map((d) => ({ name: d.name, meters: from ? Math.round(distanceMeters(from, d.position)) : null }));
  return all.sort((a, b) => (a.meters ?? 0) - (b.meters ?? 0))[0] ?? null;
}
