import type { Score } from "@/lib/domain/types";
import type { ScoreService } from "../types";

const key = (sessionId: string) => `safegolf:scores:${sessionId}`;

/** Lagrer score lokalt på skjermen (localStorage). Senere: Supabase + GolfBox. */
export class LocalScoreService implements ScoreService {
  async load(sessionId: string): Promise<Score[]> {
    try {
      return JSON.parse(localStorage.getItem(key(sessionId)) ?? "[]") as Score[];
    } catch {
      return [];
    }
  }

  async save(score: Score) {
    const all = (await this.load(score.sessionId)).filter((s) => !(s.playerId === score.playerId && s.holeNumber === score.holeNumber));
    all.push(score);
    try {
      localStorage.setItem(key(score.sessionId), JSON.stringify(all));
    } catch {
      /* privat modus e.l. – score lever da bare i minnet */
    }
  }
}
