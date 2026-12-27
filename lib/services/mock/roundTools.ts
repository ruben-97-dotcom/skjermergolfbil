/** DEMO: spill igjennom, alarmen og turneringen. Ingenting sendes noe sted, og ingen blir varslet. */
import type { AlarmState } from "@/lib/domain/emergency";
import type { PlayThrough, PlayThroughAnswer, PlayThroughKind } from "@/lib/domain/playThrough";
import type { Clock, EmergencyService, PlayThroughService, Tournament, TournamentService } from "../types";

class Shared<T> {
  private listeners = new Set<(v: T) => void>();
  constructor(protected value: T) {}
  subscribe = (cb: (v: T) => void) => {
    this.listeners.add(cb);
    cb(this.value);
    return () => void this.listeners.delete(cb);
  };
  protected put(v: T) {
    this.value = v;
    this.listeners.forEach((l) => l(v));
  }
}

const REPLY_MS = 6000;

export class DemoPlayThrough extends Shared<PlayThrough | null> implements PlayThroughService {
  readonly available = true;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private n = 0;
  constructor(private clock: Clock) {
    super(null);
  }
  private open(kind: PlayThroughKind, from: "us" | "them") {
    clearTimeout(this.timer);
    this.put({ id: String(++this.n), kind, from, at: this.clock.now(), answer: null });
  }
  start(kind: PlayThroughKind) {
    this.open(kind, "us");
    this.timer = setTimeout(() => this.value && this.put({ ...this.value, answer: "now" }), REPLY_MS);
  }
  askFromBehind() {
    this.open("ask", "them");
  }
  answer(answer: PlayThroughAnswer) {
    if (this.value) this.put({ ...this.value, answer });
  }
  clear() {
    clearTimeout(this.timer);
    this.put(null);
  }
}

export class DemoEmergency extends Shared<AlarmState> implements EmergencyService {
  readonly available = true;
  readonly demo = true;
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private clock: Clock) {
    super({ status: "idle" });
  }
  async send() {
    clearTimeout(this.timer);
    this.put({ status: "sending" });
    await new Promise((r) => setTimeout(r, 500));
    this.put({ status: "sent", at: this.clock.now() });
    this.timer = setTimeout(() => this.value.status === "sent" && this.put({ status: "seen", at: this.clock.now() }), REPLY_MS);
  }
  async cancel() {
    clearTimeout(this.timer);
    this.put({ status: "cancelled", at: this.clock.now() });
  }
  reset() {
    clearTimeout(this.timer);
    this.put({ status: "idle" });
  }
}

/** DEMODATA: oppdiktede spillere. */
export class DemoTournaments implements TournamentService {
  readonly available = true;
  async join(): Promise<Tournament> {
    return { name: "Onsdagsturneringen (eksempel)", entries: [{ name: "Spiller A", toPar: 2, thru: 12 }, { name: "Spiller B", toPar: 4, thru: 11 }, { name: "Spiller C", toPar: 7, thru: 12 }, { name: "Spiller D", toPar: 9, thru: 10 }] };
  }
}
