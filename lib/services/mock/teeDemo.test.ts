import { describe, expect, it } from "vitest";
import nordvegen from "@/config/courses/nordvegen.json";
import { parseCourse } from "@/lib/domain/course";
import { distanceMeters } from "@/lib/domain/geo";
import { assessSafety } from "@/lib/domain/safety";
import haugaland from "@/config/courses/haugaland.json";
import { pinPlacement } from "@/lib/domain/green";
import { demoPins, TeeDemoCourseStatus } from "./teeDemo";

const course = parseCourse(nordvegen);
const hole = course.holes[7]!;
const clock = { now: () => 1_000_000 };

describe("tee-demo for hull 8", () => {
  it("firerball i fairway: vent med å slå, bakerste rundt 148 m fra tee", () => {
    const s = new TeeDemoCourseStatus(course, 8, clock).compute(clock.now());
    expect(s.groupAhead?.members).toHaveLength(4);
    const safety = assessSafety(hole, hole.tee, s.entities);
    expect(safety.level).toBe("danger");
    expect(safety.nearestMeters).toBeGreaterThan(140);
    expect(safety.nearestMeters).toBeLessThan(156);
  });

  it("på green: fortsatt vent (innenfor 250 m)", () => {
    const svc = new TeeDemoCourseStatus(course, 8, clock);
    svc.scenario = "green";
    const s = svc.compute(clock.now());
    expect(distanceMeters(hole.tee, s.groupAhead!.position)).toBeGreaterThan(215);
    expect(assessSafety(hole, hole.tee, s.entities).level).toBe("danger");
  });

  it("fritt: klart å slå", () => {
    const svc = new TeeDemoCourseStatus(course, 8, clock);
    svc.scenario = "clear";
    expect(assessSafety(hole, hole.tee, svc.compute(clock.now()).entities).level).toBe("clear");
  });
});

describe("tee-demo på Haugaland Golfklubb Test", () => {
  const c = parseCourse(haugaland);
  it("spillerne står på hullet, også når det svinger, og er innenfor 250 m", () => {
    const s = new TeeDemoCourseStatus(c, 9, clock).compute(clock.now());
    const safety = assessSafety(c.holes[8]!, c.holes[8]!.tee, s.entities);
    expect(safety.level).toBe("danger");
    expect(safety.nearestMeters).toBeGreaterThan(130);
    expect(safety.nearestMeters).toBeLessThan(160);
  });
  it("alle pinnene står på greenen", () => {
    const pins = demoPins(c);
    for (const h of c.holes) {
      const at = (p: { lat: number; lng: number }) => ({ langs: (p.lat - h.tee.lat) * 111320, side: (p.lng - h.tee.lng) * 56534 });
      expect(pinPlacement(h.green.outline!.map(at), at(pins[h.number]!)), `hull ${h.number}`).not.toBeNull();
    }
  });
});
