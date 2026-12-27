/**
 * Tee-demo: bilen står på tee på ett hull (NEXT_PUBLIC_DEMO_HOLE), og folk simuleres ute på hullet
 * slik SafeGolf-appen gjør i sin demo: en firerball i landingsområdet som rører litt på seg –
 * sakte nok til at tallet ikke hopper. Scenen står fast til den byttes i demopanelet.
 */
import { getHole } from "@/lib/domain/course";
import { distanceMeters, lerp } from "@/lib/domain/geo";
import { pinPlacement } from "@/lib/domain/green";
import { fromHoleFrame, fromHoleLine, toHoleFrame, type HolePoint } from "@/lib/domain/holeFrame";
import type { Course, CourseEntity, CourseStatus, LatLng, LocationFix } from "@/lib/domain/types";
import type { Clock, CourseStatusService, LocationProvider, Unsubscribe } from "../types";

export type TeeScenario = "fairway" | "green" | "clear" | "auto";
export type DemoPlace = "tee" | "clubhouse";

/** Meter fra bakerste tee og til siden for spillelinja (samme gruppe som appens demo for hull 8). */
const FAIRWAY: HolePoint[] = [
  { langs: 148, side: -7 },
  { langs: 155, side: 5 },
  { langs: 162, side: -2 },
  { langs: 170, side: 9 },
];
/** Rundt flagget: andel av avstanden tee→flagg, og meter til siden. */
const GREEN: { part: number; side: number }[] = [
  { part: 0.975, side: -4 },
  { part: 0.99, side: 5 },
  { part: 1.0, side: -2 },
  { part: 1.012, side: 3 },
];
/** DEMODATA: dagens pinner – meter forbi midten av green og til høyre for den. Faller den utenfor greenen, står den i midten. */
const PINS_TODAY: HolePoint[] = [{ langs: 6, side: 4.5 }, { langs: -5, side: -4 }, { langs: 4, side: -5 }, { langs: -4, side: 4 }];
export function demoPins(course: Course): Record<number, LatLng> {
  return Object.fromEntries(
    course.holes.map((h) => {
      const from = h.line?.at(-2) ?? h.tee;
      const flag = h.green.middle;
      const p = PINS_TODAY[h.number % 4]!;
      const pin = fromHoleFrame(from, flag, { langs: distanceMeters(from, flag) + p.langs, side: p.side });
      const frame = (q: LatLng) => toHoleFrame(from, flag, q);
      return [h.number, h.green.outline && !pinPlacement(h.green.outline.map(frame), frame(pin)) ? flag : pin];
    }),
  );
}
const STAFF = { greenkeeper: { part: 0.6, side: -11 }, walker: { part: 0.93, side: 30 } };

/** Bilen står stille – på tee (eller ved klubbhuset, for å vise innlevering og låsing). */
export class FixedLocationProvider implements LocationProvider {
  readonly kind = "simulated" as const;
  place: DemoPlace = "tee";
  private listeners = new Set<(fix: LocationFix) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private course: Course, private hole: number, private clock: Clock) {}

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.emit(), 1000);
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
  setPlace(place: DemoPlace) {
    this.place = place;
    this.emit();
  }
  position(): LatLng {
    return this.place === "tee" ? getHole(this.course, this.hole).tee : this.course.clubhouse.center;
  }
  private emit() {
    const fix: LocationFix = { position: this.position(), speedMps: 0, headingDeg: null, accuracyMeters: 3, timestamp: this.clock.now() };
    this.listeners.forEach((l) => l(fix));
  }
}

export class TeeDemoCourseStatus implements CourseStatusService {
  scenario: TeeScenario = "fairway";
  hazards = { walker: false, greenkeeper: false };
  private listeners = new Set<(s: CourseStatus) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Samme objekt hver gang, så skjermen ikke tegner på nytt hvert sekund. */
  private pins: Record<number, LatLng>;
  private pinsAt: number;

  constructor(private course: Course, private hole: number, private clock: Clock) {
    this.pins = demoPins(course);
    this.pinsAt = clock.now() - 47 * 60_000;
  }

  subscribe(cb: (s: CourseStatus) => void): Unsubscribe {
    this.listeners.add(cb);
    if (!this.timer) this.timer = setInterval(() => this.emit(), 1000);
    this.emit();
    return () => {
      this.listeners.delete(cb);
      if (this.listeners.size === 0 && this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    };
  }

  emit() {
    const status = this.compute(this.clock.now());
    this.listeners.forEach((l) => l(status));
  }

  /** Hvilken scene som vises nå. «auto» veksler: fairway → green → fritt, tre minutter per runde. */
  sceneAt(now: number): { scene: "fairway" | "green" | "clear"; walk: number } {
    if (this.scenario !== "auto") return { scene: this.scenario, walk: 0 };
    const t = (now / 1000) % 180;
    if (t < 75) return { scene: "fairway", walk: 0 };
    if (t < 105) return { scene: "green", walk: 1 - (t - 75) / 30 }; // går fra fairway inn mot green
    if (t < 140) return { scene: "green", walk: 0 };
    return { scene: "clear", walk: 0 };
  }

  compute(now: number): CourseStatus {
    const h = getHole(this.course, this.hole);
    const flag = h.green.middle;
    const line = h.line ?? [h.tee, flag];
    const length = line.slice(1).reduce((s, p, i) => s + distanceMeters(line[i]!, p), 0);
    const at = (p: HolePoint) => fromHoleLine(line, p);
    const t = now / 1000;
    const entities: CourseEntity[] = [];
    let groupAhead: CourseEntity | null = null;

    const { scene, walk } = this.sceneAt(now);
    if (scene !== "clear") {
      const members = FAIRWAY.map((f, i) => {
        // Folk står aldri helt stille: de går rundt ballen og ser mot green.
        const sway = { langs: Math.sin(t / 9 + i * 1.9) * 1.4, side: Math.sin(t / 5.5 + i * 2.3) * 0.9 };
        const g = GREEN[i]!;
        const onGreen = { langs: g.part * length, side: g.side };
        const base = scene === "fairway" ? f : { langs: onGreen.langs + (f.langs - onGreen.langs) * walk, side: onGreen.side + (f.side - onGreen.side) * walk };
        return at({ langs: base.langs + sway.langs, side: base.side + sway.side });
      });
      const rearmost = [...members].sort((a, b) => distanceMeters(h.tee, a) - distanceMeters(h.tee, b))[0]!;
      groupAhead = { id: "group-ahead", kind: "group", position: rearmost, holeNumber: h.number, playerCount: members.length, members, inBlindSpot: h.blindSpot && scene === "fairway" };
      entities.push(groupAhead);
    }
    if (this.hazards.greenkeeper) {
      const s = STAFF.greenkeeper;
      entities.push({ id: "greenkeeper", kind: "greenkeeper", position: at({ langs: s.part * length + Math.sin(t / 7) * 1.5, side: s.side }), holeNumber: h.number, inBlindSpot: h.blindSpot });
    }
    if (this.hazards.walker) {
      const s = STAFF.walker;
      entities.push({ id: "walker", kind: "walker", position: lerp(at({ langs: s.part * length, side: s.side }), at({ langs: s.part * length, side: s.side - 6 }), (Math.sin(t / 11) + 1) / 2), holeNumber: h.number, inBlindSpot: false });
    }
    return { groupAhead, entities, cameraOnline: true, pins: this.pins, pinsAt: this.pinsAt, updatedAt: now };
  }
}
