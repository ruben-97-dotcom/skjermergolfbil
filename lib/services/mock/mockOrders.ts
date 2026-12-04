import type { Order, OrderLine, Payment, RentalSession, ShopItem } from "@/lib/domain/types";
import type { Clock, OrderService } from "../types";

/**
 * DEMODATA: varer, tekster, priser og tilbud er eksempler – ikke klubbens ekte prisliste.
 * Bildene er illustrasjoner (public/shop/). Klubbens egne foto byttes inn ved å peke `imageUrl` på dem.
 */
const MENU: ShopItem[] = [
  { id: "meny", shop: "cafe", category: "food", name: "Rundingsmeny", description: "Baguett og valgfri kaffe eller mineralvann", imageUrl: "/shop/meny.svg", priceNok: 109, compareAtNok: 124, badge: "deal" },
  { id: "baguett", shop: "cafe", category: "food", name: "Baguett med skinke og ost", description: "Med salat og dressing", imageUrl: "/shop/baguett.svg", priceNok: 89 },
  { id: "polse", shop: "cafe", category: "food", name: "Pølse i brød", description: "Med sprøstekt løk og sennep", imageUrl: "/shop/polse.svg", priceNok: 45 },
  { id: "kaffe", shop: "cafe", category: "drink", name: "Kaffe", description: "Varm kopp til siste ni", imageUrl: "/shop/kaffe.svg", priceNok: 35, badge: "popular" },
  { id: "mineralvann", shop: "cafe", category: "drink", name: "Mineralvann", description: "Kald flaske, 0,5 l", imageUrl: "/shop/mineralvann.svg", priceNok: 39 },
  { id: "sjokolade", shop: "cafe", category: "food", name: "Sjokolade", description: "Litt ekstra energi", imageUrl: "/shop/sjokolade.svg", priceNok: 29 },
  { id: "prov1", shop: "proshop", category: "gear", name: "Titleist Pro V1, 3 stk", description: "Premiumball, pakke med tre", imageUrl: "/shop/prov1.svg", priceNok: 189, badge: "popular", checkoutPitch: "Har du nok baller til siste 9?" },
  { id: "baller", shop: "proshop", category: "gear", name: "Golfballer, 3 stk", description: "Gode allroundballer", imageUrl: "/shop/baller.svg", priceNok: 99 },
  { id: "pegger", shop: "proshop", category: "gear", name: "Pegger", description: "Pose med 20 stk", imageUrl: "/shop/pegger.svg", priceNok: 39 },
  { id: "hanske", shop: "proshop", category: "gear", name: "Golfhanske", description: "Bedre grep på siste ni", imageUrl: "/shop/hanske.svg", priceNok: 249 },
];

/** Mock av bestilling til kafé og proshop. Logger til konsollen i stedet for å sende til kassa. */
export class MockOrderService implements OrderService {
  private seq = 0;
  constructor(private clock: Clock) {}

  async getMenu(): Promise<ShopItem[]> {
    return MENU;
  }

  async placeOrder(session: RentalSession, lines: OrderLine[], pickupAt: number, payment?: Payment): Promise<Order> {
    await new Promise((r) => setTimeout(r, 400)); // føles som et nettverkskall
    const full = lines
      .map((l) => ({ ...l, item: MENU.find((m) => m.id === l.itemId) }))
      .filter((l) => l.item && l.quantity > 0)
      .map((l) => ({ itemId: l.itemId, quantity: l.quantity, name: l.item!.name, priceNok: l.item!.priceNok }));
    const order: Order = {
      id: `o-${++this.seq}-${this.clock.now()}`,
      sessionId: session.id,
      cartNumber: session.cart.number,
      lines: full,
      totalNok: full.reduce((s, l) => s + l.quantity * l.priceNok, 0),
      createdAt: this.clock.now(),
      pickupAt,
      payment,
    };
    console.info("[MockOrders] bestilling", order);
    return order;
  }
}
