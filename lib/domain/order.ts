/**
 * Bestilling til runding: ren logikk for handlekurv, sum og hentetid.
 * Betalingen skjer på skjermen (Vipps eller kort) – se lib/services/checkout.ts og PaymentService.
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

/** Hvor mye kunden sparer på tilbudsvarene i kurven (ordinær pris minus tilbudspris). */
export function basketSavings(basket: Basket, menu: ShopItem[]): number {
  return menu.reduce((sum, m) => sum + (basket[m.id] ?? 0) * Math.max(0, (m.compareAtNok ?? m.priceNok) - m.priceNok), 0);
}

/**
 * Forslag i kurven: har kunden mat, men ingen drikke, foreslås en drikke – og omvendt.
 * Klubbens «populær»-vare foreslås først, ellers den rimeligste. Ingen forslag når begge deler er med
 * (en tilbudsmeny teller som begge), eller når kurven er tom eller bare har utstyr.
 */
export function suggestAddOn(basket: Basket, menu: ShopItem[]): ShopItem | null {
  const inBasket = menu.filter((m) => (basket[m.id] ?? 0) > 0);
  if (inBasket.some((m) => m.badge === "deal")) return null;
  const hasFood = inBasket.some((m) => m.category === "food");
  const hasDrink = inBasket.some((m) => m.category === "drink");
  if (hasFood === hasDrink) return null;
  const wanted = hasFood ? "drink" : "food";
  const candidates = menu.filter((m) => m.category === wanted && m.badge !== "deal");
  const pick = (list: ShopItem[]) => [...list].sort((a, b) => a.priceNok - b.priceNok)[0] ?? null;
  return pick(candidates.filter((m) => m.badge === "popular")) ?? pick(candidates);
}

/** Et forslag i siste steg før bestilling. `pitch` er klubbens spørsmål, eller null (da brukes en standardtekst). */
export interface CheckoutOffer {
  item: ShopItem;
  pitch: string | null;
}

/**
 * Mersalg rett før bestilling: først varene klubben har gitt et spørsmål (`checkoutPitch`) og som ikke
 * ligger i kurven, deretter forslaget fra `suggestAddOn` (drikke til maten). Høyst `max` forslag.
 */
export function checkoutOffers(basket: Basket, menu: ShopItem[], max = 2): CheckoutOffer[] {
  const offers: CheckoutOffer[] = menu.filter((m) => m.checkoutPitch && !(basket[m.id] ?? 0)).map((m) => ({ item: m, pitch: m.checkoutPitch! }));
  const addOn = suggestAddOn(basket, menu);
  if (addOn && !offers.some((o) => o.item.id === addOn.id)) offers.push({ item: addOn, pitch: null });
  return offers.slice(0, max);
}

const MIN = 60_000;

/** Runder et tidspunkt opp til nærmeste hele `step` minutter (10:53 → 10:55). */
export function roundUpToMinutes(t: EpochMs, step = 5): EpochMs {
  const ms = step * MIN;
  return Math.ceil(t / ms) * ms;
}

export const PICKUP_DEFAULTS = { stepMinutes: 5, prepMinutes: 10, maxHoursAhead: 4 } as const;

/**
 * Holder en selvvalgt hentetid innenfor det som går an: tidligst om `prepMinutes` (kjøkkenet trenger tid),
 * senest `maxHoursAhead` timer fram, alltid på hele `stepMinutes`.
 */
export function clampPickup(wanted: EpochMs, now: EpochMs, cfg = PICKUP_DEFAULTS): EpochMs {
  const earliest = roundUpToMinutes(now + cfg.prepMinutes * MIN, cfg.stepMinutes);
  const latest = roundUpToMinutes(now + cfg.maxHoursAhead * 60 * MIN, cfg.stepMinutes);
  return Math.min(latest, Math.max(earliest, roundUpToMinutes(wanted, cfg.stepMinutes)));
}
