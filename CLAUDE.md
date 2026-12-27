# CLAUDE.md – SafeGolf golfbilskjerm

Les denne før du endrer noe. Den beskriver hvordan prosjektet er bygd, slik at neste økt kan fortsette der forrige slapp.

## Hva dette er
Webapp (Next.js App Router + TypeScript + Tailwind v4) som kjører på skjermen i golfbiler: kodelås → velkommen →
hullvisning med avstander, SafeGolf-status (folk foran / blindsone), tempo, scorekort og klubbmeldinger.
Produksjon: Galaxy Tab Active5 i kiosk. Demo: iPad. Fase 1 (demo) er ferdig, se `docs/ROADMAP.md`.

## Kommandoer
- Next.js 16 (se `AGENTS.md`, som genereres av `next dev`): middleware heter `proxy.ts`, og dokumentasjonen ligger i `node_modules/next/dist/docs/`.
- `npm run dev` · `npm test` · `npm run typecheck` · `npm run build`
- Miljø: `.env` er sjekket inn (ingen hemmeligheter) og gir demoen med nettbrett-ramme som standard, også på
  Vercel (`skjermergolfbil.vercel.app` bygger fra denne grenen). Nettbrett/produksjon overstyrer med miljøvariabler.
  I demoen slipper alle koder inn (`MockBookingService`); 9999 gir ansattmodus.
- Kjør `npm test` og `npm run typecheck` før hver commit.

## Arkitektur: grensesnitt + mock
```
lib/domain/        Rene typer og forretningslogikk. INGEN React, INGEN tjenester. Alt her skal ha tester.
  types.ts         Datamodellen (Club, Course, Hole, Cart, Booking, RentalSession, Player, Score, ClubMessage, Pace*)
  pace.ts          Pace of play (PaceService). Regler i filhodet
  lockPolicy.ts    SIKKERHETSREGELEN for låsing (se under)
  roundTracker.ts  Start (forlater tee 1), hullbytte (nær neste tee), fullført (klubbhuset)
  safety.ts        Grønn/gul/rød ut fra folk på hullet og blindsone
  green.ts         Pinneplassering: meter inn fra front og fra sidekantene, ut fra greenkanten
  geo.ts, course.ts, holeGeometry.ts, drivingMode.ts, codeAttempts.ts, score.ts
lib/services/
  types.ts         Grensesnittene: BookingService, CartController, LocationProvider, SimulationControls,
                   MessageService, CourseStatusService, ScoreService, ScoreSubmissionAdapter, OrderService, PaymentService,
                   ClubLinkService, CourseRepository, Clock
  index.ts         ETT sted der implementasjon velges (NEXT_PUBLIC_DEMO_MODE / NEXT_PUBLIC_LOCATION_SOURCE)
  mock/            Demo-implementasjoner (SimClock, SimRoute, SimulatedLocationProvider, Mock*)
  real/            Ekte: BrowserGeolocationProvider og PortalClubLink (fungerer), resten er stubber med TODO (Supabase, ESP32, GolfBox)
  guardedCartController.ts  Vakt rundt CartController: lock() avvises når bilen ikke står stille
  checkout.ts      Betaling + bestilling i riktig rekkefølge (reserver → bestill → trekk)
lib/state/
  cartRuntime.ts   CartRuntime: tilstandsmaskinen (locked → welcome → round → locked / staff). Ren TS-klasse,
                   abonnerer på tjenestene, beregner pace/safety, leietid og automatisk låsing. Lagres i localStorage.
  RuntimeProvider.tsx  React-binding (useRuntime(selector) med useSyncExternalStore)
lib/i18n/nb.ts     ALLE UI-tekster. Ingen hardkodet tekst i komponenter. Bruk useT() og fmt().
components/cart/   UI-komponenter. components/demo/ er demopanelet.
app/(cart)/        Skjermer: / (låst), /welcome, /staff, (round)/hole|score|pace|messages
app/(demo)/demo-panel  Demopanel. Blokkert i produksjon av proxy.ts (404)
config/courses/    Banedata (JSON, samme format som ekte baner). haugaland.json = standard (Haugaland Golfklubb Test, lages av
                   scripts/generate-model-course.mjs fra 3D-modellen). nordvegen.json (scorekort ekte, koordinater plassholder)
lib/domain/course3d/, components/game3d/   Hele banen i 3D og slagmotoren, samme som i Clubkey-appen (se under)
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

## Design («Tesla» i SafeGolf-farger)
- Kartet (3D-modellen) fyller hele skjermen. Statuslinjen, **infopanelet til høyre** og dokken flyter oppå som
  glass (`glass`-utility i `app/globals.css`). Hullet rammes inn i den frie delen til venstre. Hver fane vises i
  panelet; kartet står i ro.
- **Designlerret 1280 × 800:** alt UI ligger i `<Scaled>` (`components/cart/Scaled.tsx`, `lib/hooks/useCanvas.ts`)
  og skaleres til skjermflaten (`ScreenRoot`). Ikke bruk `position: fixed` eller vindusmål i skjermene. Bruk designpiksler inni – ikke vw/vh. Kartet (`Stage`) ligger utenfor og får mål i
  skjermpiksler. Med `passThrough` må barn som skal ta imot trykk ha `pointer-events-auto`.
- Hullpanelet er så høyt som innholdet: hull, statuskort, kameraruten med listen over hvem som er på hullet
  ved siden av, front/midt/bak, tempo og tid. Kameraet åpnes i full størrelse via `useRoundUi().openCamera()`.
- Merkevare fra SafeGolf-nettsiden (repo staalestokkeland1997-web/golfview): `forest` #0E3B2C, `brand` #17955A,
  `brand-bright` #3CCB7F, Sora (`display`) + Inter Tight i `public/fonts/`, logo i `public/brand/`.
  Lyse flater, mørk tekst; farge betyr status: `go` klart, `caution` vær oppmerksom, `wait` (oransje)
  «Vent med å slå», `stop` lyn/tid ute.
- Statuskortet følger SafeGolf-appen: «Vent med å slå · 4 spillere innenfor 250 m · Bakerste X m ·
  Eller slå så ballen stopper før X m».
- Kjøremodus (> 5 km/t, ut under 3 km/t): bredere panel med front/midt/bak i store tall + status, ingen dokk.

## Popuper, bestilling og avslutning
- **Popup** (`components/cart/Popup.tsx`): midt på skjermen, dekker alt annet, lukkes bare med krysset (ikke ved
  trykk utenfor). Brukes for klubbmeldinger (`MessageOverlay`), leietid, bestilling og dialoger. I kjøremodus
  vises meldinger som banner i stedet. Rekkefølge når flere er åpne: bestilling < leietid < meld problem < spill igjennom <
  klubbmelding < avsluttet < nød.
- **Butikken / bestilling til runding** (`OfferOverlay`, `ShopCheckout`, `ShopPayment`, `OrderPromo`,
  `lib/domain/order.ts`, `OrderService`): banen setter `turnOrder: { promptHole, pickupAfterHole, image }`
  (Nordvegen: tilbud på hull 8, hentes etter hull 9, toppbilde av klubbhuset). Butikken åpner seg selv én gang
  per økt når bilen står stille på hullet, og ellers fra kortet på hullskjermen (`OrderPromo`, med pulserende
  knapp) eller den grønne «Bestill» i dokken. Fire steg, lagt opp for å selge:
  1. **Butikken:** to faner etter `ShopItem.shop` – «Mat og drikke» (`cafe`) og «Proshop» (`proshop`). Bilde per
     vare (`imageUrl`), salgslinje (`description`), merker klubben setter (`badge`), tilbudspris
     (`compareAtNok` → «Spar X kr»).
  2. **Før du bestiller (mersalg):** `checkoutOffers()` gir høyst to forslag – varer med `checkoutPitch`
     («Har du nok baller til siste 9?» på Titleist Pro V1, 3 stk) og drikke til maten (`suggestAddOn`). Legges til
     med ett trykk. Ved siden av: kurven og **hentetid** – estimert ut fra tempoet, men kunden kan velge selv
     (± 5 min, «Når dere runder», «Etter runden»; `clampPickup`: tidligst om 10 min, hele 5 min).
  3. **Betaling på skjermen:** Vipps eller kort (`PaymentService`). Rekkefølgen står i
     `lib/services/checkout.ts` (`payAndPlaceOrder`): reserver → registrer bestillingen → trekk. Kommer ikke
     bestillingen fram, slippes reservasjonen – kunden skal aldri belastes for noe som ikke ble bestilt
     (testet i `checkout.test.ts`, ikke svekk dem). UI viser bare det tjenesten ber om (QR-koden) og venter.
  4. **Kvittering** («Betalt med Vipps/kort», hentetid). Legges også i meldingshistorikken.
  Meny, priser og tilbud i mock er DEMODATA, bildene i `public/shop/` er illustrasjoner til klubben har egne foto,
  og `MockPaymentService` trekker INGEN penger (godkjenner seg selv etter noen sekunder; QR-koden er ikke ekte).
  Ekte betaling er ikke bygget – se TODO i `lib/services/real/payments.ts` (Vipps ePayment via backend;
  kort krever kortleser, Tap to Pay i native app, eller leverandørens betalingsside).
- **Avslutt runden** (`EndRound.tsx`, `rt.endRound()` / `rt.resumeRound()`): merker runden som ferdig
  (`round.finishedAt`). Bilen låses IKKE av knappen – låseregelen låser når bilen står parkert ved klubbhuset.
- Demoen sender en klubbmelding av seg selv 40 s etter rundestart (`DemoControls.onRoundStart`).

## Meld problem og koblingen til klubben (Syntriq-portalen)
- «Meld problem» ligger i dokken og på velkomstskjermen, aldri mens bilen kjører: hva som er galt → om bilen kan kjøres → beskjed til klubben
  (`components/cart/ReportProblem.tsx`, `lib/domain/cartProblem.ts`). Bare faste valg, aldri fri tekst, og klubben ser bare hvilken bil det er.
  Feil på bremser eller styring betyr alltid at bilen må stå. Det påvirker aldri låsingen.
- `ClubLinkService` (`real/portalClubLink.ts`): skjermen kobles til bilen med en engangskode fra portalen (Golfbiler → bilen → «Koble til skjerm»),
  som tastes i ansattmodus (`PairScreen.tsx`). Nøkkelen ligger på nettbrettet. Uten kobling gjøres det ingen kall.
  Hvert tiende sekund sier skjermen fra at den er på nett, og får meldinger fra klubben i svaret. **Posisjonen sendes bare fra ekte GPS**, aldri den simulerte, og
  portalen beholder bare den siste. Meldinger eldre enn en time vises ikke for de neste som får bilen.
- I demoen (`mock/demoClubLink.ts`) vises flyten uten at noe sendes, til skjermen er koblet til en testklubb. Da er det på ekte.
- Kategoriene må være de samme som i portalen (`golf_bil_kategori_navn`, portal-syntriq `db/golf-bil-problemer-2026-12-27.sql`).

## Hele banen i 3D (standard)
- `course.model3d` i banefila: alle hull vises i den samme 3D-modellen som i Clubkey-appen, aldri i 2D (`Stage` → `Course3D`). Filene ligger i
  `public/courses/<bane>/bane3d/` (1,4 MB) og lagres på nettbrettet sammen med sidene i appen (`useOfflineCache`, `sw.js`), så kartet virker uten dekning.
- Motoren (`components/game3d/`, `lib/domain/course3d/`) er kopiert fra det offentlige repoet ruben-97-dotcom/portal-golf-total (`components/game`,
  `lib/domain/course`). Det som er lagt til her, er merket «Skjermen:» (kameraet man styrer med fingrene, `fitOrbit`, `pick`, og at bildet tegnes
  sjeldnere når det står stille). Rett feil begge steder.
- Oversikt, Flyover, Green med helningen som rutenett, måling ved trykk og dagens flagg med «Sist oppdatert». **Simuler slag** (`ShotPanel`): spiller,
  kølle, sikt ved å dra i kartet, med spillernes egne lengder og været nå (`/api/vaer`, uten vind når det ikke er kjent). Svaret fra SafeGolf vises alltid øverst i
  panelet. Av når bilen kjører.
- **Lengdene mine** (`lib/domain/lengths.ts`) ligger bare på nettbrettet og slettes når turen er ferdig. De kan gjøre avstanden det må være fritt i,
  lengre enn 250 meter, aldri kortere (test).
- **Turneringsmodus** (Innstillinger): bare lengder målt på kartet. Slagsimulatoren og helningen er av. Der velges også utslaget.
- **Spill** (Score → Spill, `lib/domain/game.ts`): stableford, slagspill, matchspill, skins, bestball og scramble over 9 eller 18 hull. Stillingen regnes
  alltid ut fra scorekortet, og lagres aldri for seg. Handicap uten slope, så den er veiledende. Ekstra spillere heter «Spiller 3» og «Spiller 4».
- **Turnering** (Score → Turnering, `TournamentService`): kode fra klubben, stilling og markør. En endret score må bekreftes på nytt.
- **Spill igjennom** (`playThrough.ts`, `PlayThroughService`): faste spørsmål og svar, aldri fri tekst, og ingen får vite hvem de andre er.
- **Nød** (`EmergencyDialog`, `emergency.ts`, `EmergencyService`): «Ring 113» fra telefonen, hull, koordinater, møtepunkt og hjertestarter, og alarm til klubben når
  knappen holdes inne i to sekunder. Skjermen varsler ALDRI 113. Alarmen har bare hull og sted: aldri navn, bil, hva som har skjedd eller fri tekst, og ingenting
  lagres på nettbrettet.
- **Turnering, spill igjennom og alarmen er bare demo.** Med ekte tjenester er de skjult (`real/notConnected.ts`, `available: false`), så ingen tror at en beskjed er
  sendt. Møtepunkt og hjertestarter i `haugaland.json` er eksempler. Valgene nullstilles når turen er ferdig (`NEW_ROUND`).
- Pinnene og folkene er fortsatt demodata. Ny bane: legg filene fra `scripts/build-course.py` i portal-golf-total i `bane3d/`, utvid `ORIGIN` i `place.ts` og `SPEC` i skriptet.

## Tee-demo (standard i demoen)
`NEXT_PUBLIC_DEMO_HOLE=9`: bilen står på tee på hull 9 og kjører ikke rundt banen. Folk simuleres ute på
hullet som i SafeGolf-appens demo (`lib/services/mock/teeDemo.ts`): firerball i landingsområdet som rører litt på
seg. Demopanelet bytter scene (Folk i fairway / På green / Fritt / Veksle automatisk), greenkeeper/turgåer, og kan
flytte bilen til klubbhuset for å vise innlevering og låsing (en ny runde starter alltid på tee igjen – `startRound`). Runden holdes i rute (`roundOnSchedule`), og «Neste
hull» er skjult. La variabelen stå tom for simulert kjøring over hele banen (`SimulatedLocationProvider`).

## 3D-modellen av hull 8 på Nordvegen (`NEXT_PUBLIC_COURSE_ID=nordvegen`)
- Samme modell som SafeGolf-appen (repo ruben-97-dotcom/fairview, `public/hull8/`): en selvstendig three.js-side
  bygget på Kartverkets flyfoto og høydeplott. Kopiert til `public/courses/nordvegen/hull-8-3d/` og tilpasset med
  `scripts/patch-hole-model.mjs` (endringene er merket «SG:» i fila; skriptet kan kjøres flere ganger).
  Endres skriptet: kopier originalen på nytt og kjør det igjen (det nekter å lappe en eldre tilpasning).
- Kobles til et hull med `hole.model3d = { url, tees }` i banefila. `components/cart/Hole3D.tsx` legger den i en
  iframe. Kartet **styres direkte med fingrene** (dra = snu, to fingre = zoom/flytt) – det finnes ingen egen
  3D-knapp eller fullvisning.
- **Kartknappene** (`MapControls.tsx`, tilstand i `useMapControls.ts`) står til venstre på hullskjermen:
  - **Oversikt** – heter «Sentrer» når brukeren har flyttet bildet, og glir da tilbake og rammer inn hullet.
  - **Flyover** – modellens egen flyvning fra tee til green (ingen film, ingen mobildata). Etterpå står bildet
    et par sekunder på green og glir tilbake til oversikten. Tar brukeren tak i kartet, avbrytes den.
  - **Green** – green rett ovenfra med spilleretningen opp, og kortet «Pinnen i dag»: meter til pinnen, meter
    inn fra front, meter fra nærmeste sidekant og hvor dyp green er (`lib/domain/green.ts`).
- **Trykk på kartet for å måle:** modellen setter et merke (kan dras) og viser avstanden fra der bilen står og
  videre til flagget. Appen viser det samme i kortet «Valgt punkt» (med høydeforskjell), med kryss for å fjerne.
- **Dagens pinne:** `CourseStatus.pins[hullnr]` (satt av greenkeeperen; i tee-demoen DEMODATA i `teeDemo.ts`).
  Uten den står pinnen i `hole.green.middle`. Greenkanten ligger i `hole.green.outline` (hull 8: hentet fra
  modellen, lagt inn i `scripts/generate-demo-course.mjs`). Spillelinja (tee → innmålt flagg) flyttes aldri.
- Meldinger til modellen: `fairview:spillere` (spillere, meg, maal, ansatte med `rolle`, rekkevidde, fra, tee,
  avstand-kort), `fairview:utsnitt` (fra/til i meter langs hullet, bredde, helning, sikt), `fairview:innfelt`
  (topp/bunn), `fairview:modus` = `oversikt` (ved lasting), `fairview:visning` (`oversikt` | `fly` | `green`,
  `fri` = andel fri bredde), `fairview:pinne` (langs/side), `fairview:maalestokk` (appens avstand tee → flagg –
  modellen regner i kartets rutenett, som er ca. 0,5 % for langt her, og regner tallene om til appens meter) og
  `fairview:maaling` `{ fjern }`. Modellen sender `fairview:bilde` når brukeren har flyttet kameraet,
  `fairview:maaling` `{ punkt, herfra, tilFlagg, hoyde }` og `fairview:visning` `{ visning: 'fly', ferdig | avbrutt }`.
- Utsnitt (`VIEW` i `Hole3D.tsx`): fra der bilen står til like forbi green, 42° kameravinkel. Det gir mer zoom og
  mindre terreng til sidene enn appens oversikt (52°).
- Koordinater: modellen regner i meter langs rett linje fra tee mot flagget og meter til høyre
  (`lib/domain/holeFrame.ts`, samme formel som appens `langsLinje`). Tee og flagg for hullet må derfor være de
  innmålte (hull 8: 59.4006689/5.2426647 → 59.398865/5.2447186).
- Hull uten modell viser en enkel illustrasjon (`SchematicHoleMap`) til modellen kommer – ikke bruk tid på den.
- Nye hull: legg modellens mappe i `public/courses/<bane>/hull-N-3d/`, kjør `node scripts/patch-hole-model.mjs
  <sti til 3d.html>`, sett `model3d` i `scripts/generate-demo-course.mjs` og bruk innmålte tee/flagg-koordinater.

## Lagring på nettbrettet (datasparing)
`public/sw.js` (service worker, bare i produksjonsbygg – `lib/hooks/useOfflineCache.ts`) lagrer 3D-modellene,
bilder, fonter og appens filer på nettbrettet. Ved oppstart sender appen listen over banens filer, og modellene
hentes én gang. Deretter går mobildata bare til det som endrer seg: posisjoner, status, meldinger – og
kamerabilder når kameraet åpnes. Film lagres ikke. Oppdatert modell eller ny versjon av lagrede filer: øk
`VERSION` i `public/sw.js`. Å bytte skjerm helt uten dekning virker ikke ennå (Next henter sidedata) – se ROADMAP.

## Statisk demoside
`npm run build:demo-page` → `out-demo/index.html` (én fil, ~6 MB, alt innebygd) for deling uten server.
Demosiden bygges med `NEXT_PUBLIC_DEMO_FRAME=true`: appen vises på en nettbrettskjerm montert i en golfbil
(`components/demo/DeviceFrame.tsx`), alltid i 16:10 liggende, og skaleres som en helhet på telefon og PC.
**Fullskjerm-knappen** nede til høyre i rammen (`lib/hooks/useDemoFullscreen.ts`) tar bort golfbilen så appen fyller
hele vinduet, og ber nettleseren skjule adresselinjen der det er lov. En smal hank i kanten til høyre (eller Esc) går
tilbake; den ligger i margen utenfor panelene og dekker ingen knapper. Valget huskes på enheten, og en app lagt til på
Hjem-skjermen starter rett i fullskjerm. På det ekte nettbrettet er rammen av, og appen fyller hele vinduet. `ScreenRoot` måler flaten appen tegner på,
og `useCanvas()` skalerer etter den (ikke etter vinduet).
Bruker de samme komponentene; `standalone/` erstatter `next/navigation`, `next/link` og `next/dynamic` med en
ruter i minnet. 3D-modellen legges i en srcdoc-ramme, og byggeskriptet lapper modellens opprinnelsessjekk der.

## Kjente begrensninger / gjenstår
Se `docs/ROADMAP.md`. Kort: Supabase (auth, bookinger, meldinger, realtime), ekte betaling (Vipps/kort), admin-portal, SafeGolf-kamerafeed,
ESP32 (Web Bluetooth eller via backend), GolfBox-innsending, Knox-kiosk, full drift uten dekning, sv/en-oversettelser.
Mapbox-kartet er ikke testet med ekte token. Fallback-tegningen er testet. Nordvegen-koordinatene utenom hull 8
er plassholdere. Klubbens dronefilm (`hole.media.flyoverVideo`) ligger i banedataene, men vises ikke lenger –
«Flyover» er flyvningen i 3D-modellen. Måling, flyover og green-visning finnes bare på hull med 3D-modell.
