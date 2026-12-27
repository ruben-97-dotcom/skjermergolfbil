// Bygger demoen som ÉN selvstendig HTML-fil (alt innebygd: JS, CSS, fonter, bilder, film og 3D-modellen),
// slik at den kan publiseres som en side uten server. Next-appen er fortsatt produktet;
// dette er bare en innpakning for å vise demoen.
//   npm run build:demo-page   →   out-demo/index.html
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT = join(ROOT, "out-demo");
const pub = (p) => join(ROOT, "public", p);
mkdirSync(OUT, { recursive: true });

const MIME = { ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2", ".bin": "application/octet-stream" };
const dataUri = (path) => `data:${MIME[extname(path)]};base64,${readFileSync(pub(path)).toString("base64")}`;
const noCloseScript = (s) => s.replace(/<\/script/gi, "<\\/script");

// 1) CSS (Tailwind) med fontene innebygd
const cssIn = readFileSync(join(ROOT, "app/globals.css"), "utf8");
let css = (await postcss([tailwind({ base: ROOT })]).process(cssIn, { from: join(ROOT, "app/globals.css") })).css;
css = css.replace(/url\("(\/fonts\/[^"]+)"\)/g, (_, p) => `url("${dataUri(p)}")`);

// 2) Ressurser banen bruker
const course = JSON.parse(readFileSync(join(ROOT, "config/courses/haugaland.json"), "utf8"));
const paths = new Set(["/brand/safegolf-farge.svg", "/brand/safegolf-negativ.svg"]);
if (course.heroImage) paths.add(course.heroImage);
if (course.turnOrder?.image) paths.add(course.turnOrder.image);
if (course.model3d) for (const f of readdirSync(pub(`/courses/${course.model3d.id}/bane3d`))) paths.add(`/courses/${course.model3d.id}/bane3d/${f}`);
for (const f of readdirSync(pub("/shop"))) paths.add(`/shop/${f}`); // produktbildene i butikken
for (const h of course.holes) for (const v of Object.values(h.media ?? {})) if (v) paths.add(v);
const assets = Object.fromEntries([...paths].map((p) => [p, dataUri(p)]));

// 3) 3D-modellene: three.js og OrbitControls legges inn i siden, som brukes i en srcdoc-ramme
const srcdoc = {};
for (const h of course.holes) {
  if (!h.model3d) continue;
  const dir = h.model3d.url.replace(/\/[^/]+$/, "");
  let html = readFileSync(pub(h.model3d.url), "utf8");
  for (const lib of ["three.min.js", "OrbitControls.js"]) {
    const js = readFileSync(pub(`${dir}/${lib}`), "utf8");
    html = html.replace(`<script src="${lib}"></script>`, () => `<script>${noCloseScript(js)}</script>`);
  }
  // I en srcdoc-ramme er adressen «about:srcdoc» og opprinnelsen «null». Modellen får derfor
  // startadressen fra siden rundt, godtar meldinger fra rammen den ligger i, og svarer med «*».
  html = html
    .replaceAll("location.search", "(window.__SG_QUERY__ || location.search)")
    .replace("if (e.origin !== location.origin) return;", "if (e.origin !== location.origin && e.source !== window.parent) return;")
    .replace("TEES[teeIdx].id }, location.origin);", "TEES[teeIdx].id }, location.origin === 'null' ? '*' : location.origin);")
    .replace("<head>", '<head><script>window.__SG_QUERY__ = "?modus=oversikt&styr=1&utsnitt=-24,238,70,42,0.41&tee=Hvit&rekkevidde=250";</script>');
  if (!html.includes("__SG_QUERY__ = ")) throw new Error("Fant ikke <head> i 3D-modellen");
  srcdoc[h.model3d.url] = html;
}

// 4) Appen
const alias = {
  name: "next-shims",
  setup(b) {
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: join(ROOT, "standalone/navigation.ts") }));
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: join(ROOT, "standalone/link.tsx") }));
    b.onResolve({ filter: /^next\/dynamic$/ }, () => ({ path: join(ROOT, "standalone/dynamic.tsx") }));
    b.onResolve({ filter: /\.css$/ }, () => ({ path: "empty-css", namespace: "empty" }));
    // Mapbox er ikke med i demosiden (ingen token) – hold biblioteket ute av pakken.
    b.onResolve({ filter: /MapboxHoleMap$/ }, () => ({ path: "empty-mapbox", namespace: "empty" }));
    b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export const MapboxHoleMap = () => null;", loader: "js" }));
  },
};
const result = await build({
  entryPoints: [join(ROOT, "standalone/main.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020", "safari15"],
  jsx: "automatic",
  write: false,
  logLevel: "error",
  tsconfig: join(ROOT, "tsconfig.json"),
  plugins: [alias],
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_DEMO_MODE": '"true"',
    "process.env.NEXT_PUBLIC_LOCATION_SOURCE": '"simulated"',
    "process.env.NEXT_PUBLIC_SIM_SPEED": '"5"',
    "process.env.NEXT_PUBLIC_COURSE_ID": '"haugaland"',
    "process.env.NEXT_PUBLIC_DEMO_HOLE": '"9"',
    "process.env.NEXT_PUBLIC_DEMO_FRAME": '"true"',
    "process.env.NEXT_PUBLIC_MAPBOX_TOKEN": '""',
    "process.env.NEXT_PUBLIC_ASSET_BASE": '"."',
  },
});
const js = result.outputFiles[0].text;

const html = `<title>SafeGolf Golfbil</title>
<style>${css}
html,body{height:100%;margin:0;background:#e9eee9}</style>
<div id="root"></div>
<script>window.__SG_ASSETS__=${noCloseScript(JSON.stringify(assets))};window.__SG_SRCDOC__=${noCloseScript(JSON.stringify(srcdoc))};</script>
<script>${noCloseScript(js)}</script>
`;
writeFileSync(join(OUT, "index.html"), html);
const mb = (n) => (n / 1024 / 1024).toFixed(1);
console.log(`out-demo/index.html: ${mb(html.length)} MB (app ${mb(js.length)} MB, css ${mb(css.length)} MB, ressurser ${mb(JSON.stringify(assets).length)} MB, 3D ${mb(JSON.stringify(srcdoc).length)} MB)`);
