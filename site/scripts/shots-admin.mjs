// Captura todas as páginas do admin em mobile e desktop e falha se houver rolagem horizontal.
//   PMC_FIXTURE=1 ADMIN_TOKEN=x npm run build && PMC_FIXTURE=1 ADMIN_TOKEN=x npm start   (noutro terminal)
//   ADMIN_TOKEN=x node scripts/shots-admin.mjs
import { mkdir } from "node:fs/promises";
let chromium; try { ({ chromium } = await import("playwright")); } catch { console.error("instale o playwright"); process.exit(2); }
const SITE = "http://localhost:3000";
const PAGES = ["/admin","/admin/operacoes","/admin/links","/admin/anomalias","/admin/marcas","/admin/modelos","/admin/cliques","/admin/email","/admin/campanhas","/admin/seo","/admin/backlinks","/admin/prospeccao","/admin/comunidade","/admin/afiliados","/admin/google","/admin/ia"];
const VIEWS = [["mob", 390, 844], ["desk", 1280, 900]];
const OUT = "shots/admin";
await mkdir(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.request.get(SITE + "/admin?token=" + (process.env.ADMIN_TOKEN || "")); // seta cookie
let bad = 0;
for (const [v, w, h] of VIEWS) {
  const c = await b.newContext({ viewport: { width: w, height: h }, storageState: await ctx.storageState() });
  for (const path of PAGES) {
    const p = await c.newPage();
    const r = await p.goto(SITE + path, { waitUntil: "networkidle", timeout: 60000 }).catch(() => null);
    const name = `${v}${path.replace(/\//g, "_")}`;
    if (!r || r.status() >= 400) { console.log(`✗ ${name}: HTTP ${r?.status() ?? "erro"}`); bad++; await p.close(); continue; }
    const sw = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.querySelector(".adm-main")?.scrollWidth || 0));
    const over = sw > w ? await p.evaluate((w) => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 0.5 && e.getBoundingClientRect().width > 0).slice(0, 4).map((e) => e.tagName + "." + String(e.className).slice(0, 30)), w) : [];
    await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    console.log(`${sw > w ? "✗" : "✓"} ${name}${sw > w ? ` overflow ${sw}px: ${over.join(", ")}` : ""}`);
    if (sw > w) bad++;
    await p.close();
  }
  await c.close();
}
await b.close();
console.log(bad ? `${bad} problema(s)` : "ok");
