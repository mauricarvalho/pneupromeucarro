// Captura as páginas principais em mobile e desktop e falha se houver rolagem horizontal.
//   npm run shots            (contra http://localhost:3000, ou SITE=https://pneupromeucarro.com.br)
// Saída em ./shots/*.png. Requer playwright instalado (npx playwright install chromium).
import { mkdir } from "node:fs/promises";
let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.error("instale: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
const SITE = process.env.SITE || "http://localhost:3000";
const PAGES = ["/", "/pneu/185-65-r15", "/carro/chevrolet/onix/2020", "/marcas", "/calculadora", "/ferramentas", "/idade-do-pneu", "/indice-carga-velocidade"];
const VIEWS = [["mob", 390, 844], ["desk", 1280, 900]];
await mkdir("shots", { recursive: true });
const b = await chromium.launch();
let bad = 0;
for (const [v, w, h] of VIEWS) for (const path of PAGES) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const r = await p.goto(SITE + path, { waitUntil: "networkidle" }).catch(() => null);
  const name = `${v}${path.replace(/\//g, "_") || "_home"}`;
  if (!r || r.status() >= 400) { console.log(`✗ ${name}: HTTP ${r?.status() ?? "erro"}`); bad++; await p.close(); continue; }
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  const over = sw > w ? await p.evaluate((w) => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 0.5).slice(0, 3).map((e) => e.tagName + "." + (e.className?.baseVal ?? e.className)), w) : [];
  await p.screenshot({ path: `shots/${name}.png`, fullPage: v === "mob" });
  console.log(`${sw > w ? "✗" : "✓"} ${name}${sw > w ? ` overflow ${sw}px: ${over.join(", ")}` : ""}`);
  if (sw > w) bad++;
  await p.close();
}
await b.close();
if (bad) { console.log(`${bad} problema(s)`); process.exit(1); }
