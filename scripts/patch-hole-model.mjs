// Tilpasser en 3D-modell fra SafeGolf-appen (3d.html) til golfbilskjermen. Kjør én gang per ny modell:
//   node scripts/patch-hole-model.mjs public/courses/<bane>/hull-N-3d/3d.html
// Skriptet er trygt å kjøre flere ganger, og stopper hvis modellen ikke ser ut som forventet.
//
// Hva som endres (alt er merket «SG:» i fila):
//  1. Oversikten kan styres med fingrene når siden åpnes med ?styr=1 (ellers låst, som i appen).
//  2. Utsnittet kan settes utenfra: ?utsnitt=fra,til[,bredde[,helning[,sikt]]] eller meldingen `fairview:utsnitt`
//     (fra/til i meter langs hullet, helning i grader, sikt = hvor langt opp i utsnittet kameraet sikter, 0–1).
//     Uten dette er utsnittet som i appen.
//  3. Modellen melder `fairview:bilde` til siden rundt når brukeren selv har flyttet kameraet.
//  4. Trykk i terrenget måler også i oversikten (med ?styr=1): fra der bilen står til punktet, og videre til
//     pinnen. Merket kan dras. Modellen melder `fairview:maaling` { punkt, herfra, tilFlagg, hoyde } (punkt = null
//     når målingen fjernes), og fjerner den når den får `fairview:maaling` { fjern: true }.
//  5. Visninger utenfra: `fairview:visning` { visning: 'oversikt' | 'fly' | 'green', fri } – glir tilbake til
//     oversikten, flyr over hullet, eller viser green rett ovenfra (`fri` = andelen av bredden som er fri for
//     paneler). Modellen melder { visning: 'fly', ferdig: true } når flyvningen er over, og { avbrutt: true }
//     hvis brukeren tok tak i kameraet underveis.
//  6. Dagens pinne: `fairview:pinne` { langs, side } flytter flagget og et merke på green. Spillelinja
//     (tee → innmålt flagg) står fast, så koordinatene betyr det samme som før.
//  7. Målestokk: `fairview:maalestokk` { lengde } = appens avstand tee → flagg. Modellen regner i kartets
//     rutenett (noen promille for langt), og tallene i målingen og pinnens plass regnes om til appens meter.
//
// Ny versjon av tilpasningen: kopier originalen fra SafeGolf-appen på nytt og kjør skriptet igjen.
import { readFileSync, writeFileSync } from "node:fs";

const VERSION = "/* SG-versjon 2 */";
const file = process.argv[2];
if (!file) throw new Error("Bruk: node scripts/patch-hole-model.mjs <sti til 3d.html>");
let html = readFileSync(file, "utf8");
if (html.includes(VERSION)) {
  console.log("Allerede tilpasset:", file);
  process.exit(0);
}
if (html.includes("/* SG: golfbilskjerm */")) {
  throw new Error("Fila har en eldre tilpasning. Kopier originalen (3d.html fra SafeGolf-appen) på nytt, og kjør skriptet igjen.");
}

/** Måling fra der bilen står, visningene (flyover, green ovenfra) og dagens pinne. */
const SG_BLOCK = `/* ====================================================================
   SG: golfbilskjermen – måling fra bilen, visninger og dagens pinne
   ==================================================================== */
const sgSend = (m) => { if (window.parent !== window) window.parent.postMessage(m, location.origin === 'null' ? '*' : location.origin); };
let sgPinne = { x: pinX, z: pinZ };   // dagens pinne i verden. Spillelinja (FV_PIN) står fast.
let sgVisning = 'oversikt';
let sgFri = 1;                        // andelen av bredden som er fri for paneler
let sgFraNokkel = '';
/* Appens meter per modellmeter. Modellen regner i kartets rutenett (UTM), som er noen promille for langt
   så langt fra midtmeridianen; appen måler mellom de innmålte punktene. Tallene som vises skal være appens. */
let sgSkala = 1;
let sgPinneApp = null;               // dagens pinne slik appen sendte den

function sgHer(){ return fvSisteMeg || fvSisteFra || { langs: 0, side: 0 }; }
function sgHerNokkel(){ const f = sgHer(); return Math.round(f.langs) + ',' + Math.round(f.side); }

/* Målingen: fra der bilen står til punktet, og videre til pinnen. Samme merke og skilt som i den store
   visningen, men tallet er «herfra» – det er det spilleren i bilen lurer på. */
{
  const gammel = measure;
  measure = function(p){
    if (!SG.styrbar) return gammel(p);
    lastPoint = p;
    mGroup.clear();
    const f = sgHer();
    const [ax, az] = fvTilVerden(f.langs, f.side);
    sgFraNokkel = sgHerNokkel();
    fvMaalepunkt = p.clone();
    const herfra = hdist(ax, az, p.x, p.z) * sgSkala;
    const tilFlagg = hdist(p.x, p.z, sgPinne.x, sgPinne.z) * sgSkala;
    mGroup.add(fvBaand(ax, az, p.x, p.z, FV_MAALEFARGE, 0.38));
    mGroup.add(fvBaand(p.x, p.z, sgPinne.x, sgPinne.z, FV_FLAGGFARGE, 0.38));
    mGroup.add(fvMaalemerke(p.x, p.z));
    fvSkilt = fvMaaleskilt(f0(herfra) + ' m', f0(tilFlagg) + ' m til flagget');
    fvSkilt.center.set(0.5, 0.0);
    fvSkilt.position.set(p.x, heightAt(p.x, p.z) + 19, p.z);
    mGroup.add(fvSkilt);
    const h = fvFraVerden(p.x, p.z);
    sgSend({ type: 'fairview:maaling', punkt: { langs: h.langs * sgSkala, side: h.side * sgSkala }, herfra, tilFlagg, hoyde: heightAt(p.x, p.z) - heightAt(ax, az) });
  };
  const knapp = document.getElementById('clear');
  if (knapp) knapp.addEventListener('click', () => { if (SG.styrbar) sgSend({ type: 'fairview:maaling', punkt: null }); });
}

/* Dagens pinne: flagget flyttes, og et merke på green viser hvor den står – også rett ovenfra,
   der selve flagget er en strek på noen piksler. */
const sgPinnemerke = (function(){
  const g = new THREE.Group();
  const flate = (f, o) => new THREE.MeshBasicMaterial({ color: f, depthTest: false, transparent: true, opacity: o });
  const del = (geo, mat, ro) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI/2), mat); m.renderOrder = ro; g.add(m); };
  del(new THREE.RingGeometry(0.95, 1.75, 40), flate(FV_KONTUR, 0.6), 10);
  del(new THREE.RingGeometry(1.05, 1.65, 40), flate(0xffffff, 0.98), 11);
  del(new THREE.CircleGeometry(0.6, 24), flate(0xe2483a, 1), 11);
  scene.add(g);
  return g;
})();
function sgSettPinne(langs, side){
  const [x, z] = fvTilVerden(langs / sgSkala, side / sgSkala);
  const y = heightAt(x, z);
  sgPinne = { x, z };
  if (window.SGFLAGG) window.SGFLAGG.position.set(x, y, z);
  sgPinnemerke.position.set(x, y + 0.25, z);
  if (lastPoint && SG.styrbar) measure(lastPoint);
}
sgSettPinne(FV_LEN, 0);
function sgSettMaalestokk(lengde){
  const k = lengde / FV_LEN;
  if (!(k > 0.97 && k < 1.03)) return;   // mer enn tre prosent: da er det ikke samme hull
  sgSkala = k;
  if (sgPinneApp) sgSettPinne(sgPinneApp.langs, sgPinneApp.side);
  else if (lastPoint && SG.styrbar) measure(lastPoint);
}
{
  // Merket skal synes også når hele hullet er i bildet.
  const gammel = sizeLabels;
  sizeLabels = function(){
    gammel();
    const k = Math.min(2.6, Math.max(1, camera.position.distanceTo(sgPinnemerke.position) * 0.012));
    sgPinnemerke.scale.set(k, 1, k);
  };
}

/* Etterslepet fra siste dreiing nullstilles før kameraet flyttes, ellers vris bildet litt etterpå. */
function sgStans(){
  const d = controls.enableDamping;
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = d;
}

/** Green rett ovenfra, med spilleretningen opp i bildet, rammet inn i det frie feltet. */
function sgGreen(){
  const kant = KGREEN.map(([u, v]) => fvFraVerden(...kToW(u, v)));
  const l = kant.map((p) => p.langs), s = kant.map((p) => p.side);
  const l0 = Math.min(...l), l1 = Math.max(...l), s0 = Math.min(...s), s1 = Math.max(...s);
  const LUFT = 1.55;                       // green og litt av det som ligger rundt
  const { H, F } = fvFriHoyde();
  const t = Math.tan(FV_FOV * Math.PI/360);
  const tV = t * F / H, tH = t * window.innerWidth / H * sgFri;
  const d = Math.max(28, (l1 - l0) * LUFT / (2 * tV), (s1 - s0) * LUFT / (2 * tH));
  const [mx, mz] = fvTilVerden((l0 + l1)/2, (s0 + s1)/2);
  const my = heightAt(mx, mz);
  const bak = d * 0.03;                    // en anelse bak, så «opp» i bildet er mot bakkant av green
  tweenTo(new THREE.Vector3(mx - FV_DIR[0]*bak, my + d, mz - FV_DIR[1]*bak), new THREE.Vector3(mx, my, mz), 1300);
}

/** Glir tilbake til oversikten i stedet for å hoppe. */
function sgTilOversikt(){
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  fvHulloversikt();
  const p1 = camera.position.clone(), t1 = controls.target.clone();
  camera.position.copy(p0); controls.target.copy(t0);
  tweenTo(p1, t1, 1100);
}

function sgVis(v){
  anim = null;
  fvFerdig();
  sgStans();
  sgTok = false;
  sgVisning = v === 'fly' || v === 'green' ? v : 'oversikt';
  // Avstandsringene hører til oversikten. Rett ovenfra på green er de bare prikker på tvers av bildet.
  window.SGUTENRINGER = sgVisning === 'green';
  if (fvRinger) fvRinger.visible = !window.SGUTENRINGER && !document.body.classList.contains('fvFull');
  if (sgVisning === 'fly'){
    fvEgetBilde = true;
    flyover();
    const a = anim;
    if (a){
      const u = a.update;
      a.update = (now) => {
        const mer = u(now);
        if (!mer) sgSend({ type: 'fairview:visning', visning: 'fly', ferdig: true });
        return mer;
      };
    }
    return;
  }
  if (sgVisning === 'green'){ fvEgetBilde = true; sgGreen(); return; }
  fvEgetBilde = false;
  sgTilOversikt();
}

window.addEventListener('message', (e) => {
  if (e.source !== window.parent) return;
  const d = e.data;
  if (!d) return;
  if (d.type === 'fairview:visning'){
    if (+d.fri > 0 && +d.fri <= 1) sgFri = +d.fri;
    sgVis(d.visning);
    return;
  }
  if (d.type === 'fairview:maaling'){ if (d.fjern) document.getElementById('clear')?.click(); return; }
  if (d.type === 'fairview:maalestokk'){ sgSettMaalestokk(+d.lengde); return; }
  if (d.type === 'fairview:pinne'){
    if (isFinite(+d.langs) && isFinite(+d.side)){ sgPinneApp = { langs: +d.langs, side: +d.side }; sgSettPinne(+d.langs, +d.side); }
    return;
  }
  // Bilen har flyttet seg: målingen regnes på nytt fra der den står nå.
  if (d.type === 'fairview:spillere' && lastPoint && SG.styrbar && sgHerNokkel() !== sgFraNokkel) measure(lastPoint);
});

/* ---------- Kartmodus: rett ovenfra, ortografisk ---------- */`;

const edits = [
  [
    "function fvHulloversikt(){",
    `/* SG: golfbilskjerm */ ${VERSION}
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
    `/* SG: si fra til siden rundt når brukeren har flyttet kameraet (et trykk for å måle flytter det ikke) */
let sgTok = false;
controls.addEventListener('start', () => {
  fvEgetBilde = true;
  sgTok = true;
  if (sgVisning === 'fly' && fvFlyr) sgSend({ type: 'fairview:visning', visning: 'fly', avbrutt: true });
});
controls.addEventListener('change', () => {
  if (!sgTok || anim) return;
  sgTok = false;
  sgSend({ type: 'fairview:bilde', eget: true });
});`,
  ],
  ["  controls.enabled = ny === 'full';", "  controls.enabled = ny === 'full' || SG.styrbar;   /* SG: fingerstyring i oversikten */"],
  [
    "  if(moved>6||dt>500)return;",
    "  if(moved>6||dt>500)return;if(fvModus==='oversikt'&&!SG.styrbar)return; /* SG: måling i oversikten bare på golfbilskjermen */",
  ],
  [
    "  if (ny === 'oversikt') document.getElementById('clear')?.click();",
    "  if (ny === 'oversikt' && !SG.styrbar) document.getElementById('clear')?.click();   /* SG: målingen står til den fjernes */",
  ],
  [
    "g.add(pole,flag,cup);g.position.set(pinX,pinY,pinZ);g.rotation.y=-0.6;scene.add(g);}",
    "g.add(pole,flag,cup);g.position.set(pinX,pinY,pinZ);g.rotation.y=-0.6;scene.add(g);window.SGFLAGG=g; /* SG: dagens pinne */}",
  ],
  ["/* ---------- Kartmodus: rett ovenfra, ortografisk ---------- */", SG_BLOCK],
  [
    "  ringer.visible = !document.body.classList.contains('fvFull');",
    "  ringer.visible = !document.body.classList.contains('fvFull') && !window.SGUTENRINGER;   /* SG: ingen ringer i green-visningen */",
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
