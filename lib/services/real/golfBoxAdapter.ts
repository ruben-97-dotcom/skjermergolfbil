import type { RentalSession, Score } from "@/lib/domain/types";
import type { ScoreSubmissionAdapter } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 5 – GolfBox): send score til GolfBox via NGF sitt API.
 *  - Krever avtale/API-nøkkel fra NGF og spillerens GolfBox-ID (kobles i bookingen).
 *  - Bør gå via backend (Supabase Edge Function), aldri med nøkkel på skjermen.
 *  - Spilleren må bekrefte/attestere scorekortet før innsending.
 */
export class GolfBoxScoreAdapter implements ScoreSubmissionAdapter {
  readonly available = false;
  async submit(_session: RentalSession, _scores: Score[]) {
    throw new NotImplementedError("GolfBoxScoreAdapter.submit");
  }
}
