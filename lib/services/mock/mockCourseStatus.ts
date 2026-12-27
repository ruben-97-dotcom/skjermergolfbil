/**
 * Mock av SafeGolf-status: en virtuell gruppe kjører samme rute ~9 min foran
 * (1 min i «står i kø»), og demopanelet kan sette ut turgåere/greenkeeper på
 * hullet bilen spiller. I produksjon kommer dette fra kameraer/sporing.
 */
import { getHole } from "@/lib/domain/course";
import { bearingDeg, distanceMeters, lerp, offset } from "@/lib/domain/geo";
import type { Course, CourseEntity, CourseStatus, LatLng } from "@/lib/domain/types";
import type { Clock, CourseStatusService, Unsubscribe } from "../types";
import type { SimulatedLocationProvider } from "./simulatedLocation";
import { demoPins } from "./teeDemo";
import type { RoutePoint } from "./simRoute";

const MIN = 60_000;

export class MockCourseStatusService implements CourseStatusService {
  private listeners = new Set<(s: CourseStatus) => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  queued = false;
  private readonly pins: Record<number, LatLng>;
  private readonly pinsAt: number;
  hazards = { walker: false, greenkeeper: false };

  constructor(private course: Course, private clock: Clock, private sim: SimulatedLocationProvider | null) {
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
    const status = this.compute();
    this.listeners.forEach((l) => l(status));
  }

  private compute(): CourseStatus {
    const entities: CourseEntity[] = [];
    let groupAhead: CourseEntity | null = null;

    if (this.sim) {
      const route = this.sim.route;
      const elapsed = this.sim.getElapsedMs();
      if (this.queued) {
        groupAhead = this.queuedGroup(route.pointAt(elapsed));
      } else {
        const t = elapsed + 9 * MIN;
        if (t < route.clubhouseArrivalMs()) {
          const p = route.pointAt(t);
          const hole = p.holeNumber ? getHole(this.course, p.holeNumber) : null;
          groupAhead = {
            id: "group-ahead",
            kind: "group",
            position: p.position,
            holeNumber: p.holeNumber,
            playerCount: 3,
            inBlindSpot: !!hole?.blindSpot && (p.phase === "fairway" || p.phase === "green"),
          };
        }
      }
      if (groupAhead) entities.push(groupAhead);

      const myHole = route.pointAt(elapsed).holeNumber;
      if (myHole) {
        const h = getHole(this.course, myHole);
        const heading = bearingDeg(h.tee, h.green.middle);
        if (this.hazards.walker) {
          entities.push({ id: "walker", kind: "walker", position: offset(lerp(h.tee, h.green.middle, 0.8), heading + 90, 25), holeNumber: h.number, inBlindSpot: h.blindSpot });
        }
        if (this.hazards.greenkeeper) {
          entities.push({ id: "greenkeeper", kind: "greenkeeper", position: offset(lerp(h.tee, h.green.middle, 0.6), heading - 90, 10), holeNumber: h.number, inBlindSpot: h.blindSpot });
        }
      }
    }
    return { groupAhead, entities, cameraOnline: true, pins: this.pins, pinsAt: this.pinsAt, updatedAt: this.clock.now() };
  }

  /** «Står i kø»: gruppen foran står ~70 m foran bilen i spilleretningen. */
  private queuedGroup(me: RoutePoint): CourseEntity | null {
    if (me.holeNumber == null) return null;
    const beforeGreen = me.phase === "toFirstTee" || me.phase === "tee" || me.phase === "fairway";
    const holeNo = beforeGreen ? me.holeNumber : me.holeNumber + 1;
    if (holeNo > this.course.holes.length) return null;
    const h = getHole(this.course, holeNo);
    const from = beforeGreen ? me.position : h.tee;
    const toGreen = distanceMeters(from, h.green.middle);
    const position = offset(from, bearingDeg(from, h.green.middle), Math.min(70, toGreen));
    return { id: "group-ahead", kind: "group", position, holeNumber: holeNo, playerCount: 3, inBlindSpot: h.blindSpot };
  }
}
