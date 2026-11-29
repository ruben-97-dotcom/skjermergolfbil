import type { ClubMessage } from "@/lib/domain/types";
import type { MessageService, Unsubscribe } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 2 – Supabase Realtime): abonner på `club_messages` filtrert på
 * club_id (+ evt. cart_id), og skriv kvittering til `message_acks`.
 */
export class SupabaseMessageService implements MessageService {
  subscribe(_cb: (m: ClubMessage) => void): Unsubscribe {
    console.warn("SupabaseMessageService er ikke implementert");
    return () => {};
  }
  async getHistory(): Promise<ClubMessage[]> {
    return [];
  }
  async acknowledge(_id: string) {
    throw new NotImplementedError("SupabaseMessageService.acknowledge");
  }
}
