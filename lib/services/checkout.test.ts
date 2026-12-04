import { describe, expect, it, vi } from "vitest";
import type { Order, Payment, RentalSession } from "@/lib/domain/types";
import { payAndPlaceOrder } from "./checkout";

const session = { id: "s1", cart: { number: 7 } } as unknown as RentalSession;
const reserved: Payment = { id: "p1", method: "vipps", amountNok: 228, status: "reserved", at: 1 };
const order: Order = { id: "o1", sessionId: "s1", cartNumber: 7, lines: [{ itemId: "kaffe", quantity: 1, name: "Kaffe", priceNok: 35 }], totalNok: 35, createdAt: 1, pickupAt: 2 };
const req = { session, lines: [{ itemId: "kaffe", quantity: 1 }], amountNok: 35, pickupAt: 2, method: "vipps" as const };

function setup() {
  const payments = {
    reserve: vi.fn(async () => reserved),
    capture: vi.fn(async (p: Payment) => ({ ...p, status: "captured" as const })),
    cancel: vi.fn(async () => {}),
  };
  const orders = { getMenu: vi.fn(async () => []), placeOrder: vi.fn(async () => order) };
  return { payments, orders };
}

describe("payAndPlaceOrder", () => {
  it("reserverer, sender bestillingen og trekker beløpet – i den rekkefølgen", async () => {
    const deps = setup();
    const res = await payAndPlaceOrder(deps, req);
    expect(res).toEqual({ ok: true, order: { ...order, payment: { ...reserved, status: "captured" } } });
    expect(deps.orders.placeOrder).toHaveBeenCalledWith(session, req.lines, 2, reserved);
    const at = (f: { mock: { invocationCallOrder: number[] } }) => f.mock.invocationCallOrder[0] ?? -1;
    expect(at(deps.payments.reserve)).toBeLessThan(at(deps.orders.placeOrder));
    expect(at(deps.orders.placeOrder)).toBeLessThan(at(deps.payments.capture));
  });

  it("sender ingen bestilling når betalingen ikke blir godkjent", async () => {
    const deps = setup();
    deps.payments.reserve.mockRejectedValueOnce(new Error("avslått"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await payAndPlaceOrder(deps, req)).toEqual({ ok: false, reason: "payment" });
    expect(deps.orders.placeOrder).not.toHaveBeenCalled();
    expect(deps.payments.capture).not.toHaveBeenCalled();
  });

  it("belaster ALDRI kunden når bestillingen ikke kom fram: reservasjonen slippes", async () => {
    const deps = setup();
    deps.orders.placeOrder.mockRejectedValueOnce(new Error("nede"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await payAndPlaceOrder(deps, req)).toEqual({ ok: false, reason: "order" });
    expect(deps.payments.cancel).toHaveBeenCalledWith(reserved);
    expect(deps.payments.capture).not.toHaveBeenCalled();
  });

  it("avbrutt av kunden: ingen bestilling, og en reservasjon som rakk å komme slippes", async () => {
    const deps = setup();
    const abort = new AbortController();
    deps.payments.reserve.mockImplementationOnce(async () => {
      abort.abort();
      return reserved;
    });
    expect(await payAndPlaceOrder(deps, { ...req, signal: abort.signal })).toEqual({ ok: false, reason: "cancelled" });
    expect(deps.payments.cancel).toHaveBeenCalledWith(reserved);
    expect(deps.orders.placeOrder).not.toHaveBeenCalled();

    const deps2 = setup();
    const abort2 = new AbortController();
    deps2.payments.reserve.mockImplementationOnce(async () => {
      abort2.abort();
      throw new DOMException("avbrutt", "AbortError");
    });
    expect(await payAndPlaceOrder(deps2, { ...req, signal: abort2.signal })).toEqual({ ok: false, reason: "cancelled" });
    expect(deps2.orders.placeOrder).not.toHaveBeenCalled();
  });

  it("tom kurv gir ingen betaling", async () => {
    const deps = setup();
    expect(await payAndPlaceOrder(deps, { ...req, lines: [], amountNok: 0 })).toEqual({ ok: false, reason: "order" });
    expect(deps.payments.reserve).not.toHaveBeenCalled();
  });
});
