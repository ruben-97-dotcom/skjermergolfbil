// Lager PNG-ikoner fra public/icons/icon.svg (krever Playwright/Chromium).
//   node scripts/render-icons.mjs   (eller NODE_PATH=$(npm root -g) node scripts/render-icons.mjs)
import { createRequire } from "node:module";
// createRequire respekterer NODE_PATH, så en globalt installert Playwright kan brukes.
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync } from "node:fs";

const svg = readFileSync(new URL("../public/icons/icon.svg", import.meta.url), "utf8");
const browser = await chromium.launch();
for (const [size, name] of [[192, "icon-192.png"], [512, "icon-512.png"], [180, "apple-touch-icon.png"]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:#08110e">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: new URL(`../public/icons/${name}`, import.meta.url).pathname });
  await page.close();
}
await browser.close();
console.log("Ikoner skrevet til public/icons/");
