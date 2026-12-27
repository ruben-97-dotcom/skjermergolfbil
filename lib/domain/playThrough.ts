/**
 * «Spill igjennom»: spør gruppa foran om å få spille igjennom, eller by gruppa bak å gjøre det. Bare faste spørsmål og svar,
 * aldri fri tekst, og ingen får vite hvem de andre er.
 */
import type { EpochMs } from "./types";

export const PLAY_THROUGH_ANSWERS = ["now", "next", "waiting", "no"] as const;
export type PlayThroughAnswer = (typeof PLAY_THROUGH_ANSWERS)[number];
/** `ask`: vi vil forbi. `offer`: vi slipper forbi. */
export type PlayThroughKind = "ask" | "offer";
export interface PlayThrough {
  id: string;
  kind: PlayThroughKind;
  /** Hvem som startet: oss, eller den andre gruppa. */
  from: "us" | "them";
  at: EpochMs;
  answer: PlayThroughAnswer | null;
}
/** Et spørsmål ingen har svart på, gjelder ikke lenger. Svaret står like lenge. */
export const PLAY_THROUGH_MS = 5 * 60_000;
export const isLive = (p: PlayThrough | null, now: EpochMs): p is PlayThrough => !!p && now - p.at < PLAY_THROUGH_MS;
/** Et ja, uansett hvem som ga det: da skal den bakerste gruppa vente til de foran står til siden. */
export const isYes = (a: PlayThroughAnswer | null) => a === "now" || a === "next";
/** Er det vi som skal slå oss forbi? */
export const wePass = (p: PlayThrough) => (p.kind === "ask") === (p.from === "us");
