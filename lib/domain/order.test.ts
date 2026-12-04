import { describe, expect, it } from "vitest";
import { basketCount, basketLines, basketSavings, basketTotal, changeQuantity, checkoutOffers, clampPickup, estimatePickupAt, roundUpToMinutes, suggestAddOn } from "./order";
import type { ShopItem } from "./types";

const menu: ShopItem[] = [
  { id: "kaffe", shop: "cafe", category: "drink", name: "Kaffe", priceNok: 35, badge: "popular" },
  { id: "vann", shop: "cafe", category: "drink", name: "Vann", priceNok: 29 },
  { id: "baguett", shop: "cafe", category: "food", name: "Baguett", priceNok: 89 },
  { id: "polse", shop: "cafe", category: "food", name: "Pølse", priceNok: 45 },
  { id: "meny", shop: "cafe", category: "food", name: "Meny", priceNok: 109, compareAtNok: 124, badge: "deal" },
  { id: "baller", shop: "proshop", category: "gear", name: "Baller", priceNok: 149 },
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

describe("salg: tilbud og forslag", () => {
  it("regner ut hva kunden sparer på tilbudsvarer", () => {
    expect(basketSavings({ meny: 2, kaffe: 1 }, menu)).toBe(30);
    expect(basketSavings({ kaffe: 3 }, menu)).toBe(0);
  });
  it("foreslår klubbens populære drikke når kurven har mat uten drikke", () => {
    expect(suggestAddOn({ baguett: 1 }, menu)?.id).toBe("kaffe");
  });
  it("foreslår den rimeligste maten når kurven bare har drikke", () => {
    expect(suggestAddOn({ kaffe: 2 }, menu)?.id).toBe("polse");
  });
  it("foreslår ingenting når kurven er tom, har begge deler, bare har utstyr eller har tilbudsmenyen", () => {
    expect(suggestAddOn({}, menu)).toBeNull();
    expect(suggestAddOn({ baguett: 1, vann: 1 }, menu)).toBeNull();
    expect(suggestAddOn({ baller: 1 }, menu)).toBeNull();
    expect(suggestAddOn({ meny: 1 }, menu)).toBeNull();
  });
});

describe("mersalg før bestilling", () => {
  const withPitch: ShopItem[] = [...menu, { id: "prov1", shop: "proshop", category: "gear", name: "Pro V1", priceNok: 189, checkoutPitch: "Har du nok baller til siste 9?" }];
  it("foreslår varen med klubbens spørsmål, og drikke til maten", () => {
    const offers = checkoutOffers({ baguett: 1 }, withPitch);
    expect(offers.map((o) => [o.item.id, o.pitch])).toEqual([["prov1", "Har du nok baller til siste 9?"], ["kaffe", null]]);
  });
  it("foreslår ikke det som alt ligger i kurven", () => {
    expect(checkoutOffers({ baguett: 1, prov1: 1, vann: 1 }, withPitch)).toEqual([]);
  });
  it("gir høyst to forslag", () => {
    const many: ShopItem[] = [...withPitch, { id: "hanske", shop: "proshop", category: "gear", name: "Hanske", priceNok: 249, checkoutPitch: "Trenger du ny hanske?" }];
    expect(checkoutOffers({ baguett: 1 }, many)).toHaveLength(2);
  });
});

describe("hentetid kunden velger selv", () => {
  const T = Date.UTC(2026, 5, 1, 10, 53);
  it("runder opp til hele fem minutter", () => {
    expect(new Date(roundUpToMinutes(T)).getUTCMinutes()).toBe(55);
    expect(roundUpToMinutes(Date.UTC(2026, 5, 1, 10, 55))).toBe(Date.UTC(2026, 5, 1, 10, 55));
  });
  it("tidligst om ti minutter, senest om fire timer", () => {
    expect(clampPickup(T - 3_600_000, T)).toBe(Date.UTC(2026, 5, 1, 11, 5)); // 10:53 + 10 min → 11:05
    expect(clampPickup(T + 10 * 3_600_000, T)).toBe(Date.UTC(2026, 5, 1, 14, 55));
    expect(clampPickup(Date.UTC(2026, 5, 1, 11, 32), T)).toBe(Date.UTC(2026, 5, 1, 11, 35));
  });
});
