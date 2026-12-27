/** «Meld problem» fra bilen: faste valg, aldri fri tekst, og aldri hvem som melder. Kategoriene er de samme som i portalen. */
import type { EpochMs } from "./types";

export const PROBLEMS = ["starter_ikke", "batteri", "bremser", "styring", "dekk", "lyd", "skade", "skjerm", "annet"] as const;
export type CartProblem = (typeof PROBLEMS)[number];

/** Med feil på bremser eller styring skal bilen alltid stå. Da spør vi ikke om den kan kjøres. */
export function mustStop(problem: CartProblem): boolean {
  return problem === "bremser" || problem === "styring";
}

const MESSAGE_MAX_AGE_MS = 60 * 60_000;

/** En gammel melding fra klubben gjaldt dem som hadde bilen da, og vises ikke for de neste. */
export function isFreshMessage(sentAt: EpochMs, now: EpochMs): boolean {
  return Number.isFinite(sentAt) && now - sentAt < MESSAGE_MAX_AGE_MS;
}

/** Tegnene i koden fra portalen (uten dem som er lette å forveksle: I, L, O, 0 og 1). */
export const PAIRING_KEYS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PAIRING_LENGTH = 8;
