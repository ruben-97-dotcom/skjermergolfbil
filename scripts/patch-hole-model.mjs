// Tilpasser en 3D-modell fra SafeGolf-appen (3d.html) til golfbilskjermen. Kjør én gang per ny modell:
//   node scripts/patch-hole-model.mjs public/courses/<bane>/hull-N-3d/3d.html
// Skriptet er trygt å kjøre flere ganger, og stopper hvis modellen ikke ser ut som forventet.
//
// Hva som endres (alt er merket «SG:» i fila):
//  1. Oversikten kan styres med fingrene når siden åpnes med ?styr=1 (ellers låst, som i appen).
//  2. Utsnittet kan settes utenfra: ?utsnitt=fra,til[,bredde[,helning[,sikt]]] eller meldingen `fairview:utsnitt`
//     (fra/til i meter langs hullet, helning i grader, sikt = hvor langt opp i utsnittet kameraet sikter, 0–1).
//     Uten dette er utsnittet som i appen.
//  3. Modellen melder `fairview:bilde` til siden rundt når brukeren selv flytter kameraet.
//  4. Trykk i terrenget måler ikke i oversikten (målekortet vises bare i den store visningen).
import { readFileSync, writeFileSync } from "node:fs";

const file = process.argv[2];
if (!file) throw new Error("Bruk: node scripts/patch-hole-model.mjs <sti til 3d.html>");
let html = readFileSync(file, "utf8");
if (html.includes("/* SG: golfbilskjerm */")) {
  console.log("Allerede tilpasset:", file);
  process.exit(0);
}

const edits = [
  [
    "function fvHulloversikt(){",
    `/* SG: golfbilskjerm */
const SG = (function(){
  const q = new URLSearchParams(location.search);
  const u = (q.get('utsnitt') || '').split(',').map(Number);
  const ok = u.length >= 2 && isFinite(u[0]) && isFinite(u[1]) && u[1] > u[0];
  return { styrbar: q.get('styr') === '1', fra: ok ? u[0] : null, til: ok ? u[1] : null, bredde: u[2] > 0 ? u[2] : 120, helning: u[3] > 0 ? u[3] : 52, sikt: u[4] > 0 ? u[4] : 0.47 };
})();
function fvHulloversikt(){`,
  ],
  ["  const HELNING = 52 * Math.PI/180;", "  const HELNING = SG.helning * Math.PI/180;   /* SG: utsnitt */"],
  ["  const LANGS = 305;", "  const LANGS = SG.til != null ? SG.til - SG.fra : 305;   /* SG: utsnitt */"],
  ["  const BREDDE = 120;", "  const BREDDE = SG.bredde;   /* SG: utsnitt */"],
  [
    "  const [mx, mz] = fvTilVerden(FV_LEN * (fvModus === 'full' ? 0.54 : 0.45), 0);",
    "  const [mx, mz] = fvTilVerden(SG.til != null && fvModus !== 'full' ? SG.fra + LANGS * SG.sikt : FV_LEN * (fvModus === 'full' ? 0.54 : 0.45), 0);   /* SG: utsnitt */",
  ],
  [
    "controls.addEventListener('start', () => { fvEgetBilde = true; });",
    `controls.addEventListener('start', () => {
  fvEgetBilde = true;
  /* SG: si fra til siden rundt at brukeren har tatt tak i kameraet */
  if (window.parent !== window) window.parent.postMessage({ type: 'fairview:bilde', eget: true }, location.origin === 'null' ? '*' : location.origin);
});`,
  ],
  ["  controls.enabled = ny === 'full';", "  controls.enabled = ny === 'full' || SG.styrbar;   /* SG: fingerstyring i oversikten */"],
  [
    "  if(moved>6||dt>500)return;",
    "  if(moved>6||dt>500)return;if(fvModus==='oversikt')return; /* SG: ingen måling i oversikten */",
  ],
  [
    "  if (d.type !== 'fairview:spillere') return;",
    `  if (d.type === 'fairview:utsnitt'){ /* SG: utsnitt fra siden rundt */
    if (isFinite(+d.fra) && isFinite(+d.til) && +d.til > +d.fra){ SG.fra = +d.fra; SG.til = +d.til; }
    if (+d.bredde > 0) SG.bredde = +d.bredde;
    if (+d.helning > 0) SG.helning = +d.helning;
    if (+d.sikt > 0) SG.sikt = +d.sikt;
    if (!fvEgetBilde) fvHulloversikt();
    return;
  }
  if (d.type !== 'fairview:spillere') return;`,
  ],
];

for (const [find, replace] of edits) {
  const n = html.split(find).length - 1;
  if (n !== 1) throw new Error(`Fant ${n} treff (ventet 1) på: ${find.slice(0, 70)}`);
  html = html.replace(find, () => replace);
}
writeFileSync(file, html);
console.log(`Tilpasset ${file} (${edits.length} endringer)`);
