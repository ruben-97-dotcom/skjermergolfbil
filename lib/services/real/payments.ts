import type { Payment, PaymentMethod, RentalSession } from "@/lib/domain/types";
import type { PaymentOptions, PaymentService } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 2–3): ekte betaling på skjermen. Alt som har med nøkler og beløp å gjøre skal ligge i backend –
 * nettbrettet starter bare betalingen og venter på svar.
 *  - Vipps: ePayment API fra backend. Backend oppretter betalingen (reserve), nettbrettet viser QR-koden
 *    (eller sender forespørsel til kundens mobilnummer) og venter på status via realtime/polling.
 *    `capture` når bestillingen er registrert, `cancel` hvis ikke.
 *  - Kort: en nettside kan ikke lese kort kontaktløst selv. Velg én av disse sammen med klubben:
 *      a) kortleser ved skjermen (betalingsleverandørens terminal, styrt fra backend),
 *      b) «Tap to Pay» på nettbrettet – krever leverandørens SDK i en native app rundt nettsiden,
 *      c) leverandørens betalingsside (kunden taster kortnummer, eller Apple Pay / Google Pay).
 *    Kortdata skal aldri innom denne appen.
 *  - Beløpet regnes ut i backend fra klubbens prisliste – ikke stol på beløpet fra nettbrettet.
 */
export class BackendPaymentService implements PaymentService {
  async reserve(_session: RentalSession, _amountNok: number, _method: PaymentMethod, _opts?: PaymentOptions): Promise<Payment> {
    throw new NotImplementedError("BackendPaymentService.reserve");
  }
  async capture(_payment: Payment): Promise<Payment> {
    throw new NotImplementedError("BackendPaymentService.capture");
  }
  async cancel(_payment: Payment): Promise<void> {
    throw new NotImplementedError("BackendPaymentService.cancel");
  }
}
