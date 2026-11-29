import { describe, expect, it } from "vitest";
import nordvegen from "@/config/courses/nordvegen.json";
import { parseCourse } from "@/lib/domain/course";
import { distanceMeters } from "@/lib/domain/geo";
import { assessSafety } from "@/lib/domain/safety";
import { TeeDemoCourseStatus } from "./teeDemo";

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
