/** Leser miljøvariabler ett sted. NEXT_PUBLIC_* bakes inn ved bygg. */
export const env = {
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  locationSource: (process.env.NEXT_PUBLIC_LOCATION_SOURCE === "gps" ? "gps" : "simulated") as "gps" | "simulated",
  simSpeed: Number(process.env.NEXT_PUBLIC_SIM_SPEED ?? 5) || 5,
  courseId: process.env.NEXT_PUBLIC_COURSE_ID ?? "nordvegen",
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "",
} as const;
