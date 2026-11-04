// Auditoria visual: todas as páginas em 3 larguras, com dados sintéticos (PMC_FIXTURE=1 npm run build && PMC_FIXTURE=1 npm start). Falha se houver overflow horizontal ou texto nowrap cortado.
import { chromium } from "playwright";
const b = await chromium.launch();
const pages = ["/","/pneu","/pneu/185-65-r15","/carro/chevrolet/onix/2020","/marcas","/marca/pirelli","/ferramentas","/calculadora","/trocar-aro/185-65-r15","/idade-do-pneu","/indice-carga-velocidade","/conversor-polegadas","/pressao-dos-pneus","/rodizio-alinhamento-balanceamento","/sobre","/como-ganhamos-dinheiro","/privacidade"];
let bad = 0;
for (const [v,w,h] of [["mob",390,844],["tab",820,1000],["desk",1280,900]]) for (const path of pages) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const r = await p.goto("" + (process.env.SITE || "http://localhost:3000") + ""+path,{waitUntil:"networkidle"}).catch(()=>null);
  const name = `${v}${path.replace(/\//g,"_")||"_home"}`;
  if (!r || r.status()!==200) { console.log("✗ HTTP", name, r?.status()); bad++; await p.close(); continue; }
  // open all folds, pick compare items on size page
  await p.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
  if (path.startsWith("/pneu/185")) { const cb = p.locator(".groups summary input[type=checkbox], .cmp"); const n = await cb.count(); for (let i=0;i<Math.min(3,n);i++) await cb.nth(i).click().catch(()=>{}); await p.waitForTimeout(300); }
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  const over = await p.evaluate((w) => [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > w + 1 && r.width > 0; }).slice(0,4).map((e) => e.tagName.toLowerCase()+"."+(typeof e.className==="string"?e.className.split(" ")[0]:"")), w);
  // text overlap heuristic: elements whose text overflows their box horizontally
  const clipped = await p.evaluate(() => [...document.querySelectorAll("a,span,b,strong,small,p,h1,h2,h3,td,th,button,li")].filter((e) => { const cs = getComputedStyle(e); return e.scrollWidth > e.clientWidth + 2 && cs.overflow === "visible" && cs.whiteSpace === "nowrap" && e.clientWidth > 0; }).slice(0,4).map((e) => e.tagName.toLowerCase()+"."+(typeof e.className==="string"?e.className.split(" ")[0]:"")+":"+(e.textContent||"").trim().slice(0,30)));
  await p.screenshot({ path: `shots/a-${name}.png`, fullPage: true });
  const issues = [sw > w ? `overflow ${sw}px ${over.join(",")}` : "", clipped.length ? `nowrap-clip ${clipped.join(" | ")}` : ""].filter(Boolean);
  if (issues.length) { bad++; console.log("✗", name, issues.join(" ; ")); } else console.log("✓", name);
  await p.close();
}
await b.close(); console.log(bad ? `${bad} páginas com problema` : "tudo ok");
