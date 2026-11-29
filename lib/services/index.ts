/**
 * ÉTT sted der implementasjoner velges. UI bruker bare `getServices()`.
 *
 *   NEXT_PUBLIC_DEMO_MODE=true        → mock-tjenester + demopanel
 *   NEXT_PUBLIC_LOCATION_SOURCE=gps   → ekte GPS (også i demo)
 *
 * TODO(fase 2): bytt Mock* med Supabase*-klassene når DEMO_MODE=false.
 */
import { env } from "@/lib/config/env";
import { GolfBoxScoreAdapter } from "./real/golfBoxAdapter";
import { BrowserGeolocationProvider } from "./real/browserGeolocation";
import { Esp32CartController } from "./real/esp32Cart";
import { SupabaseBookingService } from "./real/supabaseBooking";
import { SupabaseMessageService } from "./real/supabaseMessages";
import { ApiCourseStatusService } from "./real/apiCourseStatus";
import { systemClock } from "./real/systemClock";
import { LocalScoreService } from "./mock/localScore";
import { MockBookingService } from "./mock/mockBooking";
import { MockCartController } from "./mock/mockCart";
import { MockCourseStatusService } from "./mock/mockCourseStatus";
import { MockMessageService } from "./mock/mockMessages";
import { SimClock } from "./mock/simClock";
import { SimulatedLocationProvider } from "./mock/simulatedLocation";
import { StaticCourseRepository } from "./mock/staticCourses";
import type { Services } from "./types";

export type { Services } from "./types";

const DEMO_TEXT = {
  info: "Kafeen er åpen til kl. 18. Velkommen innom etter runden!",
  pace: "Hold tempoet oppe – det er fullt på banen i dag.",
  weather: "LYNFARE! Avbryt spillet og kjør til nærmeste ly eller klubbhuset.",
} as const;

function createServices(): Services {
  const courses = new StaticCourseRepository();
  const course = courses.getCourseSync(env.courseId);

  if (!env.demoMode) {
    return {
      mode: "production",
      clock: systemClock,
      booking: new SupabaseBookingService(),
      cart: new Esp32CartController(),
      location: new BrowserGeolocationProvider(),
      simulation: null,
      messages: new SupabaseMessageService(),
      courseStatus: new ApiCourseStatusService(),
      scores: new LocalScoreService(),
      scoreSubmission: new GolfBoxScoreAdapter(),
      courses,
      demo: null,
    };
  }

  const clock = new SimClock();
  const sim = env.locationSource === "simulated" ? new SimulatedLocationProvider(course, clock, env.simSpeed) : null;
  const cart = new MockCartController();
  const messages = new MockMessageService(clock);
  const courseStatus = new MockCourseStatusService(course, clock, sim);

  return {
    mode: "demo",
    clock,
    booking: new MockBookingService(clock),
    cart,
    location: sim ?? new BrowserGeolocationProvider(),
    simulation: sim,
    messages,
    courseStatus,
    scores: new LocalScoreService(),
    scoreSubmission: new GolfBoxScoreAdapter(),
    courses,
    demo: {
      sendMessage: (type, text) => messages.send(type, text ?? DEMO_TEXT[type]),
      setBattery: (level) => {
        cart.battery = level;
      },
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
