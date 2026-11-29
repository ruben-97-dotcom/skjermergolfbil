import type { Order, OrderLine, RentalSession, ShopItem } from "@/lib/domain/types";
import type { Clock, OrderService } from "../types";

/** DEMODATA: varer og priser er eksempler, ikke klubbens ekte prisliste. */
const MENU: ShopItem[] = [
  { id: "baguett", shop: "cafe", name: "Baguett med skinke og ost", priceNok: 89 },
  { id: "polse", shop: "cafe", name: "Pølse i brød", priceNok: 45 },
  { id: "kaffe", shop: "cafe", name: "Kaffe", priceNok: 35 },
  { id: "mineralvann", shop: "cafe", name: "Mineralvann", priceNok: 39 },
  { id: "sjokolade", shop: "cafe", name: "Sjokolade", priceNok: 29 },
  { id: "baller", shop: "proshop", name: "Golfballer, 3 stk", priceNok: 149 },
  { id: "pegger", shop: "proshop", name: "Pegger, pose", priceNok: 39 },
  { id: "hanske", shop: "proshop", name: "Golfhanske", priceNok: 249 },
];

/** Mock av bestilling til kafé og proshop. Logger til konsollen i stedet for å sende til kassa. */
export class MockOrderService implements OrderService {
  private seq = 0;
  constructor(private clock: Clock) {}

  async getMenu(): Promise<ShopItem[]> {
    return MENU;
  }

  async placeOrder(session: RentalSession, lines: OrderLine[], pickupAt: number): Promise<Order> {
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
    };
    console.info("[MockOrders] bestilling", order);
    return order;
  }
}
