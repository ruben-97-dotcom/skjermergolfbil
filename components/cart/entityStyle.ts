import type { CourseEntity } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/nb";

export const ENTITY_STYLE: Record<CourseEntity["kind"], { color: string; text: string }> = {
  group: { color: "#ff9f1c", text: "text-group" },
  walker: { color: "#ff7ad9", text: "text-walker" },
  greenkeeper: { color: "#a3e635", text: "text-keeper" },
};

export function entityLabel(e: CourseEntity, t: Dictionary): string {
  if (e.kind === "group") return e.playerCount ? fmt(t.safety.groupAheadN, { n: e.playerCount }) : t.safety.groupAhead;
  return e.kind === "walker" ? t.safety.walker : t.safety.greenkeeper;
}
