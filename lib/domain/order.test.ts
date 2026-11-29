import { describe, expect, it } from "vitest";
import { basketCount, basketLines, basketTotal, changeQuantity, estimatePickupAt } from "./order";
import type { ShopItem } from "./types";

const menu: ShopItem[] = [
  { id: "kaffe", shop: "cafe", name: "Kaffe", priceNok: 35 },
  { id: "baguett", shop: "cafe", name: "Baguett", priceNok: 89 },
  { id: "baller", shop: "proshop", name: "Baller", priceNok: 149 },
];

describe("handlekurv", () => {
  it("legger til, trekker fra og fjerner varer", () => {
    let b = changeQuantity({}, "kaffe", 1);
    b = changeQuantity(b, "kaffe", 1);
    b = changeQuantity(b, "baller", 1);
    expect(b).toEqual({ kaffe: 2, baller: 1 });
    expect(changeQuantity(b, "baller", -1)).toEqual({ kaffe: 2 });
    expect(changeQuantity({}, "kaffe", -1)).toEqual({});
  });
  it("stopper på 9 av samme vare", () => {
    expect(changeQuantity({ kaffe: 9 }, "kaffe", 1)).toEqual({ kaffe: 9 });
  });
  it("regner sum og antall, og hopper over varer som ikke finnes i menyen", () => {
    const b = { kaffe: 2, baller: 1, ukjent: 3 };
    expect(basketTotal(b, menu)).toBe(2 * 35 + 149);
    expect(basketLines(b, menu).map((l) => l.name)).toEqual(["Kaffe", "Baller"]);
    expect(basketCount({ kaffe: 2, baller: 1 })).toBe(3);
  });
});

describe("hentetid ved klubbhuset", () => {
  const holes = [7, 8, 9, 10].map((n) => ({ number: n, targetMinutes: n === 9 ? 10 : 13 }));
  const NOW = 1_000_000_000;
  it("resten av hull 8 pluss hull 9", () => {
    // 2 min inn på hull 8 (13 min) + hull 9 (10 min) = 21 min
    expect(estimatePickupAt(holes, 8, 2, NOW, 9)).toBe(NOW + 21 * 60_000);
  });
  it("teller ikke negativ resttid når man er over måltiden på hullet", () => {
    expect(estimatePickupAt(holes, 8, 20, NOW, 9)).toBe(NOW + 10 * 60_000);
  });
  it("er nå når man alt har passert klubbhuset", () => {
    expect(estimatePickupAt(holes, 10, 0, NOW, 9)).toBe(NOW);
  });
});
