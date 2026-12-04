/**
 * Betaling og bestilling i riktig rekkefølge:
 *
 *   1. reserver beløpet (kunden godkjenner i Vipps eller med kortet)
 *   2. registrer bestillingen hos kafeen/proshopen
 *   3. trekk beløpet
 *
 * Går steg 2 galt, slippes reservasjonen – kunden skal ALDRI belastes for en bestilling som ikke kom fram.
 * Går steg 1 galt eller avbrytes, sendes ingen bestilling.
 *
 * TODO(fase 2): i produksjon bør backend eie hele dette løpet (ett kall), så det også tåler at nettbrettet
 * mister dekningen midt i. Rekkefølgen og reglene her er de samme.
 */
import type { Order, OrderLine, PaymentMethod, RentalSession } from "@/lib/domain/types";
import type { OrderService, PaymentOptions, PaymentService } from "./types";

export type CheckoutResult =
  | { ok: true; order: Order }
  /** `cancelled`: kunden avbrøt. `payment`: betalingen ble ikke godkjent. `order`: bestillingen kom ikke fram (ikke belastet). */
  | { ok: false; reason: "cancelled" | "payment" | "order" };

export async function payAndPlaceOrder(
  deps: { payments: PaymentService; orders: OrderService },
  req: { session: RentalSession; lines: OrderLine[]; amountNok: number; pickupAt: number; method: PaymentMethod } & PaymentOptions,
): Promise<CheckoutResult> {
  const { payments, orders } = deps;
  const { session, lines, amountNok, pickupAt, method, signal, onPrompt } = req;
  if (lines.length === 0 || amountNok <= 0) return { ok: false, reason: "order" };

  let reserved;
  try {
    reserved = await payments.reserve(session, amountNok, method, { signal, onPrompt });
  } catch (e) {
    if (!signal?.aborted) console.error(e);
    return { ok: false, reason: signal?.aborted ? "cancelled" : "payment" };
  }
  // Avbrutt i samme øyeblikk som godkjenningen kom: slipp reservasjonen.
  if (signal?.aborted) {
    await payments.cancel(reserved).catch(console.error);
    return { ok: false, reason: "cancelled" };
  }

  let order: Order;
  try {
    order = await orders.placeOrder(session, lines, pickupAt, reserved);
  } catch (e) {
    console.error(e);
    await payments.cancel(reserved).catch(console.error);
    return { ok: false, reason: "order" };
  }

  try {
    return { ok: true, order: { ...order, payment: await payments.capture(reserved) } };
  } catch (e) {
    // Bestillingen er registrert og beløpet står reservert. Backend må fullføre trekket (eller slippe det).
    console.error(e);
    return { ok: true, order };
  }
}
