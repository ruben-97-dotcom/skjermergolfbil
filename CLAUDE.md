# CLAUDE.md – SafeGolf golfbilskjerm

Les denne før du endrer noe. Den beskriver hvordan prosjektet er bygd, slik at neste økt kan fortsette der forrige slapp.

## Hva dette er
Webapp (Next.js App Router + TypeScript + Tailwind v4) som kjører på skjermen i golfbiler: kodelås → velkommen →
hullvisning med avstander, SafeGolf-status (folk foran / blindsone), tempo, scorekort og klubbmeldinger.
Produksjon: Galaxy Tab Active5 i kiosk. Demo: iPad. Fase 1 (demo) er ferdig, se `docs/ROADMAP.md`.

## Kommandoer
- Next.js 16 (se `AGENTS.md`, som genereres av `next dev`): middleware heter `proxy.ts`, og dokumentasjonen ligger i `node_modules/next/dist/docs/`.
- `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
- Kjør `npm test` og `npm run typecheck` før hver commit.

## Arkitektur: grensesnitt + mock
```
lib/domain/        Rene typer og forretningslogikk. INGEN React, INGEN tjenester. Alt her skal ha tester.
  types.ts         Datamodellen (Club, Course, Hole, Cart, Booking, RentalSession, Player, Score, ClubMessage, Pace*)
  pace.ts          Pace of play (PaceService). Regler i filhodet
  lockPolicy.ts    SIKKERHETSREGELEN for låsing (se under)
  roundTracker.ts  Start (forlater tee 1), hullbytte (nær neste tee), fullført (klubbhuset)
  safety.ts        Grønn/gul/rød ut fra folk på hullet og blindsone
  geo.ts, course.ts, holeGeometry.ts, drivingMode.ts, codeAttempts.ts, score.ts
lib/services/
  types.ts         Grensesnittene: BookingService, CartController, LocationProvider, SimulationControls,
                   MessageService, CourseStatusService, ScoreService, ScoreSubmissionAdapter, CourseRepository, Clock
  index.ts         ETT sted der implementasjon velges (NEXT_PUBLIC_DEMO_MODE / NEXT_PUBLIC_LOCATION_SOURCE)
  mock/            Demo-implementasjoner (SimClock, SimRoute, SimulatedLocationProvider, Mock*)
  real/            Ekte: BrowserGeolocationProvider (fungerer), resten er stubber med TODO (Supabase, ESP32, GolfBox)
  guardedCartController.ts  Vakt rundt CartController: lock() avvises når bilen ikke står stille
lib/state/
  cartRuntime.ts   CartRuntime: tilstandsmaskinen (locked → welcome → round → locked / staff). Ren TS-klasse,
                   abonnerer på tjenestene, beregner pace/safety, leietid og automatisk låsing. Lagres i localStorage.
  RuntimeProvider.tsx  React-binding (useRuntime(selector) med useSyncExternalStore)
lib/i18n/nb.ts     ALLE UI-tekster. Ingen hardkodet tekst i komponenter. Bruk useT() og fmt().
components/cart/   UI-komponenter. components/demo/ er demopanelet.
app/(cart)/        Skjermer: / (låst), /welcome, /staff, (round)/hole|score|pace|messages
app/(demo)/demo-panel  Demopanel. Blokkert i produksjon av proxy.ts (404)
config/courses/    Banedata (JSON, samme format som ekte baner). nordvegen.json = standard (scorekort ekte, koordinater plassholder)
public/courses/    Medier per bane (flyover-film, stillbilder)
```
Regler:
- **UI importerer aldri fra `lib/services/mock` eller `lib/services/real`**, bare `getServices()`, `useCartRuntime()` og `useRuntime()`.
- Ny ekstern integrasjon: utvid grensesnittet i `lib/services/types.ts`, lag mock + ekte, og velg i `index.ts`.
- Ny forretningsregel: ren funksjon i `lib/domain/` med Vitest-test ved siden av (`*.test.ts`).
- `useRuntime`-velgere må returnere stabile referanser (et felt, ikke et nytt objekt/array). Beregn heller i `CartRuntime.recompute()`.
- Tid: bruk `services.clock.now()` i logikk, aldri `Date.now()` direkte (demoklokken kan gå 20×).

## SIKKERHETSREGEL: Bilen skal ALDRI låses mens den kjører
- `lib/domain/lockPolicy.ts`:
  - `isSafeToLock()` er en hard invariant for ALLE `lock()`-kall: fersk posisjon, kjent fart ≤ 1 km/t, stått stille ≥ 10 s.
    Ukjent fart eller gammel posisjon regnes som at bilen kjører.
  - `shouldAutoLock()`: bare når leietiden er ute eller runden er fullført, OG bilen står stille innenfor klubbhusets
    geofence, eller har stått stille i X min (`stationaryMinutesAfterExpiry`, 10) etter at tiden gikk ut.
- `GuardedCartController` håndhever `isSafeToLock` også om noen kaller `lock()` feil. `CartRuntime` bruker bare `rt.cart`.
- Testene står i `lib/domain/lockPolicy.test.ts` og `lib/services/guardedCartController.test.ts`. Ikke svekk dem.
- ESP32-firmware skal i tillegg ha sin egen sperre (hjulsensor/fart). Programvaren her er ikke eneste barriere.

## Pace of play (kort)
Start = forlater tee 1 (geofence), ellers tee-tid fra bookingen. Kontrollpunkt = når bilen når neste tee.
«Bak» + melding bare når avviket > 5 min OG gruppen foran er > 150 m unna. Er de nærmere, står de i kø («Kø foran», ingen melding).
Ukjent avstand til gruppen foran regnes som ikke-kø (bevisst valg, så tempo fungerer uten kameradata; kan revurderes).

## Design
Følger designskissen fra eier (golfbil-skjerm med hull 8): mørk skoggrønn ramme (`forest-*`: toppstripe, fanelinje,
nøkkeltall-fliser), lyst papirpanel (`paper`, `card`, `sand`) med mørk tekst (`ink*`), knallgrønn hovedknapp (`brand`).
Status: `go` grønn = klar, `caution` gul = vær oppmerksom, `wait` oransje = «Vent med å slå», `stop` rød = lyn/tid ute.
Tokens i `app/globals.css` under `@theme`. Font: Inter (via @fontsource, ingen nettverk ved bygg).
Hullvisning: venstre = hullet ovenfra (flyfoto-illustrasjon i `SchematicHoleMap`, eller Mapbox-satellitt med token),
høyre = statuskort, kamerarute + «hvem er foran», tre mørke fliser (midt-avstand m/ front·bak, tempo, tid), knapper
Kamera / 3D (klubbens flyover-film) / Neste hull. Kjøremodus (> 5 km/t, ut under 3 km/t): front/midt/bak i store tall
+ status, meldinger som banner. Avstandstall ≥ 64 px (front/bak vises i full størrelse i kjøremodus), brødtekst ≥ 20 px,
berøringsflater ≥ 64–72 px. Bare lynvarsel blinker.

## Kjente begrensninger / gjenstår
Se `docs/ROADMAP.md`. Kort: Supabase (auth, bookinger, meldinger, realtime), admin-portal, SafeGolf-kamerafeed,
ESP32 (Web Bluetooth eller via backend), GolfBox-innsending, Knox-kiosk, service worker/offline, sv/en-oversettelser.
Mapbox-kartet er ikke testet med ekte token. Fallback-tegningen er testet. Nordvegen-koordinatene er plassholdere,
så Mapbox vil vise feil terreng til tee/green er målt inn. Ekte 3D-modeller (glTF/GLB) er ikke koblet til ennå:
3D-knappen spiller klubbens dronefilm (`hole.media.flyoverVideo`).
