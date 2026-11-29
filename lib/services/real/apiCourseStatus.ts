import type { CourseStatus } from "@/lib/domain/types";
import type { CourseStatusService, Unsubscribe } from "../types";

/**
 * TODO(fase 3): hent status fra SafeGolf-plattformen (kameradeteksjon ved
 * blindhull + posisjon fra andre biler) via Supabase Realtime.
 */
export class ApiCourseStatusService implements CourseStatusService {
  subscribe(cb: (s: CourseStatus) => void): Unsubscribe {
    cb({ groupAhead: null, entities: [], cameraOnline: false, updatedAt: Date.now() });
    return () => {};
  }
}
