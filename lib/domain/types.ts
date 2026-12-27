/**
 * Domenetyper for SafeGolf golfbilskjerm.
 * Disse er felles for mock- og ekte implementasjoner, og skal speile
 * tabellene i Supabase når de kommer (se docs/ROADMAP.md).
 * Tider er epoch-millisekunder (number) for enkel serialisering.
 */

export type EpochMs = number;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Geofence {
  center: LatLng;
  radiusMeters: number;
}

export interface Club {
  id: string;
  name: string;
  timezone: string; // IANA, f.eks. "Europe/Oslo"
  locale: "nb" | "sv" | "en";
}

export interface Hole {
  number: number; // 1–18
  par: 3 | 4 | 5 | 6;
  hcpIndex: number; // 1–18
  lengthMeters: number;
  /** Måltid for hullet i minutter (inkl. kjøring til neste tee). */
  targetMinutes: number;
  tee: LatLng;
  /** Lengden fra hvert utslag i `model3d.tees`. */
  teeLengths?: number[];
  /** Spillelinja fra utslaget til midten av green, for hull som svinger. */
  line?: LatLng[];
  /**
   * `middle` er det innmålte flagget hullet er målt opp mot. `outline` er greenkanten (rundt hele),
   * og brukes til å si hvor på green dagens pinne står. Dagens pinne kommer fra `CourseStatus.pins`.
   */
  green: { front: LatLng; middle: LatLng; back: LatLng; outline?: LatLng[] };
  /** Hullet har blindsone som overvåkes av SafeGolf-kamera. */
  blindSpot: boolean;
  cameraId: string | null;
  /** Klubbens egne medier for hullet (dronefilm/3D-flyover, stillbilde). Stier i /public eller URL-er. */
  media?: HoleMedia;
  /**
   * 3D-modell av hullet (samme modell som SafeGolf-appen). Modellen regner i meter langs
   * linjen fra `tee` mot `green.middle` (flagget) og meter til høyre for den.
   */
  model3d?: HoleModel3d;
}

export interface HoleModel3d {
  /** Side som viser modellen (three.js), styres med postMessage (se components/cart/Hole3D.tsx). */
  url: string;
  tees: { id: string; name: string; lengthMeters: number }[];
}

export interface HoleMedia {
  flyoverVideo?: string | null;
  poster?: string | null;
  /** Plassholder for kamerabilde til SafeGolf-kameraet er koblet til. */
  cameraStill?: string | null;
}

export interface Course {
  id: string;
  clubId: string;
  name: string;
  /**
   * Hele banen i 3D, den samme modellen som i Clubkey-appen (public/courses/<id>/bane3d). Da vises alle hull i den.
   * Uten den brukes `hole.model3d` på hullene som har en egen modell.
   */
  model3d?: { id: string; /** Utslagene, bakerst først, og hvilket tallene regnes fra til spilleren velger et annet. */ tees: string[]; tee: number; credit: string };
  /** Møtepunkt for ambulansen og hjertestartere. `example` når det ikke er ekte steder. */
  emergency?: { example: boolean; meetingPoint: { name: string; position: LatLng }; defibrillators: { name: string; position: LatLng }[] };
  center: LatLng;
  clubhouse: Geofence;
  /** Radius rundt tee 1 som definerer når runden starter (bilen forlater den). */
  firstTeeRadiusMeters: number;
  /** Stemningsbilde av banen (låst skjerm / velkommen). */
  heroImage?: string | null;
  /** true = tee/green-koordinater er konstruerte plassholdere, ikke innmålt. */
  placeholderGeometry?: boolean;
  /** Hull med innmålte koordinater (resten er plassholdere). */
  measuredHoles?: number[];
  /**
   * Bestilling til runding: på `promptHole` får spillerne tilbud om å bestille fra kafeen og proshopen,
   * slik at det ligger klart når de passerer klubbhuset etter `pickupAfterHole`.
   */
  turnOrder?: { promptHole: number; pickupAfterHole: number; image?: string | null };
  holes: Hole[];
}

export interface Cart {
  id: string;
  number: number;
  clubId: string;
}

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  hcp?: number;
}

export interface Booking {
  id: string;
  code: string;
  clubId: string;
  cartNumber: number;
  players: Player[];
  teeTime: EpochMs;
  validFrom: EpochMs;
  validTo: EpochMs;
}

export interface RentalSession {
  id: string;
  bookingId: string | null; // null for ansattøkt
  kind: "guest" | "staff";
  cart: Cart;
  players: Player[];
  teeTime: EpochMs;
  validFrom: EpochMs;
  validTo: EpochMs;
  startedAt: EpochMs | null; // når «Start runden» ble trykket
}

export interface Score {
  sessionId: string;
  playerId: string;
  holeNumber: number;
  strokes: number;
}

export type ClubMessageType = "info" | "pace" | "weather";
export type ClubMessagePriority = "low" | "normal" | "high" | "critical";

export interface ClubMessage {
  id: string;
  type: ClubMessageType; // weather = vær/lyn
  priority: ClubMessagePriority;
  text: string;
  createdAt: EpochMs;
  source: "club" | "system";
}

/** Én posisjonsmåling fra GPS eller simulering. */
export interface LocationFix {
  position: LatLng;
  /** m/s, null hvis ukjent. */
  speedMps: number | null;
  headingDeg: number | null;
  accuracyMeters: number | null;
  timestamp: EpochMs;
}

export interface PaceCheckpoint {
  holeNumber: number;
  /** Kumulativt måltid ved slutten av hullet, minutter fra start. */
  targetCumulativeMinutes: number;
  targetAt: EpochMs;
  actualAt: EpochMs | null;
  /** Positivt = bak skjema. */
  deltaMinutes: number | null;
}

export type PaceState = "notStarted" | "onTime" | "slightlyBehind" | "behind" | "queued";

export interface PaceStatus {
  state: PaceState;
  /** Avvik i hele minutter, positivt = bak. */
  deltaMinutes: number;
  startedAt: EpochMs | null;
  startSource: "firstTee" | "booking" | null;
  /** True når spillerne skal få beskjed om å øke tempoet. */
  shouldNotify: boolean;
}

/** Noe/noen på banen foran bilen, rapportert av SafeGolf (kameraer/sporing). */
export type CourseEntityKind = "group" | "walker" | "greenkeeper";

export interface CourseEntity {
  id: string;
  kind: CourseEntityKind;
  position: LatLng;
  holeNumber: number | null;
  playerCount?: number;
  /** For grupper: hver spiller slik kameraet ser dem. `position` er da den bakerste (nærmest tee). */
  members?: LatLng[];
  /** Står i blindsonen på hullet. */
  inBlindSpot: boolean;
}

export interface CourseStatus {
  /** Gruppen rett foran (for tempo/kø-logikk). */
  groupAhead: CourseEntity | null;
  entities: CourseEntity[];
  cameraOnline: boolean;
  /**
   * Dagens pinneplassering per hullnummer, satt av greenkeeperen. Mangler den for et hull, regnes
   * pinnen som å stå i `hole.green.middle`.
   */
  pins?: Record<number, LatLng>;
  /** Når pinneplasseringene sist ble oppdatert. */
  pinsAt?: EpochMs;
  updatedAt: EpochMs;
}

export type SafetyLevel = "clear" | "caution" | "danger";

/** Vare i kafeen eller proshopen som kan bestilles fra bilen. Navn, bilde og pris kommer fra klubben. */
export interface ShopItem {
  id: string;
  /** Hvem som gjør varen klar. */
  shop: "cafe" | "proshop";
  /** Hva slags vare det er – brukes til forslag («legg til drikke?»). */
  category: "food" | "drink" | "gear";
  name: string;
  /** Én kort linje som selger varen. */
  description?: string;
  /** Bilde av varen (kvadratisk). Sti i /public eller URL. */
  imageUrl?: string;
  /** Pris i hele kroner. */
  priceNok: number;
  /** Ordinær pris når varen er på tilbud (vises overstrøket). */
  compareAtNok?: number;
  /** Merke klubben setter på varen. */
  badge?: "popular" | "deal" | "new";
  /**
   * Mersalg: spørsmålet som stilles rett før bestilling («Har du nok baller til siste 9?»).
   * Varer med dette foreslås i siste steg hvis de ikke alt ligger i kurven.
   */
  checkoutPitch?: string;
}

export interface OrderLine {
  itemId: string;
  quantity: number;
}

/** Hvordan kunden betaler på skjermen i bilen. */
export type PaymentMethod = "vipps" | "card";

/**
 * En betaling. Beløpet reserveres først (`reserved`) og trekkes (`captured`) når bestillingen er registrert,
 * slik at kunden aldri belastes for en bestilling som ikke kom fram.
 */
export interface Payment {
  id: string;
  method: PaymentMethod;
  amountNok: number;
  status: "reserved" | "captured";
  at: EpochMs;
}

/** En bestilling som hentes ved klubbhuset. Betales på skjermen i bilen (Vipps eller kort) før den sendes. */
export interface Order {
  id: string;
  sessionId: string;
  cartNumber: number;
  lines: (OrderLine & { name: string; priceNok: number })[];
  totalNok: number;
  createdAt: EpochMs;
  /** Når spillerne ventes ved klubbhuset. */
  pickupAt: EpochMs;
  /** Betalingen bestillingen er dekket av. */
  payment?: Payment;
}
