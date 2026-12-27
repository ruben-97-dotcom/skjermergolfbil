/**
 * Tjenestegrensesnitt. UI-koden snakker KUN med disse – aldri direkte med
 * mock-, Supabase- eller ESP32-kode. Implementasjon velges i ./index.ts.
 */
import type { Weather } from "@/lib/domain/weather";
import type { AlarmState, EmergencyAlarm } from "@/lib/domain/emergency";
import type { PlayThrough, PlayThroughAnswer, PlayThroughKind } from "@/lib/domain/playThrough";
import type { CartProblem } from "@/lib/domain/cartProblem";
import type { ClubMessage, Course, CourseStatus, EpochMs, LatLng, LocationFix, Order, OrderLine, Payment, PaymentMethod, RentalSession, Score, ShopItem } from "@/lib/domain/types";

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
  /** `payment` er reservasjonen bestillingen er dekket av (se PaymentService). */
  placeOrder(session: RentalSession, lines: OrderLine[], pickupAt: EpochMs, payment?: Payment): Promise<Order>;
}

export interface PaymentOptions {
  /** Avbryter betalingen mens den venter på kunden. */
  signal?: AbortSignal;
  /** Kalles når det er noe å vise kunden, f.eks. QR-koden som skannes med mobilen (Vipps). */
  onPrompt?: (prompt: { qrImageUrl: string }) => void;
}

/**
 * Betaling på skjermen i bilen: Vipps eller kort. Beløpet reserveres først og trekkes når bestillingen er
 * registrert. Rekkefølgen styres av `payAndPlaceOrder` (lib/services/checkout.ts).
 */
export interface PaymentService {
  /**
   * Starter betalingen og venter til kunden har godkjent (i Vipps, eller med kortet mot leseren).
   * Avvises hvis kunden avbryter, betalingen avslås eller `opts.signal` avbrytes.
   */
  reserve(session: RentalSession, amountNok: number, method: PaymentMethod, opts?: PaymentOptions): Promise<Payment>;
  /** Trekker det reserverte beløpet. */
  capture(payment: Payment): Promise<Payment>;
  /** Slipper reservasjonen (bestillingen ble ikke noe av). */
  cancel(payment: Payment): Promise<void>;
}

/** Hvilken bil skjermen er koblet til i portalen. */
export interface ClubLink {
  club: string;
  cart: number;
}

export type PairResult = { ok: true } | { ok: false; reason: "invalid" | "network" };
/** `sent: false` = demo uten kobling: flyten vises, men ingenting er sendt. */
export type ReportResult = { ok: true; stop: boolean; sent: boolean } | { ok: false; reason: "notPaired" | "network" | "tooMany" };

/**
 * Koblingen til klubben i portalen: melde problemer og få svar tilbake. Skjermen får aldri vite hvem som leier, og
 * portalen får aldri vite hvem som melder – bare hvilken bil det gjelder.
 */
export interface ClubLinkService {
  /** Stabil referanse til neste endring. null = ikke koblet til. */
  getLink(): ClubLink | null;
  subscribe(cb: (link: ClubLink | null) => void): Unsubscribe;
  /** Meldinger klubben sender til bilen. En ulest melding kan komme flere ganger. */
  onMessage(cb: (msg: ClubMessage) => void): Unsubscribe;
  start(): void;
  stop(): void;
  /** Koden får klubben under Golfbiler → bilen → «Koble til skjerm». */
  pair(code: string): Promise<PairResult>;
  /** Glemmer nøkkelen på nettbrettet. */
  unpair(): void;
  acknowledge(messageId: string): void;
  report(problem: CartProblem, cannotDrive: boolean): Promise<ReportResult>;
}

export interface CourseRepository {
  getCourse(id: string): Promise<Course>;
}

/** Været på banen nå. undefined = henter, null = ikke tilgjengelig. Snapshotet er en stabil referanse. */
export interface WeatherService {
  snapshot(location: LatLng): Weather | null | undefined;
  subscribe(cb: () => void): Unsubscribe;
}

/** «Spill igjennom»: faste spørsmål og svar mellom gruppene, uten navn. */
export interface PlayThroughService {
  /** false når banen ikke har koblet det til. Da vises ikke knappen. */
  readonly available: boolean;
  start(kind: PlayThroughKind): void;
  answer(answer: PlayThroughAnswer): void;
  clear(): void;
  subscribe(cb: (p: PlayThrough | null) => void): Unsubscribe;
}

/** Alarm til klubben. Varsler aldri 113. Sender bare hull og sted, og klubben får ikke vite hvem som sendte den. */
export interface EmergencyService {
  /** false når klubben ikke tar imot alarmer fra skjermen. Da vises bare hva man skal gjøre. */
  readonly available: boolean;
  /** Demo: ingen blir varslet, og stedet er ikke ekte. */
  readonly demo: boolean;
  send(alarm: EmergencyAlarm): Promise<void>;
  cancel(): Promise<void>;
  /** Ny runde: glem alarmen fra den forrige. */
  reset(): void;
  subscribe(cb: (s: AlarmState) => void): Unsubscribe;
}

export interface TournamentEntry {
  name: string;
  /** Slag i forhold til par, brutto. */
  toPar: number;
  thru: number;
}
export interface Tournament {
  name: string;
  entries: TournamentEntry[];
}
/** Klubbens turneringer. Koden får man av klubben. */
export interface TournamentService {
  readonly available: boolean;
  join(code: string): Promise<Tournament | null>;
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
  payments: PaymentService;
  clubLink: ClubLinkService;
  weather: WeatherService;
  playThrough: PlayThroughService;
  emergency: EmergencyService;
  tournaments: TournamentService;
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
  /** Gruppa bak spør om å få spille igjennom. */
  askFromBehind(): void;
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
