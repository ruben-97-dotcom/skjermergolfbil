import { describe, expect, it } from "vitest";
import demo from "@/config/courses/demo.json";
import { parseCourse } from "@/lib/domain/course";
import { distanceMeters } from "@/lib/domain/geo";
import { initialRound, updateRound } from "@/lib/domain/roundTracker";
import { SimRoute } from "./simRoute";

const course = parseCourse(demo);
const route = new SimRoute(course);

describe("SimRoute", () => {
  it("står på tee for hvert hull", () => {
    for (const h of course.holes) {
      expect(distanceMeters(route.pointAt(route.holeStartMs(h.number) + 1000).position, h.tee)).toBeLessThan(1);
    }
  });

  it("bruker omtrent summen av måltidene", () => {
    const target = course.holes.reduce((s, h) => s + h.targetMinutes, 0) * 60_000;
    const played = route.clubhouseArrivalMs() - route.holeStartMs(1);
    expect(Math.abs(played - target) / target).toBeLessThan(0.08);
  });

  it("rundesporingen går gjennom alle 18 hull og fullfører ved klubbhuset", () => {
    let s = initialRound();
    for (let t = 0; t <= route.clubhouseArrivalMs() + 5_000; t += 2_000) {
      s = updateRound(s, course, route.pointAt(t).position, t);
    }
    expect(s.currentHole).toBe(18);
    expect(Object.keys(s.completions)).toHaveLength(18);
    expect(s.finishedAt).not.toBeNull();
  });
});
