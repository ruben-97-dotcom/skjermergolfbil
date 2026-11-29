import type { BookingService, CodeValidation } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 2 – Supabase): valider kode mot tabellen `bookings` via en
 * Edge Function (`validate-cart-code`) som også sjekker at bilnummeret
 * stemmer med denne skjermen, og oppretter en rad i `rental_sessions`.
 * Koden skal ALDRI valideres kun på klienten i produksjon.
 */
export class SupabaseBookingService implements BookingService {
  async validateCode(_code: string): Promise<CodeValidation> {
    throw new NotImplementedError("SupabaseBookingService.validateCode");
  }
  async endSession(_sessionId: string) {
    throw new NotImplementedError("SupabaseBookingService.endSession");
  }
}
