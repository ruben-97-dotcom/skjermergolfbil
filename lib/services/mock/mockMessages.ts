import type { ClubMessage, ClubMessagePriority } from "@/lib/domain/types";
import type { Clock, MessageService, Unsubscribe } from "../types";

const PRIORITY: Record<ClubMessage["type"], ClubMessagePriority> = { info: "normal", pace: "high", weather: "critical" };

/** Mock av klubbmeldinger. I produksjon: Supabase Realtime (se real/supabaseMessages.ts). */
export class MockMessageService implements MessageService {
  private listeners = new Set<(m: ClubMessage) => void>();
  private history: ClubMessage[] = [];
  private seq = 0;

  constructor(private clock: Clock) {}

  subscribe(cb: (m: ClubMessage) => void): Unsubscribe {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  async getHistory() {
    return [...this.history];
  }

  async acknowledge() {}

  /** Demo: send en melding som om den kom fra klubben. */
  send(type: ClubMessage["type"], text: string) {
    const msg: ClubMessage = {
      id: `m-${++this.seq}-${this.clock.now()}`,
      type,
      priority: PRIORITY[type],
      text,
      createdAt: this.clock.now(),
      source: "club",
    };
    this.history.push(msg);
    this.listeners.forEach((l) => l(msg));
  }
}
