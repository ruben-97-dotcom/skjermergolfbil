/**
 * ÉTT sted der implementasjoner velges. UI bruker bare `getServices()`.
 *
 *   NEXT_PUBLIC_DEMO_MODE=true        → mock-tjenester + demopanel
 *   NEXT_PUBLIC_LOCATION_SOURCE=gps   → ekte GPS (også i demo)
 *   NEXT_PUBLIC_DEMO_HOLE=9           → tee-demo: bilen står på tee på hull 9 med folk i fairway
 *
 * TODO(fase 2): bytt Mock* med Supabase*-klassene når DEMO_MODE=false.
 */
import { env } from "@/lib/config/env";
import { GolfBoxScoreAdapter } from "./real/golfBoxAdapter";
import { BrowserGeolocationProvider } from "./real/browserGeolocation";
import { Esp32CartController } from "./real/esp32Cart";
import { SupabaseBookingService } from "./real/supabaseBooking";
import { SupabaseMessageService } from "./real/supabaseMessages";
import { SupabaseOrderService } from "./real/supabaseOrders";
import { PortalClubLink } from "./real/portalClubLink";
import { BackendPaymentService } from "./real/payments";
import { ApiCourseStatusService } from "./real/apiCourseStatus";
import { YrWeatherService } from "./real/yrWeather";
import { noEmergency, noPlayThrough, noTournaments } from "./real/notConnected";
import { DemoEmergency, DemoPlayThrough, DemoTournaments } from "./mock/roundTools";
import { systemClock } from "./real/systemClock";
import { DemoClubLink } from "./mock/demoClubLink";
import { LocalScoreService } from "./mock/localScore";
import { MockBookingService } from "./mock/mockBooking";
import { MockCartController } from "./mock/mockCart";
import { MockCourseStatusService } from "./mock/mockCourseStatus";
import { MockMessageService } from "./mock/mockMessages";
import { MockOrderService } from "./mock/mockOrders";
import { MockPaymentService } from "./mock/mockPayments";
import { SimClock } from "./mock/simClock";
import { SimulatedLocationProvider } from "./mock/simulatedLocation";
import { StaticCourseRepository } from "./mock/staticCourses";
import { FixedLocationProvider, TeeDemoCourseStatus } from "./mock/teeDemo";
import type { Services, WeatherService } from "./types";

export type { Services } from "./types";

/** Hvor lenge etter rundestart demoen sender en melding fra klubben. */
const DEMO_MESSAGE_DELAY_MS = 40_000;

const DEMO_TEXT = {
  info: "Greenkeeperne klipper greenene på hull 12–14 fram til kl. 15. Vis hensyn, og vent på klarsignal før du slår.",
  pace: "Hold tempoet oppe – det er fullt på banen i dag.",
  weather: "LYNFARE! Avbryt spillet og kjør til nærmeste ly eller klubbhuset.",
} as const;

function createServices(): Services {
  const courses = new StaticCourseRepository();
  const course = courses.getCourseSync(env.courseId);

  // Den statiske demosiden har ingen server å hente været fra.
  const weather: WeatherService = env.assetBase ? { snapshot: () => null, subscribe: () => () => {} } : new YrWeatherService(systemClock);

  if (!env.demoMode) {
    const location = new BrowserGeolocationProvider();
    return {
      mode: "production",
      clock: systemClock,
      booking: new SupabaseBookingService(),
      cart: new Esp32CartController(),
      location,
      simulation: null,
      messages: new SupabaseMessageService(),
      courseStatus: new ApiCourseStatusService(),
      scores: new LocalScoreService(),
      scoreSubmission: new GolfBoxScoreAdapter(),
      orders: new SupabaseOrderService(),
      payments: new BackendPaymentService(),
      clubLink: new PortalClubLink(systemClock, location),
      weather,
      playThrough: noPlayThrough,
      emergency: noEmergency,
      tournaments: noTournaments,
      courses,
      demo: null,
    };
  }

  const clock = new SimClock();
  const cart = new MockCartController();
  const messages = new MockMessageService(clock);
  const playThrough = new DemoPlayThrough(clock);
  const shared = {
    mode: "demo" as const,
    clock,
    booking: new MockBookingService(clock),
    cart,
    messages,
    scores: new LocalScoreService(),
    scoreSubmission: new GolfBoxScoreAdapter(),
    orders: new MockOrderService(clock),
    payments: new MockPaymentService(clock),
    weather,
    playThrough,
    emergency: new DemoEmergency(clock),
    tournaments: new DemoTournaments(),
    courses,
  };
  let demoMessageTimer: ReturnType<typeof setTimeout> | null = null;
  const baseDemo = {
    askFromBehind: () => playThrough.askFromBehind(),
    sendMessage: (type: "info" | "pace" | "weather", text?: string) => messages.send(type, text ?? DEMO_TEXT[type]),
    setBattery: (level: number) => {
      cart.battery = level;
    },
    // Viser hvordan en melding fra klubben ser ut: kommer av seg selv en stund etter at runden er startet.
    onRoundStart: () => {
      if (demoMessageTimer) clearTimeout(demoMessageTimer);
      demoMessageTimer = setTimeout(() => messages.send("info", DEMO_TEXT.info), DEMO_MESSAGE_DELAY_MS);
    },
  };

  // Tee-demo: bilen står på tee på ett hull, og folk simuleres ute på hullet.
  if (env.demoHole && env.locationSource === "simulated") {
    const location = new FixedLocationProvider(course, env.demoHole, clock);
    const courseStatus = new TeeDemoCourseStatus(course, env.demoHole, clock);
    return {
      ...shared,
      location,
      clubLink: new DemoClubLink(systemClock, location),
      simulation: null,
      courseStatus,
      demo: {
        ...baseDemo,
        fixedHole: env.demoHole,
        setScenario: (sc) => {
          courseStatus.scenario = sc;
          courseStatus.emit();
        },
        setPlace: (pl) => location.setPlace(pl),
        setQueued: () => {},
        isQueued: () => false,
        setHazard: (kind, on) => {
          courseStatus.hazards[kind] = on;
          courseStatus.emit();
        },
        hazards: () => ({ ...courseStatus.hazards }),
      },
    };
  }

  // Simulert kjøring over hele banen (eller ekte GPS i demomodus).
  const sim = env.locationSource === "simulated" ? new SimulatedLocationProvider(course, clock, env.simSpeed) : null;
  const courseStatus = new MockCourseStatusService(course, clock, sim);
  const location = sim ?? new BrowserGeolocationProvider();
  return {
    ...shared,
    location,
    clubLink: new DemoClubLink(systemClock, location),
    simulation: sim,
    courseStatus,
    demo: {
      ...baseDemo,
      fixedHole: null,
      setScenario: () => {},
      setPlace: () => {},
      setQueued: (q) => {
        courseStatus.queued = q;
        courseStatus.emit();
      },
      isQueued: () => courseStatus.queued,
      setHazard: (kind, on) => {
        courseStatus.hazards[kind] = on;
        courseStatus.emit();
      },
      hazards: () => ({ ...courseStatus.hazards }),
    },
  };
}

let instance: Services | null = null;

/** Klient-singleton. Kall bare fra klientkomponenter. */
export function getServices(): Services {
  if (!instance) instance = createServices();
  return instance;
}

export function getDefaultCourse() {
  return new StaticCourseRepository().getCourseSync(env.courseId);
}
