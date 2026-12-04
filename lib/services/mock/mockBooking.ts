import type { Player, RentalSession } from "@/lib/domain/types";
import type { BookingService, Clock, CodeValidation } from "../types";

/**
 * Mock-booking. I demoen slipper ALLE koder inn, så ingen blir stående fast på låseskjermen:
 *   hvilken som helst kode → gyldig booking, 2 spillere (Ola og Kari), bil 7
 *   9999                   → masterkode for ansatte (ansattmodus)
 * Ekte validering (feil kode, utløpt booking, sperre etter flere forsøk) skjer i backend –
 * se SupabaseBookingService. Reglene for antall forsøk ligger i lib/domain/codeAttempts.ts.
 */
export const MOCK_CODES = { master: "9999" } as const;

const MIN = 60_000;
const players: Player[] = [
  { id: "p-ola", firstName: "Ola", lastName: "Nordmann", hcp: 18.4 },
  { id: "p-kari", firstName: "Kari", lastName: "Nordmann", hcp: 12.1 },
];
const cart = { id: "cart-7", number: 7, clubId: "demo-club" };

/** Runder opp til nærmeste halvtime – gir pene tider som «14:30». */
const roundUpHalfHour = (t: number) => Math.ceil(t / (30 * MIN)) * 30 * MIN;

export class MockBookingService implements BookingService {
  constructor(private clock: Clock) {}

  async validateCode(code: string): Promise<CodeValidation> {
    await new Promise((r) => setTimeout(r, 250)); // føles som et nettverkskall
    const now = this.clock.now();
    if (code === MOCK_CODES.master) {
      return {
        ok: true,
        session: { id: `staff-${now}`, bookingId: null, kind: "staff", cart, players: [], teeTime: now, validFrom: now, validTo: now + 12 * 60 * MIN, startedAt: null },
      };
    }
    return {
      ok: true,
      session: {
        id: `s-${now}`,
        bookingId: "b-demo",
        kind: "guest",
        cart,
        players,
        teeTime: now + 2 * MIN,
        validFrom: now - 10 * MIN,
        validTo: roundUpHalfHour(now + 4 * 60 * MIN),
        startedAt: null,
      },
    };
  }

  async endSession() {}
}
