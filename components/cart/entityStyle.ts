import type { CourseEntity } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/nb";

/** Farger for folk på banen (kart-etiketter og liste). label = tekstfarge på etiketten. */
export const ENTITY_STYLE: Record<CourseEntity["kind"], { color: string; label: string }> = {
  group: { color: "#f08a24", label: "#ffffff" },
  walker: { color: "#e2559f", label: "#ffffff" },
  greenkeeper: { color: "#b6d334", label: "#0d1f16" },
};

export function entityLabel(e: CourseEntity, t: Dictionary): string {
  if (e.kind === "group") return e.playerCount ? fmt(t.safety.groupAheadN, { n: e.playerCount }) : t.safety.groupAhead;
  return e.kind === "walker" ? t.safety.walker : t.safety.greenkeeper;
}

/** Navn i listen («Spillere foran», «Greenkeeper», «Turgåer»). */
export function entityListName(e: CourseEntity, t: Dictionary): string {
  if (e.kind === "group") return t.safety.groupAhead;
  return e.kind === "walker" ? t.safety.walker : t.safety.greenkeeper;
}
