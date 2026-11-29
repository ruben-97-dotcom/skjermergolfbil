import type { Player, RentalSession } from "@/lib/domain/types";
import type { BookingService, Clock, CodeValidation } from "../types";

/**
 * Mock-booking. Testkoder:
 *   1234 → gyldig, 2 spillere (Ola og Kari), bil 7
 *   0000 → utløpt
 *   9999 → masterkode for ansatte
 */
export const MOCK_CODES = { valid: "1234", expired: "0000", master: "9999" } as const;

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
    if (code === MOCK_CODES.valid) {
      return {
        ok: true,
        session: {
          id: `s-${now}`,
          bookingId: "b-1234",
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
    if (code === MOCK_CODES.master) {
      return {
        ok: true,
        session: { id: `staff-${now}`, bookingId: null, kind: "staff", cart, players: [], teeTime: now, validFrom: now, validTo: now + 12 * 60 * MIN, startedAt: null },
      };
    }
    if (code === MOCK_CODES.expired) return { ok: false, reason: "expired" };
    return { ok: false, reason: "invalid" };
  }

  async endSession() {}
}
