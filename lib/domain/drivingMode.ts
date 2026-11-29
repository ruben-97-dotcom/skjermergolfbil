/** Kjøremodus med hysterese, så skjermen ikke flimrer rundt 5 km/t. */
export const DRIVING_DEFAULTS = { enterKmh: 5, exitKmh: 3 } as const;

export function nextDrivingMode(wasDriving: boolean, speedKmh: number | null, cfg = DRIVING_DEFAULTS): boolean {
  if (speedKmh == null) return wasDriving;
  if (wasDriving) return speedKmh > cfg.exitKmh;
  return speedKmh > cfg.enterKmh;
}
