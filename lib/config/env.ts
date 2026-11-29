/** Leser miljøvariabler ett sted. NEXT_PUBLIC_* bakes inn ved bygg. */
export const env = {
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  locationSource: (process.env.NEXT_PUBLIC_LOCATION_SOURCE === "gps" ? "gps" : "simulated") as "gps" | "simulated",
  simSpeed: Number(process.env.NEXT_PUBLIC_SIM_SPEED ?? 5) || 5,
  courseId: process.env.NEXT_PUBLIC_COURSE_ID ?? "nordvegen",
  /** Demo: bilen står på tee på dette hullet og kjører ikke rundt banen (tomt = simulert kjøring over hele banen). */
  demoHole: Number(process.env.NEXT_PUBLIC_DEMO_HOLE ?? "") || null,
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "",
  /** Demo: vis appen på en nettbrettskjerm i en golfbil, i fast 16:10-format (brukes på demosiden). */
  demoFrame: process.env.NEXT_PUBLIC_DEMO_FRAME === "true",
  /** Prefiks for filer i /public (f.eks. CDN, eller "." i den statiske demosiden). */
  assetBase: process.env.NEXT_PUBLIC_ASSET_BASE ?? "",
} as const;

/** Full adresse til en fil i /public. Eksterne adresser (https://) står urørt. */
export function assetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  const embedded = typeof window !== "undefined" ? (window as EmbeddedWindow).__SG_ASSETS__?.[path] : undefined;
  if (embedded) return embedded;
  return path.startsWith("/") ? `${env.assetBase}${path}` : path;
}

/** Den statiske demosiden (scripts/build-demo-page.mjs) bygger inn filer i stedet for å laste dem. */
type EmbeddedWindow = Window & { __SG_ASSETS__?: Record<string, string>; __SG_SRCDOC__?: Record<string, string> };

/** Innebygd HTML for en side (brukes for 3D-modellen i den statiske demosiden). */
export function embeddedDocument(path: string): string | undefined {
  return typeof window !== "undefined" ? (window as EmbeddedWindow).__SG_SRCDOC__?.[path] : undefined;
}
