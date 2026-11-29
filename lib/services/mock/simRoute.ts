/**
 * Bygger en forhåndsdefinert kjørerute over banen fra banedataene:
 * klubbhus → tee 1 → (stopp på tee → fairway → ved green → neste tee) × 18 → klubbhus.
 * Stoppene er dimensjonert slik at hvert hull tar omtrent måltiden.
 */
import { bearingDeg, distanceMeters, lerp, offset } from "@/lib/domain/geo";
import type { Course, LatLng } from "@/lib/domain/types";

const DRIVE_KMH = 16;
const MIN = 60_000;

export interface RouteSegment {
  kind: "drive" | "stop";
  from: LatLng;
  to: LatLng;
  startMs: number;
  endMs: number;
  holeNumber: number | null; // null = til/fra klubbhuset
  phase: "toFirstTee" | "tee" | "fairway" | "green" | "toNextTee" | "toClubhouse";
}

export interface RoutePoint {
  position: LatLng;
  speedMps: number;
  headingDeg: number;
  holeNumber: number | null;
  phase: RouteSegment["phase"];
}

export class SimRoute {
  readonly segments: RouteSegment[] = [];
  private t = 0;

  constructor(private course: Course, private paceFactor = 0.97) {
    const holes = course.holes;
    this.drive(course.clubhouse.center, holes[0]!.tee, 1, "toFirstTee");
    holes.forEach((h, i) => {
      const next = holes[i + 1];
      const nextPoint = next ? next.tee : course.clubhouse.center;
      const heading = bearingDeg(h.tee, h.green.middle);
      const fairway = offset(lerp(h.tee, h.green.middle, 0.55), heading + 90, 12);
      // Parker ved greenen på siden som ligger lengst fra neste tee.
      const sides = [offset(h.green.front, heading - 90, 22), offset(h.green.front, heading + 90, 22)];
      const parking = sides.sort((a, b) => distanceMeters(b, nextPoint) - distanceMeters(a, nextPoint))[0]!;

      const driveMs = [distanceMeters(h.tee, fairway), distanceMeters(fairway, parking), distanceMeters(parking, nextPoint)]
        .map((m) => this.driveDuration(m))
        .reduce((a, b) => a + b, 0);
      const stops = Math.max(h.targetMinutes * MIN * this.paceFactor - driveMs, 3 * MIN);

      this.stop(h.tee, stops * 0.35, h.number, "tee");
      this.drive(h.tee, fairway, h.number, "fairway");
      this.stop(fairway, stops * 0.3, h.number, "fairway");
      this.drive(fairway, parking, h.number, "green");
      this.stop(parking, stops * 0.35, h.number, "green");
      this.drive(parking, nextPoint, next ? h.number : null, next ? "toNextTee" : "toClubhouse");
    });
    this.stop(course.clubhouse.center, 60 * MIN, null, "toClubhouse");
  }

  get durationMs() {
    return this.t;
  }

  private driveDuration(m: number) {
    return (m / (DRIVE_KMH / 3.6)) * 1000;
  }

  private drive(from: LatLng, to: LatLng, holeNumber: number | null, phase: RouteSegment["phase"]) {
    const d = this.driveDuration(distanceMeters(from, to));
    this.segments.push({ kind: "drive", from, to, startMs: this.t, endMs: this.t + d, holeNumber, phase });
    this.t += d;
  }

  private stop(at: LatLng, ms: number, holeNumber: number | null, phase: RouteSegment["phase"]) {
    this.segments.push({ kind: "stop", from: at, to: at, startMs: this.t, endMs: this.t + ms, holeNumber, phase });
    this.t += ms;
  }

  segmentAt(ms: number): RouteSegment {
    const t = Math.min(Math.max(ms, 0), this.t - 1);
    return this.segments.find((s) => t >= s.startMs && t < s.endMs) ?? this.segments[this.segments.length - 1]!;
  }

  pointAt(ms: number): RoutePoint {
    const s = this.segmentAt(ms);
    const f = s.endMs > s.startMs ? Math.min(Math.max((ms - s.startMs) / (s.endMs - s.startMs), 0), 1) : 0;
    return {
      position: lerp(s.from, s.to, f),
      speedMps: s.kind === "drive" ? DRIVE_KMH / 3.6 : 0,
      headingDeg: bearingDeg(s.from, s.to),
      holeNumber: s.holeNumber,
      phase: s.phase,
    };
  }

  /** Tidspunkt (ms) da bilen står på tee for hullet. */
  holeStartMs(hole: number): number {
    return this.segments.find((s) => s.holeNumber === hole && s.phase === "tee")?.startMs ?? 0;
  }

  /** Tidspunkt (ms) da bilen er tilbake ved klubbhuset. */
  clubhouseArrivalMs(): number {
    return this.segments[this.segments.length - 1]!.startMs;
  }
}
