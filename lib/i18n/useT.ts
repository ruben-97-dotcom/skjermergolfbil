import { getDictionary } from ".";

/** Henter tekster for gjeldende språk. TODO: les språk fra klubben (Club.locale). */
export function useT() {
  return getDictionary("nb");
}
