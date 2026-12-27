/**
 * CartRuntime – tilstanden til golfbilskjermen. Ren TypeScript (ingen React),
 * bygget oppå tjenestegrensesnittene i lib/services/types.ts.
 *
 * Flyt: locked → (kode) → welcome → (Start runden → unlock) → round → (tid ute +
 * står stille i klubbhuset / X min) → lock → locked. Masterkode → staff.
 */
import { initialAttempts, isLockedOut, registerFailure, type AttemptState } from "@/lib/domain/codeAttempts";
import { getHole } from "@/lib/domain/course";
import { nextDrivingMode } from "@/lib/domain/drivingMode";
import { distanceMeters as distance, isInside, kmh } from "@/lib/domain/geo";
import { nextStationarySince, shouldAutoLock, type LockContext } from "@/lib/domain/lockPolicy";
import type { AlarmState } from "@/lib/domain/emergency";
import { canPlay, type Game } from "@/lib/domain/game";
import { evaluatePace } from "@/lib/domain/pace";
import type { PlayThrough } from "@/lib/domain/playThrough";
import { initialRound, jumpToHole, minutesOnCurrentHole, roundOnSchedule, updateRound, type RoundState } from "@/lib/domain/roundTracker";
import { reachFor, type Lengths } from "@/lib/domain/lengths";
import { assessSafety, SAFETY_DEFAULTS, type SafetyAssessment } from "@/lib/domain/safety";
import { basketTotal, estimatePickupAt } from "@/lib/domain/order";
import type { ClubMessage, Course, CourseStatus, LocationFix, Order, OrderLine, PaceStatus, PaymentMethod, RentalSession } from "@/lib/domain/types";
import type { Weather } from "@/lib/domain/weather";
import { fmt, formatTime, getDictionary } from "@/lib/i18n";
import { payAndPlaceOrder, type CheckoutResult } from "@/lib/services/checkout";
import { GuardedCartController, UnsafeLockError } from "@/lib/services/guardedCartController";
import type { CartProblem } from "@/lib/domain/cartProblem";
import type { ClubLink, CodeValidation, DemoPlace, DemoScenario, PaymentOptions, Services, Tournament } from "@/lib/services/types";

export type Phase = "locked" | "welcome" | "round" | "staff";

const MIN = 60_000;
const RENTAL_WARNING_MINUTES = 15;
const PACE_NOTICE_COOLDOWN = 15 * MIN;
/** Tilbudet om bestilling kommer litt etter at runden er startet, ikke i samme øyeblikk. */
const OFFER_DELAY_MS = 8_000;
const STORAGE_KEY = "safegolf:runtime:v1";

export interface RuntimeState {
  phase: Phase;
  session: RentalSession | null;
  course: Course;
  now: number;
  fix: LocationFix | null;
  speedKmh: number | null;
  stationarySince: number | null;
  driving: boolean;
  round: RoundState;
  courseStatus: CourseStatus | null;
  safety: SafetyAssessment;
  pace: PaceStatus;
  messages: ClubMessage[];
  acknowledged: Record<string, true>;
  battery: number | null;
  attempts: AttemptState;
  cartLocked: boolean;
  rentalNotice: "warning" | "expired" | null;
  rentalWarned: boolean;
  rentalExpiredShown: boolean;
  lastPaceNoticeAt: number | null;
  /** Vises kort på låst skjerm etter automatisk låsing. */
  lockedNotice: boolean;
  gpsError: string | null;
  sim: { playing: boolean; speed: number } | null;
  demo: { extraPaceMinutes: number; queued: boolean; hazards: { walker: boolean; greenkeeper: boolean }; scenario: DemoScenario; place: DemoPlace };
  /** Tee-demo: hullet bilen står på (null ellers). */
  fixedHole: number | null;
  /** Bestilling til runding: tilbudet vises nå / er vist i denne økten. */
  offerOpen: boolean;
  offerShown: boolean;
  orders: Order[];
  /** Været på banen nå (null = ikke tilgjengelig). */
  weather: Weather | null;
  /** Lengdene spillerne har lagt inn, per spiller. Slettes når turen er ferdig. */
  lengths: Record<string, Lengths>;
  /** Så langt må det være fritt, i meter. */
  reach: number;
  /** Turneringsmodus: bare lengder målt på kartet. Slagsimulatoren og helningen på greenen er av. */
  tournament: boolean;
  /** Utslaget lengdene vises fra (i `course.model3d.tees`). null = banens standard. */
  tee: number | null;
  /** Spillformen gruppa har valgt. Stillingen regnes ut fra scorekortet. */
  game: Game | null;
  playThrough: PlayThrough | null;
  alarm: AlarmState;
  /** Turneringen spillerne er med i, og hvem som har fått scoren bekreftet av markøren. */
  tournamentEntry: { tournament: Tournament; confirmed: string[] } | null;
  /** Bilen skjermen er koblet til i portalen (null = ikke koblet til). */
  clubLink: ClubLink | null;
}

type Listener = () => void;

/** Det spillerne velger selv, og som nullstilles for de neste som får bilen. */
const NEW_ROUND = { tee: null, game: null, tournamentEntry: null } as const;

export class CartRuntime {
  private state: RuntimeState;
  private listeners = new Set<Listener>();
  private timers: ReturnType<typeof setInterval>[] = [];
  private unsubs: (() => void)[] = [];
  readonly cart: GuardedCartController;

  constructor(readonly services: Services, course: Course) {
    const now = services.clock.now();
    this.state = {
      phase: "locked",
      session: null,
      course,
      now,
      fix: null,
      speedKmh: null,
      stationarySince: null,
      driving: false,
      round: initialRound(),
      courseStatus: null,
      safety: { level: "clear", onHole: [], nearestMeters: null },
      pace: { state: "notStarted", deltaMinutes: 0, startedAt: null, startSource: null, shouldNotify: false },
      messages: [],
      acknowledged: {},
      battery: null,
      attempts: initialAttempts,
      cartLocked: true,
      rentalNotice: null,
      rentalWarned: false,
      rentalExpiredShown: false,
      lastPaceNoticeAt: null,
      lockedNotice: false,
      gpsError: null,
      sim: services.simulation ? { playing: false, speed: services.simulation.getSpeed() } : null,
      demo: { extraPaceMinutes: 0, queued: false, hazards: { walker: false, greenkeeper: false }, scenario: "fairway", place: "tee" },
      fixedHole: services.demo?.fixedHole ?? null,
      offerOpen: false,
      offerShown: false,
      orders: [],
      weather: null,
      lengths: {},
      reach: SAFETY_DEFAULTS.maxReachMeters,
      tournament: false,
      ...NEW_ROUND,
      playThrough: null,
      alarm: { status: "idle" },
      clubLink: services.clubLink.getLink(),
    };
    // ALL låsing går gjennom vakten – se lib/domain/lockPolicy.ts.
    this.cart = new GuardedCartController(services.cart, () => this.lockContext());
    this.restore();
  }

  // ---------- livssyklus ----------

  start() {
    const s = this.services;
    s.location.start();
    this.unsubs.push(
      s.location.subscribe((fix) => this.onFix(fix)),
      s.messages.subscribe((m) => this.onMessage(m)),
      s.clubLink.subscribe((clubLink) => this.set({ clubLink })),
      s.clubLink.onMessage((m) => this.onMessage(m)),
      s.courseStatus.subscribe((cs) => this.onCourseStatus(cs)),
      s.playThrough.subscribe((playThrough) => this.set({ playThrough })),
      s.emergency.subscribe((alarm) => this.set({ alarm })),
      s.weather.subscribe(() => this.readWeather()),
    );
    s.clubLink.start();
    if (s.location.onError) this.unsubs.push(s.location.onError((msg) => this.set({ gpsError: msg })));
    this.timers.push(setInterval(() => this.tick(), 1000));
    this.timers.push(setInterval(() => this.refreshBattery(), 10_000));
    void this.refreshBattery();
    if (this.state.phase === "round" && s.simulation) {
      // Etter omstart: fortsett simuleringen fra hullet vi var på.
      s.simulation.jumpToHole(this.state.round.currentHole);
      s.simulation.play();
    }
    this.syncSim();
  }

  stop() {
    this.timers.forEach(clearInterval);
    this.unsubs.forEach((u) => u());
    this.timers = [];
    this.unsubs = [];
    this.services.location.stop();
    this.services.clubLink.stop();
  }

  // ---------- store-API ----------

  getState = () => this.state;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  private set(patch: Partial<RuntimeState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
    this.persist();
  }

  // ---------- handlinger fra UI ----------

  async submitCode(code: string): Promise<CodeValidation | { ok: false; reason: "lockedOut" }> {
    const now = this.services.clock.now();
    if (isLockedOut(this.state.attempts, now)) return { ok: false, reason: "lockedOut" };
    let result: CodeValidation;
    try {
      result = await this.services.booking.validateCode(code);
    } catch {
      result = { ok: false, reason: "network" };
    }
    if (!result.ok) {
      if (result.reason !== "network") this.set({ attempts: registerFailure(this.state.attempts, now) });
      return result;
    }
    this.set({
      attempts: initialAttempts,
      session: result.session,
      phase: result.session.kind === "staff" ? "staff" : "welcome",
      lockedNotice: false,
      rentalWarned: false,
      rentalExpiredShown: false,
      rentalNotice: null,
      messages: [],
      acknowledged: {},
      offerOpen: false,
      offerShown: false,
      orders: [],
      lengths: {},
      reach: SAFETY_DEFAULTS.maxReachMeters,
      tournament: false,
      ...NEW_ROUND,
      round: initialRound(),
      demo: { ...this.state.demo, extraPaceMinutes: 0 },
    });
    return result;
  }

  async startRound(): Promise<boolean> {
    const session = this.state.session;
    if (!session) return false;
    try {
      await this.cart.unlock();
    } catch {
      return false;
    }
    let round = initialRound();
    // Tee-demo: en ny runde starter alltid på tee, også om bilen sist ble «parkert ved klubbhuset».
    if (this.state.fixedHole) this.demo.setPlace("tee");
    if (this.state.fixedHole) round = roundOnSchedule(this.state.course, this.state.fixedHole, this.services.clock.now());
    else if (this.state.fix) round = updateRound(round, this.state.course, this.state.fix.position, this.state.fix.timestamp);
    this.set({ phase: "round", cartLocked: false, round, session: { ...session, startedAt: this.services.clock.now() } });
    this.services.simulation?.play();
    this.syncSim();
    this.services.demo?.onRoundStart();
    return true;
  }

  acknowledgeMessage(id: string) {
    this.set({ acknowledged: { ...this.state.acknowledged, [id]: true } });
    void this.services.messages.acknowledge(id);
    this.services.clubLink.acknowledge(id);
  }

  // ---------- klubben (portalen) ----------

  pairScreen = (code: string) => this.services.clubLink.pair(code);
  unpairScreen = () => this.services.clubLink.unpair();
  /** Sier fra til klubben at noe er galt med bilen. Påvirker aldri låsing eller kjøring. */
  reportProblem = (problem: CartProblem, cannotDrive: boolean) => this.services.clubLink.report(problem, cannotDrive);

  /** Lengdene til én spiller. Kan gjøre avstanden det varsles innenfor lengre, aldri kortere. */
  setLengths(playerId: string, lengths: Lengths) {
    const all = { ...this.state.lengths, [playerId]: lengths };
    this.set({ lengths: all, reach: reachFor(Object.values(all)) });
    this.recompute();
  }

  setTournament(tournament: boolean) {
    this.set({ tournament });
  }

  setTee(tee: number) {
    this.set({ tee });
  }

  // ---------- spill og turnering ----------

  setGame(game: Game | null) {
    this.set({ game });
  }

  /** Spillere fra en annen bil i gruppa. De får ikke navn på skjermen, bare et nummer. */
  addPlayer(firstName: string) {
    const s = this.state.session;
    if (!s || s.players.length >= 4) return;
    this.set({ session: { ...s, players: [...s.players, { id: `ekstra-${s.players.length}`, firstName, lastName: "", hcp: 18 }] } });
  }

  removePlayer(id: string) {
    const s = this.state.session;
    if (!s || !id.startsWith("ekstra-")) return;
    const players = s.players.filter((p) => p.id !== id);
    const game = this.state.game;
    this.set({ session: { ...s, players }, game: game && canPlay(game.format, players.length) ? game : null });
  }

  setHcp(id: string, hcp: number) {
    const s = this.state.session;
    if (!s) return;
    this.set({ session: { ...s, players: s.players.map((p) => (p.id === id ? { ...p, hcp: Math.min(54, Math.max(-10, hcp)) } : p)) } });
  }

  async joinTournament(code: string): Promise<boolean> {
    const id = this.state.session?.id;
    const tournament = await this.services.tournaments.join(code).catch(() => null);
    if (!tournament || this.state.session?.id !== id) return false;
    // I en turnering gjelder turneringsmodus.
    this.set({ tournamentEntry: { tournament, confirmed: [] }, tournament: true });
    return true;
  }

  leaveTournament() {
    this.set({ tournamentEntry: null });
  }

  /** Markøren bekrefter scoren til en spiller. En endret score må bekreftes på nytt. */
  confirmScore(playerId: string, confirmed: boolean) {
    const e = this.state.tournamentEntry;
    if (!e) return;
    const rest = e.confirmed.filter((x) => x !== playerId);
    this.set({ tournamentEntry: { ...e, confirmed: confirmed ? [...rest, playerId] : rest } });
  }

  // ---------- nød ----------

  /** Alarm til klubben med hullet og stedet bilen står. Aldri hvem det gjelder. */
  sendAlarm() {
    const s = this.state;
    return this.services.emergency.send({ hole: s.round.currentHole, position: s.fix?.position ?? null }).catch(() => this.set({ alarm: { status: "failed" } }));
  }

  dismissRentalNotice() {
    this.set({ rentalNotice: null });
  }

  /** Manuelt hullbytte (knappen «Neste hull»). */
  setHole(n: number) {
    if (this.state.fixedHole) return;
    const max = this.state.course.holes.length;
    const hole = Math.min(Math.max(n, 1), max);
    this.set({ round: jumpToHole(this.state.round, hole) });
    this.recompute();
  }

  async staffUnlock() {
    await this.cart.unlock();
    this.set({ cartLocked: false });
  }

  /** Returnerer false hvis låsing ble avvist (bilen kjører). */
  async staffLock(): Promise<boolean> {
    try {
      await this.cart.lock();
      this.set({ cartLocked: true });
      return true;
    } catch (e) {
      if (e instanceof UnsafeLockError) return false;
      throw e;
    }
  }

  /**
   * Spilleren avslutter runden. Bilen låses IKKE her: runden merkes som ferdig, og den vanlige
   * låseregelen (lockPolicy) låser bilen når den står parkert ved klubbhuset.
   */
  endRound() {
    const s = this.state;
    if (s.phase !== "round" || s.round.finishedAt != null) return;
    this.set({ round: { ...s.round, finishedAt: this.services.clock.now() }, offerOpen: false });
    void this.checkAutoLock();
  }

  /** Angrer «Avslutt runden» så lenge bilen ikke er låst. */
  resumeRound() {
    const s = this.state;
    if (s.phase !== "round" || s.round.finishedAt == null) return;
    this.set({ round: { ...s.round, finishedAt: null } });
  }

  openOffer() {
    if (this.state.phase === "round") this.set({ offerOpen: true, offerShown: true });
  }

  closeOffer() {
    this.set({ offerOpen: false });
  }

  /** Når spillerne ventes ved klubbhuset med gjeldende tempo. */
  pickupEstimate(): number {
    const s = this.state;
    const now = this.services.clock.now();
    const after = s.course.turnOrder?.pickupAfterHole ?? 9;
    return estimatePickupAt(s.course.holes, s.round.currentHole, minutesOnCurrentHole(s.round, s.course, now), now, after);
  }

  /** Når runden ventes ferdig (etter siste hull) med gjeldende tempo. */
  finishEstimate(): number {
    const s = this.state;
    const now = this.services.clock.now();
    return estimatePickupAt(s.course.holes, s.round.currentHole, minutesOnCurrentHole(s.round, s.course, now), now, s.course.holes.length);
  }

  /**
   * Betaler på skjermen og sender bestillingen til kafé/proshop (rekkefølgen står i lib/services/checkout.ts).
   * `pickupAt` er hentetiden kunden valgte (ellers estimatet). `opts.signal` avbryter mens betalingen venter.
   */
  async checkout(lines: OrderLine[], method: PaymentMethod, pickupAt?: number, opts: PaymentOptions = {}): Promise<CheckoutResult> {
    const session = this.state.session;
    if (!session || lines.length === 0) return { ok: false, reason: "order" };
    const menu = await this.services.orders.getMenu().catch(() => []);
    const amountNok = basketTotal(Object.fromEntries(lines.map((l) => [l.itemId, l.quantity])), menu);
    const res = await payAndPlaceOrder(this.services, { session, lines, amountNok, pickupAt: pickupAt ?? this.pickupEstimate(), method, ...opts });
    if (!res.ok) return res;
    const { order } = res;
    const t = getDictionary();
    const summary = order.lines.map((l) => `${l.quantity} × ${l.name}`).join(", ");
    const note: ClubMessage = {
      id: `order-${order.id}`,
      type: "info",
      priority: "low",
      text: fmt(t.order.historyLine, { items: summary, time: formatTime(order.pickupAt), sum: order.totalNok, method: t.order.method[method] }),
      createdAt: order.createdAt,
      source: "system",
    };
    // Kvitteringen legges i meldingshistorikken (allerede lest – den skal ikke sprette opp).
    this.set({ orders: [...this.state.orders, order], messages: [...this.state.messages, note], acknowledged: { ...this.state.acknowledged, [note.id]: true } });
    return res;
  }

  async endSession() {
    const id = this.state.session?.id;
    this.services.simulation?.pause();
    this.set({ phase: "locked", session: null, rentalNotice: null, driving: false, round: initialRound(), offerOpen: false, lengths: {}, reach: SAFETY_DEFAULTS.maxReachMeters, tournament: false, ...NEW_ROUND });
    this.services.playThrough.clear();
    this.services.emergency.reset();
    this.syncSim();
    if (id) await this.services.booking.endSession(id).catch(() => {});
  }

  // ---------- demo ----------

  demo = {
    askFromBehind: () => this.services.demo?.askFromBehind(),
    play: () => {
      this.services.simulation?.play();
      this.syncSim();
    },
    pause: () => {
      this.services.simulation?.pause();
      this.syncSim();
    },
    setSpeed: (m: number) => {
      this.services.simulation?.setSpeed(m);
      this.syncSim();
    },
    jumpToHole: (n: number) => {
      this.services.simulation?.jumpToHole(n);
      const round = { ...jumpToHole(this.state.round, n) };
      // Har vi hoppet forbi tee 1, regn runden som startet nå.
      if (n > 1 && round.firstTee !== "left") Object.assign(round, { firstTee: "left", leftFirstTeeAt: this.services.clock.now() });
      this.set({ round });
      this.recompute();
    },
    jumpToClubhouse: () => {
      this.services.simulation?.jumpToClubhouse();
      this.recompute();
    },
    sendMessage: (type: ClubMessage["type"]) => this.services.demo?.sendMessage(type),
    setBattery: (level: number) => {
      this.services.demo?.setBattery(level);
      void this.refreshBattery();
    },
    setExtraPace: (min: number) => {
      this.set({ demo: { ...this.state.demo, extraPaceMinutes: min } });
      this.recompute();
    },
    setQueued: (q: boolean) => {
      this.services.demo?.setQueued(q);
      this.set({ demo: { ...this.state.demo, queued: q } });
    },
    setHazard: (kind: "walker" | "greenkeeper", on: boolean) => {
      this.services.demo?.setHazard(kind, on);
      this.set({ demo: { ...this.state.demo, hazards: { ...this.state.demo.hazards, [kind]: on } } });
    },
    setScenario: (scenario: DemoScenario) => {
      this.services.demo?.setScenario(scenario);
      this.set({ demo: { ...this.state.demo, scenario } });
    },
    setPlace: (place: DemoPlace) => {
      this.services.demo?.setPlace(place);
      this.set({ demo: { ...this.state.demo, place } });
    },
    rentalEndsIn: (minutes: number) => {
      const s = this.state.session;
      if (!s) return;
      const now = this.services.clock.now();
      this.set({
        session: { ...s, validTo: now + minutes * MIN },
        rentalWarned: false,
        rentalExpiredShown: false,
        rentalNotice: null,
      });
      this.tick();
    },
  };

  // ---------- interne hendelser ----------

  private onFix(fix: LocationFix) {
    const s = this.state;
    const speedKmh = kmh(fix.speedMps);
    const patch: Partial<RuntimeState> = {
      fix,
      speedKmh,
      gpsError: null,
      stationarySince: nextStationarySince(s.stationarySince, speedKmh, fix.timestamp),
      driving: nextDrivingMode(s.driving, speedKmh),
    };
    if (s.phase === "round" && !s.fixedHole) patch.round = updateRound(s.round, s.course, fix.position, fix.timestamp);
    this.set(patch);
    this.recompute();
  }

  private onMessage(m: ClubMessage) {
    if (!this.state.session) return; // ingen i bilen – ingenting å vise
    if (this.state.messages.some((x) => x.id === m.id)) return; // uleste meldinger fra portalen kommer flere ganger
    this.set({ messages: [...this.state.messages, m] });
  }

  private onCourseStatus(cs: CourseStatus) {
    this.set({ courseStatus: cs });
    this.recompute();
  }

  private readWeather() {
    const weather = this.services.weather.snapshot(this.state.course.center) ?? null;
    if (weather !== this.state.weather) this.set({ weather });
  }

  private async refreshBattery() {
    const battery = await this.services.cart.getBattery().catch(() => null);
    if (battery !== this.state.battery) this.set({ battery });
  }

  private syncSim() {
    const sim = this.services.simulation;
    if (sim) this.set({ sim: { playing: sim.isPlaying(), speed: sim.getSpeed() } });
  }

  private tick() {
    this.set({ now: this.services.clock.now() });
    this.keepDemoOnSchedule();
    this.readWeather();
    this.recompute();
    this.checkRental();
    this.checkOffer();
    void this.checkAutoLock();
  }

  /** Bestilling til runding: tilbudet kommer én gang, når bilen står stille på hullet banen har valgt. */
  private checkOffer() {
    const s = this.state;
    const cfg = s.course.turnOrder;
    if (!cfg || s.phase !== "round" || s.session?.kind !== "guest" || s.offerShown || s.driving || s.round.finishedAt != null) return;
    if (s.round.currentHole !== cfg.promptHole) return;
    const sinceStart = this.services.clock.now() - (s.session.startedAt ?? 0);
    if (sinceStart < OFFER_DELAY_MS) return;
    this.set({ offerOpen: true, offerShown: true });
  }

  /**
   * Tee-demo: bilen står på samme hull hele tiden. For at tempoet ikke skal «sakke akterut» mens
   * demoen står på, holdes runden i rute (tid på hullet stopper ett minutt før måltiden).
   */
  private keepDemoOnSchedule() {
    const s = this.state;
    if (!s.fixedHole || s.phase !== "round" || s.round.finishedAt != null) return;
    const now = this.services.clock.now();
    const limit = getHole(s.course, s.fixedHole).targetMinutes - 1;
    if (s.round.currentHole !== s.fixedHole || minutesOnCurrentHole(s.round, s.course, now) > limit) {
      const fresh = s.round.currentHole !== s.fixedHole;
      this.set({ round: roundOnSchedule(s.course, s.fixedHole, now, fresh ? 2 : limit) });
    }
  }

  /** Beregner avledet tilstand: SafeGolf-status og pace. */
  private recompute() {
    const s = this.state;
    const hole = getHole(s.course, s.round.currentHole);
    const entities = s.courseStatus?.entities ?? [];
    const safety = assessSafety(hole, s.fix?.position ?? null, entities, { maxReachMeters: s.reach });
    const groupAhead = s.courseStatus?.groupAhead ?? null;
    const groupAheadDistanceMeters =
      groupAhead && s.fix ? Math.round(distance(s.fix.position, groupAhead.position)) : null;

    const pace =
      s.phase === "round" && s.session
        ? evaluatePace({
            holes: s.course.holes,
            now: this.services.clock.now(),
            leftFirstTeeAt: s.round.leftFirstTeeAt,
            bookingTeeTime: s.session.teeTime,
            currentHole: s.round.currentHole,
            completions: s.round.completions,
            groupAheadDistanceMeters,
            extraDeltaMinutes: s.demo.extraPaceMinutes,
          })
        : s.pace;

    const patch: Partial<RuntimeState> = { safety, pace };

    // Tempo-melding når status går over til «bak» (aldri ved kø), maks hvert 15. min.
    const now = this.services.clock.now();
    if (pace.shouldNotify && !s.pace.shouldNotify && (s.lastPaceNoticeAt == null || now - s.lastPaceNoticeAt > PACE_NOTICE_COOLDOWN)) {
      const t = getDictionary();
      patch.lastPaceNoticeAt = now;
      patch.messages = [
        ...s.messages,
        { id: `pace-${now}`, type: "pace", priority: "high", text: fmt(t.pace.behindMessage, { n: pace.deltaMinutes }), createdAt: now, source: "system" },
      ];
    }
    this.set(patch);
  }

  private checkRental() {
    const s = this.state;
    if (s.phase !== "round" || !s.session) return;
    const now = this.services.clock.now();
    const left = s.session.validTo - now;
    if (left <= 0 && !s.rentalExpiredShown) this.set({ rentalNotice: "expired", rentalExpiredShown: true, rentalWarned: true });
    else if (left > 0 && left <= RENTAL_WARNING_MINUTES * MIN && !s.rentalWarned) this.set({ rentalNotice: "warning", rentalWarned: true });
  }

  private lockContext(): LockContext {
    const s = this.state;
    const now = this.services.clock.now();
    const expired = !!s.session && now >= s.session.validTo;
    return {
      now,
      speedKmh: s.speedKmh,
      lastFixAt: s.fix?.timestamp ?? null,
      stationarySince: s.stationarySince,
      insideClubhouse: s.fix ? isInside(s.fix.position, s.course.clubhouse) : false,
      rentalOver: expired || s.round.finishedAt != null,
      rentalEndedAt: expired ? s.session!.validTo : s.round.finishedAt,
    };
  }

  private locking = false;

  /** Automatisk låsing – se SIKKERHETSREGELEN i lib/domain/lockPolicy.ts. */
  private async checkAutoLock() {
    const s = this.state;
    if (this.locking || s.phase !== "round" || s.session?.kind !== "guest") return;
    if (!shouldAutoLock(this.lockContext()).allowed) return;
    this.locking = true;
    try {
      await this.cart.lock(); // går gjennom GuardedCartController (dobbeltsjekk)
      await this.endSession();
      this.set({ cartLocked: true, lockedNotice: true });
    } catch (e) {
      if (!(e instanceof UnsafeLockError)) console.error(e);
    } finally {
      this.locking = false;
    }
  }

  // ---------- lagring (overlever omstart i kiosk) ----------

  private persist() {
    const { phase, session, round, attempts, acknowledged, messages, rentalWarned, rentalExpiredShown, offerShown, orders, lengths, reach, tournament, tee, game, tournamentEntry } = this.state;
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ phase, session, round, attempts, acknowledged, messages, rentalWarned, rentalExpiredShown, offerShown, orders, lengths, reach, tournament, tee, game, tournamentEntry }));
    } catch {
      /* ignorer */
    }
  }

  private restore() {
    try {
      if (typeof localStorage === "undefined") return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<RuntimeState>;
      this.state = { ...this.state, ...saved, cartLocked: saved.phase !== "round", fixedHole: this.state.fixedHole, demo: this.state.demo };
    } catch {
      /* ignorer korrupt lagring */
    }
  }
}

