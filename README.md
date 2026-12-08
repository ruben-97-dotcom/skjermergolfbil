# SafeGolf – golfbilskjerm

Webappen som kjører på skjermen i golfbilene (SafeGolf-modul i klubbportalen).
Fase 1 er en klikkbar demo, men koden er grunnmuren for produktet: UI-et snakker bare med
tjenestegrensesnitt, og mock-implementasjonene byttes mot Supabase og ESP32 senere.

- **Produksjon:** Samsung Galaxy Tab Active5 (8", 1920×1200, liggende), kiosk-modus, 4G + GPS, ESP32-relé.
- **Demo:** iPad i Safari, liggende. Layouten fungerer fra ca. 1024 til 1920 px bredde.

## Kom i gang

Krever Node 20+.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Åpne http://localhost:3000. `npm run dev` starter `next dev -H 0.0.0.0`, så andre enheter på nettet ditt når den også.

| Kode | Resultat |
| --- | --- |
| hvilken som helst (f.eks. `1234`) | Gyldig booking: Ola og Kari, bil 7 |
| `9999` | Masterkode → ansattmodus |

I demoen slipper alle koder inn. Feil kode, utløpt booking og sperre etter flere forsøk hører til den ekte
valideringen i backend (`SupabaseBookingService`, reglene i `lib/domain/codeAttempts.ts`).

Demoen viser **hull 8 på Nordvegen fra tee** (`NEXT_PUBLIC_DEMO_HOLE=8`): bilen står på hvit tee, og en firerball er
simulert i fairway, som i SafeGolf-appens demo.

Noen sekunder etter «Start runden» åpner **butikken** seg: bestilling fra kafeen og proshopen, klart når man
runder klubbhuset etter hull 9. To faner («Mat og drikke» og «Proshop») med bilder og tilbud, deretter et steg
med mersalg («Har du nok baller til siste 9?»), hentetid (estimert, eller velg selv) og betaling på skjermen med
Vipps eller kort. Den åpnes også fra kortet «Sulten? Bestill nå» på hullskjermen og fra «Bestill» i dokken.
Varer, priser og bilder er eksempler (`lib/services/mock/mockOrders.ts`, `public/shop/`), og **betalingen er
simulert** – ingen penger trekkes, og QR-koden er ikke ekte (`lib/services/mock/mockPayments.ts`).
Etter ca. 40 sekunder kommer en **melding fra klubben**. Begge er popuper midt på
skjermen som bare kan lukkes med krysset. **Avslutt runden** står oppe til høyre; bilen låses først når den står
parkert ved klubbhuset.

**Kartet** styres med fingrene. Trykk på et punkt for å måle avstanden dit (og videre til flagget); merket kan
dras. Knappene til venstre viser **Flyover** (flyvning over hullet i 3D-modellen) og **Green** ovenfra med
**pinneplasseringen** (meter inn fra front og fra sidekanten). Dagens pinne i demoen er et eksempel.

**Demopanelet** åpnes ved å holde fingeren på SafeGolf-logoen i 1,5 sekunder, eller på `/demo-panel`.
Der velger du hvem som er ute på hullet (folk i fairway, på green, fritt eller automatisk veksling), setter ut
greenkeeper/turgåer, sender meldinger (info, tempo, lyn), simulerer «7 min bak», endrer batterinivået, lar leietiden
gå ut og flytter bilen til klubbhuset for å vise låsing.

La `NEXT_PUBLIC_DEMO_HOLE` stå tom for å kjøre bilen simulert rundt hele banen (1×, 5×, 20×, hopp mellom hull).
Da går klokken like fort som kjøringen.

### Miljøvariabler (`.env` og `.env.local`)

Standardverdiene ligger i `.env`, som følger med koden (ingen hemmeligheter der). Uten noe annet oppsett bygges
appen derfor som **demoen med nettbrett-ramme** – også når den hostes, f.eks. på Vercel. Overstyr i `.env.local`
lokalt, eller med miljøvariabler hos den som hoster. På det ekte nettbrettet: `NEXT_PUBLIC_DEMO_FRAME=` (tom), og
i produksjon `NEXT_PUBLIC_DEMO_MODE=false`.

| Variabel | Standard | Betydning |
| --- | --- | --- |
| `NEXT_PUBLIC_DEMO_MODE` | `true` | Mock-tjenester, simulert klokke og demopanel. **`false` i produksjon** |
| `NEXT_PUBLIC_LOCATION_SOURCE` | `simulated` | `simulated` (kjører rute over banen) eller `gps` (ekte posisjon) |
| `NEXT_PUBLIC_DEMO_HOLE` | `8` | Tee-demo: bilen står på tee på dette hullet. Tom = simulert kjøring over hele banen |
| `NEXT_PUBLIC_DEMO_FRAME` | `true` | `true` = vis appen på en nettbrettskjerm i en golfbil, i fast 16:10-format. Tom = appen fyller hele skjermen (nettbrettet) |
| `NEXT_PUBLIC_SIM_SPEED` | `5` | Starthastighet for simulert kjøring |
| `NEXT_PUBLIC_COURSE_ID` | `nordvegen` | Bane i `config/courses/` (`nordvegen` eller `demo`) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | – | Satellittkart. Uten token tegnes hullet skjematisk |

`NEXT_PUBLIC_*` bakes inn når appen bygges, så start dev-serveren på nytt etter at du har endret dem.

## Test på iPad hjemme

1. Finn IP-adressen til maskinen: `ipconfig getifaddr en0` på Mac, `hostname -I` på Linux.
2. Start serveren med `npm run dev`.
3. Åpne `http://<ip-til-maskinen>:3000` i Safari på iPaden (samme Wi-Fi).
4. Hold iPaden liggende.

**Legg til på hjemskjermen (fullskjerm):** Trykk Del-knappen i Safari, velg **«Legg til på Hjem-skjerm»** og så **«Legg til»**.
Når du åpner appen fra ikonet, kjører den i fullskjerm uten adressefelt. Lyd og «skjermen sovner ikke»
(Wake Lock) aktiveres etter første trykk på skjermen. Det er en begrensning i iOS.

**Ekte GPS** krever HTTPS på iPad. Demoen bruker derfor simulert posisjon. Vil du teste ekte GPS:

```bash
npm run dev:https
```

Dette kjører `next dev --experimental-https` med et selvsignert sertifikat som iPaden må godta. Alternativt kan du bruke en tunnel,
f.eks. `npx cloudflared tunnel --url http://localhost:3000`. Sett også `NEXT_PUBLIC_LOCATION_SOURCE=gps`.

## Bytte banedata

Banene ligger i `config/courses/*.json` og har samme format som ekte baner (typen `Course` i `lib/domain/types.ts`).
Standard er **Nordvegen Golfklubb** (`nordvegen.json`): par, indeks og lengder fra klubbens scorekort 2025.
**Hull 8 er målt inn** (tee og flagg fra Kartverkets flyfoto) og har 3D-modellen fra SafeGolf-appen.
De andre hullene er foreløpig konstruerte plassholdere lagt i en sløyfe rundt hull 8 (`measuredHoles: [8]`).

- **Flytte en bane / endre data:** rediger `COURSES` i `scripts/generate-demo-course.mjs` (midtpunkt = klubbhuset)
  og kjør `npm run course:generate`.
- **Medier per hull:** `media.flyoverVideo` (vises med 3D-knappen), `media.poster` og `media.cameraStill`
  (plassholder i kameraruten til ekte kamerabilde er koblet til). Filene ligger i `public/courses/<bane>/`.
  Hull 8 bruker klubbens dronefilm fra Nordvegen-nettsiden, komprimert til 1280 px (~2 MB):
  `ffmpeg -i hull-8.mp4 -vf "scale=1280:-2" -an -crf 27 -preset slow -movflags +faststart hull-8.mp4`.
- **Ekte bane:** lag `config/courses/<klubb>.json` med ekte koordinater for tee og green (front/midt/bak),
  måltid per hull og klubbhusets geofence. Registrer den i `lib/services/mock/staticCourses.ts` og sett
  `NEXT_PUBLIC_COURSE_ID=<klubb>`. Filen valideres ved oppstart av `parseCourse()`, som gir en lesbar feilmelding hvis noe mangler.

## Mobildata

I produksjonsbygg lagres appen og 3D-modellene på nettbrettet (`public/sw.js`). De lastes ned én gang, helst på
Wi-Fi ved klubbhuset. Ute på banen brukes mobildata bare til posisjoner, status og meldinger, og til kamerabilder
når noen åpner kameraet. Har du byttet en 3D-modell, øker du `VERSION` i `public/sw.js`.

## Demoside uten server

```bash
npm run build:demo-page
```

Lager `out-demo/index.html`: hele demoen i én fil (app, fonter, bilder, dronefilm og 3D-modellen av hull 8).
Demosiden viser appen på en nettbrettskjerm i en golfbil, alltid i liggende 16:10-format, uansett om den åpnes
på telefon, nettbrett eller PC (`NEXT_PUBLIC_DEMO_FRAME=true`). På det ekte nettbrettet er rammen av.

**Vise appen i fullskjerm (f.eks. på en iPad):** trykk «Fullskjerm» nede til høyre. Da forsvinner golfbilen rundt,
og appen fyller skjermen slik den gjør på nettbrettet i bilen. Den smale hanken i kanten til høyre tar deg tilbake.
Helt uten Safari-linjer: åpne adressen i Safari → Del → «Legg til på Hjem-skjerm», og start appen fra ikonet.
Den kan publiseres som en side eller åpnes fra en hvilken som helst webserver.

## Skript

| Kommando | |
| --- | --- |
| `npm run dev` | Utviklingsserver på 0.0.0.0:3000 |
| `npm run dev:https` | Samme, med HTTPS (for ekte GPS på iPad) |
| `npm test` | Enhetstester (Vitest) |
| `npm run typecheck` | TypeScript |
| `npm run build` / `npm start` | Produksjonsbygg |
| `npm run course:generate` | Regenerer demobanen |

Se `CLAUDE.md` for arkitektur og konvensjoner, og `docs/ROADMAP.md` for veien videre.
