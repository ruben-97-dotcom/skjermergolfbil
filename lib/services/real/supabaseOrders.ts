import type { Order, OrderLine, Payment, RentalSession, ShopItem } from "@/lib/domain/types";
import type { OrderService } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 2–3): bestilling til kafé og proshop.
 *  - Meny og priser fra klubbens kassesystem (eller tabellen `shop_items` i Supabase), per klubb.
 *  - Bestillingen sendes til `orders` og vises i admin-portalen / på kjøkkenskjerm med bilnummer og hentetid.
 *  - Betaling: på skjermen med Vipps eller kort (se real/payments.ts). Bestillingen lagres med betalingens id.
 */
export class SupabaseOrderService implements OrderService {
  async getMenu(): Promise<ShopItem[]> {
    return [];
  }
  async placeOrder(_session: RentalSession, _lines: OrderLine[], _pickupAt: number, _payment?: Payment): Promise<Order> {
    throw new NotImplementedError("SupabaseOrderService.placeOrder");
  }
}
