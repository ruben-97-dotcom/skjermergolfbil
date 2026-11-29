/**
 * Bestilling til runding: ren logikk for handlekurv, sum og hentetid.
 * Ingen betaling her – bestillingen betales i kafeen/proshopen ved henting.
 */
import type { EpochMs, Hole, OrderLine, ShopItem } from "./types";

export type Basket = Record<string, number>;

/** Endrer antall av en vare (0–9). Fjerner varen når antallet blir 0. */
export function changeQuantity(basket: Basket, itemId: string, delta: number, max = 9): Basket {
  const next = Math.min(max, Math.max(0, (basket[itemId] ?? 0) + delta));
  const { [itemId]: _removed, ...rest } = basket;
  return next === 0 ? rest : { ...rest, [itemId]: next };
}

/** Linjer med navn og pris, i samme rekkefølge som menyen. Varer som ikke finnes i menyen, tas ikke med. */
export function basketLines(basket: Basket, menu: ShopItem[]): (OrderLine & { name: string; priceNok: number })[] {
  return menu
    .filter((m) => (basket[m.id] ?? 0) > 0)
    .map((m) => ({ itemId: m.id, quantity: basket[m.id]!, name: m.name, priceNok: m.priceNok }));
}

export function basketTotal(basket: Basket, menu: ShopItem[]): number {
  return basketLines(basket, menu).reduce((sum, l) => sum + l.quantity * l.priceNok, 0);
}

export function basketCount(basket: Basket): number {
  return Object.values(basket).reduce((n, q) => n + q, 0);
}

/**
 * Når spillerne ventes ved klubbhuset: resten av måltiden på hullet de står på, pluss måltiden
 * for hullene fram til og med `pickupAfterHole`. Har de alt passert, er det nå.
 */
export function estimatePickupAt(
  holes: Pick<Hole, "number" | "targetMinutes">[],
  currentHole: number,
  minutesOnHole: number,
  now: EpochMs,
  pickupAfterHole: number,
): EpochMs {
  if (currentHole > pickupAfterHole) return now;
  let minutes = 0;
  for (const h of holes) {
    if (h.number === currentHole) minutes += Math.max(0, h.targetMinutes - minutesOnHole);
    else if (h.number > currentHole && h.number <= pickupAfterHole) minutes += h.targetMinutes;
  }
  return now + minutes * 60_000;
}
