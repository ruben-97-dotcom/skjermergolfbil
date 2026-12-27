import demo from "@/config/courses/demo.json";
import haugaland from "@/config/courses/haugaland.json";
import nordvegen from "@/config/courses/nordvegen.json";
import { parseCourse } from "@/lib/domain/course";
import type { Course } from "@/lib/domain/types";
import type { CourseRepository } from "../types";

/** Baner fra config/courses/*.json. Legg nye baner til her (eller hent fra Supabase senere). */
const COURSES: Record<string, unknown> = { demo, haugaland, nordvegen };

export class StaticCourseRepository implements CourseRepository {
  async getCourse(id: string): Promise<Course> {
    const raw = COURSES[id];
    if (!raw) throw new Error(`Fant ikke bane «${id}» i config/courses`);
    return parseCourse(raw);
  }

  /** Synkron variant for oppstart på klienten. */
  getCourseSync(id: string): Course {
    const raw = COURSES[id];
    if (!raw) throw new Error(`Fant ikke bane «${id}» i config/courses`);
    return parseCourse(raw);
  }
}
