import { nb, type Dictionary } from "./nb";

// TODO: legg til sv og en (samme nøkler, typesjekkes mot Dictionary) og velg ut fra Club.locale.
const dictionaries: Record<string, Dictionary> = { nb };

export type Locale = "nb";

export function getDictionary(locale: Locale = "nb"): Dictionary {
  return dictionaries[locale] ?? nb;
}

/** Fyller inn {plassholdere}: fmt("Hull {n}", { n: 4 }) → "Hull 4". */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/** Klokkeslett i norsk format (HH:MM). */
export function formatTime(t: number, locale = "nb-NO"): string {
  return new Date(t).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

/** Varighet som «2:14» (timer:minutter). */
export function formatDuration(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60_000));
  return `${Math.floor(totalMin / 60)}:${String(totalMin % 60).padStart(2, "0")}`;
}

/** Liste med «og»: ["Ola","Kari"] → "Ola og Kari". */
export function joinNames(names: string[], and: string): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;
}


