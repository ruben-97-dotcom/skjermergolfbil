import type { Payment, PaymentMethod, RentalSession } from "@/lib/domain/types";
import type { Clock, PaymentOptions, PaymentService } from "../types";

/**
 * Mock av betaling. INGEN penger trekkes: betalingen «godkjennes» av seg selv etter noen sekunder,
 * slik at demoen viser hele løpet (velg Vipps eller kort → vent på godkjenning → kvittering).
 */
export class MockPaymentService implements PaymentService {
  private seq = 0;
  constructor(private clock: Clock, private approveAfterMs = 4500) {}

  reserve(_session: RentalSession, amountNok: number, method: PaymentMethod, opts: PaymentOptions = {}): Promise<Payment> {
    const { signal, onPrompt } = opts;
    if (method === "vipps") onPrompt?.({ qrImageUrl: demoQr(++this.seq * 7919 + amountNok) });
    return new Promise((resolve, reject) => {
      const aborted = () => reject(new DOMException("Betalingen ble avbrutt", "AbortError"));
      if (signal?.aborted) return aborted();
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        const payment: Payment = { id: `p-${++this.seq}-${this.clock.now()}`, method, amountNok, status: "reserved", at: this.clock.now() };
        console.info("[MockPayments] reservert (simulert)", payment);
        resolve(payment);
      }, this.approveAfterMs);
      const onAbort = () => {
        clearTimeout(timer);
        aborted();
      };
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }

  async capture(payment: Payment): Promise<Payment> {
    return { ...payment, status: "captured", at: this.clock.now() };
  }

  async cancel(payment: Payment): Promise<void> {
    console.info("[MockPayments] reservasjon sluppet (simulert)", payment.id);
  }
}

/**
 * Et bilde som SER UT som en QR-kode, til demoen. Det er ikke en ekte kode og kan ikke skannes –
 * den ekte kommer fra Vipps via backend.
 */
function demoQr(seed: number): string {
  const n = 25;
  let x = seed >>> 0 || 1;
  const rnd = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const finder = (r: number, c: number) => {
    for (const [fr, fc] of [[0, 0], [0, n - 7], [n - 7, 0]] as const) {
      const dr = r - fr;
      const dc = c - fc;
      if (dr >= -1 && dr <= 7 && dc >= -1 && dc <= 7) {
        if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return 0; // stille sone
        return dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) ? 1 : 0;
      }
    }
    return null;
  };
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (finder(r, c) ?? (rnd() < 0.48 ? 1 : 0)) d += `M${c} ${r}h1v1h-1z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#0d1c13"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
