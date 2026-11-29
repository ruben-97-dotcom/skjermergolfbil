import type { Course, LocationFix } from "@/lib/domain/types";
import type { LocationProvider, SimulationControls, Unsubscribe } from "../types";
import type { SimClock } from "./simClock";
import { SimRoute } from "./simRoute";

const TICK_MS = 250;

/**
 * Simulert GPS: kjører bilen langs SimRoute. Simulert tid følger SimClock,
 * som går 1×/5×/20× mens simuleringen spiller.
 */
export class SimulatedLocationProvider implements LocationProvider, SimulationControls {
  readonly kind = "simulated" as const;
  readonly route: SimRoute;
  private listeners = new Set<(fix: LocationFix) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private speed: number;
  private elapsed = 0;
  private lastClock: number;

  constructor(course: Course, private clock: SimClock, initialSpeed = 5) {
    this.route = new SimRoute(course);
    this.speed = initialSpeed;
    this.lastClock = clock.now();
  }

  start() {
    if (this.timer) return;
    this.lastClock = this.clock.now();
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.emit();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  subscribe(cb: (fix: LocationFix) => void): Unsubscribe {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  play() {
    this.lastClock = this.clock.now();
    this.playing = true;
    this.clock.setRate(this.speed);
  }

  pause() {
    this.tick();
    this.playing = false;
    this.clock.setRate(1);
  }

  isPlaying() {
    return this.playing;
  }

  setSpeed(multiplier: number) {
    this.tick();
    this.speed = multiplier;
    if (this.playing) this.clock.setRate(multiplier);
  }

  getSpeed() {
    return this.speed;
  }

  jumpToHole(hole: number) {
    this.elapsed = this.route.holeStartMs(hole);
    this.emit();
  }

  jumpToClubhouse() {
    this.elapsed = this.route.clubhouseArrivalMs() + 1;
    this.emit();
  }

  getElapsedMs() {
    return this.elapsed;
  }

  private tick() {
    const now = this.clock.now();
    if (this.playing) this.elapsed = Math.min(this.elapsed + (now - this.lastClock), this.route.durationMs - 1);
    this.lastClock = now;
    this.emit();
  }

  private emit() {
    const p = this.route.pointAt(this.elapsed);
    const fix: LocationFix = {
      position: p.position,
      speedMps: this.playing ? p.speedMps : 0,
      headingDeg: p.headingDeg,
      accuracyMeters: 3,
      timestamp: this.clock.now(),
    };
    this.listeners.forEach((l) => l(fix));
  }
}
