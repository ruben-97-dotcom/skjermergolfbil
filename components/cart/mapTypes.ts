/** Hva kartet (3D-modellen) viser: hele hullet, en flyvning over det, eller green rett ovenfra. */
export type MapView = "overview" | "flyover" | "green";

/** En måling til et punkt brukeren har trykket på i kartet. Tallene kommer fra modellen (terrenget). */
export interface MapMeasurement {
  /** Meter fra der bilen står til punktet. */
  fromHere: number;
  /** Meter fra punktet til dagens pinne. */
  toPin: number;
  /** Høydeforskjell i meter: positivt når punktet ligger høyere enn der bilen står. */
  heightDiff: number;
}

/** Et ønske om visning. `seq` øker for hvert trykk, så samme visning kan bes om på nytt. */
export interface MapViewRequest {
  view: MapView;
  seq: number;
}
