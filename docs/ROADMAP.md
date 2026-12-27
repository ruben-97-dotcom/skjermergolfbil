# Roadmap – SafeGolf golfbilskjerm

## Fase 1 – Klikkbar demo ✅
Prosjektoppsett, PWA (manifest, fullskjerm, liggende, wake lock, ingen zoom/markering/pull-to-refresh), Midnatt-tema,
språkfil, domenetyper, mock-tjenester, demobane, flyten låst → velkommen → hull, simulert kjøring, meldinger,
tempo, scorekort, leietid, kjøremodus, automatisk låsing med sikkerhetsregel, demopanel og enhetstester.

## Fase 2 – Supabase
- Auth: hver skjerm/bil som egen enhetsidentitet (service-rolle via Edge Function, ingen hemmeligheter i klienten).
- Tabeller: `clubs`, `courses`, `holes`, `carts`, `bookings`, `rental_sessions`, `players`, `scores`, `club_messages`,
  `message_acks`, `pace_checkpoints`, `cart_positions`. RLS per klubb.
- `SupabaseBookingService`: Edge Function `validate-cart-code` (koden valideres på server, kobles til bilnummer).
- `SupabaseMessageService`: Realtime på `club_messages`.
- `CourseRepository` fra databasen (samme format som `config/courses/*.json`).
- Rapporter posisjon og pace-kontrollpunkter til backend (grunnlag for fase 3–4).
- Full drift uten dekning: appen og 3D-modellene lagres allerede på nettbrettet (`public/sw.js`), men skjermbytte
  og tilstand må også fungere uten nett, og posisjoner/bestillinger må køes til dekningen er tilbake.

## Fase 3 – Admin-portal for klubben (egen modul i klubbportalen)
- Sende meldinger (info / tempo / vær-lyn) til alle, én bil eller en gruppe.
- Bil-oversikt: kart med alle biler, batteri, leietid, status (låst/åpen), manuell lås (med samme sikkerhetsregel).
- Bookingkoder og leieperioder.
- Bestillinger fra bilene (kafé/proshop): `SupabaseOrderService`, meny og priser fra klubbens kasse, og visning av
  bestillinger med bilnummer og hentetid for de ansatte.
- Betaling på skjermen (`PaymentService`, i dag bare simulert – se `lib/services/real/payments.ts`):
  - Vipps: ePayment API fra backend (reserver → trekk når bestillingen er registrert), QR-kode på skjermen.
    Krever at klubben har Vipps-salgssted og API-nøkler.
  - Kort: en nettside kan ikke lese kort kontaktløst selv. Velg sammen med klubben: kortleser ved skjermen,
    Tap to Pay i en native app rundt nettsiden, eller betalingsleverandørens betalingsside.
  - Flytt `payAndPlaceOrder` til backend (ett kall), så løpet tåler at nettbrettet mister dekningen underveis.
  - Kvittering til kunden (e-post/SMS) og oppgjør/refusjon i admin-portalen.
- Dagens pinneplassering: greenkeeperen setter pinnen per hull (trykk på green i et kart), og bilene får den i
  `CourseStatus.pins`. Greenkant (`hole.green.outline`) må måles inn for hvert hull.
- SafeGolf-kameraer: koble `CourseStatusService` til ekte deteksjon (blindhull, turgåere, greenkeeper) og vis kamerabilde i `CameraTile`.

- Koble «Spill igjennom», alarmen til klubben og turneringen til de samme serverfunksjonene som SafeGolf-appen, med en tilfeldig nøkkel per runde
  som aldri knyttes til bookingen. Ekte flagg fra Flaggplassering, og ekte møtepunkt og hjertestartere fra klubben.

## Fase 4 – Pace of play-dashboard
- Sanntidsvisning av alle grupper mot måltid, kø-deteksjon, varsling av marshal.
- Historikk og rapporter per dag/hull for å justere måltider.

## Fase 5 – ESP32
- Velg Web Bluetooth (direkte) eller backend/MQTT over 4G (anbefalt i kiosk).
- `Esp32CartController` (unlock/lock/batteri), pakket i `GuardedCartController`.
- Firmware med egen kjøresperre (hjulsensor). Lås aldri i fart, uansett hva skjermen sier.

## Fase 6 – GolfBox
- `GolfBoxScoreAdapter` via NGF sitt API, gjennom backend. Krever avtale/nøkkel og spillerens GolfBox-ID fra bookingen.
- Attestering av scorekort før innsending.

## Løpende
- Knox-kioskoppsett på Galaxy Tab Active5 (låst til appen, autostart, ingen systemlinje).
- Svensk og engelsk (`lib/i18n/sv.ts`, `en.ts`) med språk fra `Club.locale`.
- Test i direkte sollys (600 nits) og juster kontrast.
