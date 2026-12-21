// Capturas de revisión contra el sitio servido (node scripts/servir.mjs).
// Uso: node scripts/capturas.mjs [desktop|mobile|tablet] [sitio|libro] [páginas, p. ej. 2,4,10]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "../../cartilla/node_modules/playwright/index.mjs";

const modo = process.argv[2] || "desktop";
const que = process.argv[3] || "sitio";
const paginas = (process.argv[4] || "").split(",").filter(Boolean).map(Number);
const OUT = process.env.SHOTS || path.resolve(".taste-skill/shots"); fs.mkdirSync(OUT, { recursive: true });
const vp = { desktop: { width: 1440, height: 900 }, tablet: { width: 768, height: 1024 }, mobile: { width: 390, height: 844 } }[modo];
const movil = modo === "mobile";
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil });
if (!process.env.INTRO) await ctx.addInitScript(() => { try { localStorage.setItem("ediles:visitas", "9"); } catch {} });
const p = await ctx.newPage();
const errores = []; p.on("pageerror", (e) => errores.push(e.message)); p.on("console", (m) => m.type() === "error" && errores.push(m.text()));
const shot = (n) => p.screenshot({ path: `${OUT}/${modo}-${n}.jpg`, quality: 78, type: "jpeg" });

if (que === "sitio") {
  await p.goto("http://localhost:5190/", { waitUntil: "networkidle" });
  await p.waitForTimeout(2400);
  await shot("00");
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  let k = 1;
  for (let y = Math.round(vp.height * 0.8); y < alto; y += Math.round(vp.height * 0.8)) {
    await p.evaluate((y) => { const l = window.lenis; if (l) l.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }, y);
    await p.waitForTimeout(900);
    await shot(String(k++).padStart(2, "0"));
  }
  // apertura de la tapa a medio vuelo
  await p.evaluate(() => { const l = window.lenis; if (l) l.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0); });
  await p.waitForTimeout(600);
  await p.click(".cl-abrir");
  await p.waitForTimeout(420); await shot("abre-a");
  await p.waitForTimeout(1600); await shot("abre-b");
} else {
  for (const n of paginas) {
    await p.goto("about:blank");
    await p.goto(`http://localhost:5190/#p=${n}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(1800);
    await shot(`libro-p${String(n).padStart(3, "0")}`);
  }
}
console.log("errores:", errores.length ? errores : "ninguno");
await b.close();
