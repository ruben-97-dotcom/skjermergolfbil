import type { Order, OrderLine, RentalSession, ShopItem } from "@/lib/domain/types";
import type { OrderService } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 2–3): bestilling til kafé og proshop.
 *  - Meny og priser fra klubbens kassesystem (eller tabellen `shop_items` i Supabase), per klubb.
 *  - Bestillingen sendes til `orders` og vises i admin-portalen / på kjøkkenskjerm med bilnummer og hentetid.
 *  - Betaling: ved henting, eller belastes bookingen – avklares med klubben. Ingen kortdata på skjermen.
 */
export class SupabaseOrderService implements OrderService {
  async getMenu(): Promise<ShopItem[]> {
    return [];
  }
  async placeOrder(_session: RentalSession, _lines: OrderLine[], _pickupAt: number): Promise<Order> {
    throw new NotImplementedError("SupabaseOrderService.placeOrder");
  }
}
