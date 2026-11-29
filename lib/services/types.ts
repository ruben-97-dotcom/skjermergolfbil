/**
 * Tjenestegrensesnitt. UI-koden snakker KUN med disse – aldri direkte med
 * mock-, Supabase- eller ESP32-kode. Implementasjon velges i ./index.ts.
 */
import type {
  ClubMessage,
  Course,
  CourseStatus,
  EpochMs,
  LocationFix,
  Order,
  OrderLine,
  RentalSession,
  Score,
  ShopItem,
} from "@/lib/domain/types";

export type Unsubscribe = () => void;

/** Tidskilde. I demo kan tiden gå fortere (simulert kjøring 5×/20×). */
export interface Clock {
  now(): EpochMs;
}

export type CodeValidation =
  | { ok: true; session: RentalSession }
  | { ok: false; reason: "invalid" | "expired" | "notYetValid" | "network" };

export interface BookingService {
  /** Validerer koden fra bookingen og returnerer en leieøkt. */
  validateCode(code: string): Promise<CodeValidation>;
  /** Avslutter økten (bilen er låst/levert). */
  endSession(sessionId: string): Promise<void>;
}

export interface CartController {
  unlock(): Promise<void>;
  /** Se lib/domain/lockPolicy.ts – kall aldri direkte, bruk GuardedCartController. */
  lock(): Promise<void>;
  /** Batterinivå 0–100, null hvis ukjent. */
  getBattery(): Promise<number | null>;
}

export interface LocationProvider {
  readonly kind: "gps" | "simulated";
  start(): void;
  stop(): void;
  subscribe(cb: (fix: LocationFix) => void): Unsubscribe;
  /** Feil fra GPS (tillatelse nektet osv.). */
  onError?(cb: (message: string) => void): Unsubscribe;
}

/** Kun for simulert posisjon (demo). */
export interface SimulationControls {
  play(): void;
  pause(): void;
  isPlaying(): boolean;
  setSpeed(multiplier: number): void;
  getSpeed(): number;
  jumpToHole(hole: number): void;
  jumpToClubhouse(): void;
  /** Simulert tid brukt langs ruten (ms). */
  getElapsedMs(): number;
}

export interface MessageService {
  subscribe(cb: (msg: ClubMessage) => void): Unsubscribe;
  getHistory(): Promise<ClubMessage[]>;
  acknowledge(messageId: string): Promise<void>;
}

/** Status fra SafeGolf-plattformen (kameraer/sporing): hvem er foran oss. */
export interface CourseStatusService {
  subscribe(cb: (status: CourseStatus) => void): Unsubscribe;
}

export interface ScoreService {
  load(sessionId: string): Promise<Score[]>;
  save(score: Score): Promise<void>;
}

/** Innsending av score til et eksternt system (GolfBox via NGF). */
export interface ScoreSubmissionAdapter {
  readonly available: boolean;
  submit(session: RentalSession, scores: Score[]): Promise<void>;
}

/** Bestilling fra bilen til kafeen og proshopen, hentes ved klubbhuset. */
export interface OrderService {
  getMenu(): Promise<ShopItem[]>;
  placeOrder(session: RentalSession, lines: OrderLine[], pickupAt: EpochMs): Promise<Order>;
}

export interface CourseRepository {
  getCourse(id: string): Promise<Course>;
}

export interface Services {
  mode: "demo" | "production";
  clock: Clock;
  booking: BookingService;
  cart: CartController;
  location: LocationProvider;
  simulation: SimulationControls | null;
  messages: MessageService;
  courseStatus: CourseStatusService;
  scores: ScoreService;
  scoreSubmission: ScoreSubmissionAdapter;
  orders: OrderService;
  courses: CourseRepository;
  /** Kun i demo: kontroller for demopanelet. */
  demo: DemoControls | null;
}

export type DemoScenario = "fairway" | "green" | "clear" | "auto";
export type DemoPlace = "tee" | "clubhouse";

export interface DemoControls {
  /** Tee-demo: bilen står på tee på dette hullet (null = simulert kjøring over hele banen). */
  fixedHole: number | null;
  /** Kalles når runden starter: demoen sender da en melding fra klubben etter en liten stund. */
  onRoundStart(): void;
  /** Tee-demo: hvem som er ute på hullet. */
  setScenario(s: DemoScenario): void;
  /** Tee-demo: flytt bilen til klubbhuset (for å vise innlevering og låsing) eller tilbake til tee. */
  setPlace(p: DemoPlace): void;
  sendMessage(type: ClubMessage["type"], text?: string): void;
  setBattery(level: number): void;
  setQueued(queued: boolean): void;
  isQueued(): boolean;
  setHazard(kind: "walker" | "greenkeeper", on: boolean): void;
  hazards(): { walker: boolean; greenkeeper: boolean };
}
