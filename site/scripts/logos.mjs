#!/usr/bin/env node
// Baixa logos das marcas de pneu e (opcionalmente) envia para o admin do site.
//   node scripts/logos.mjs                 → salva em ./logos/<slug>.<ext> e imprime um relatório
//   node scripts/logos.mjs --upload        → também envia para SITE/api/admin/logo (precisa ADMIN_TOKEN)
//   node scripts/logos.mjs --only pirelli,goodyear
//   node scripts/logos.mjs --force         → baixa de novo mesmo se o arquivo já existe
// Env: SITE (padrão https://pneupromeucarro.com.br), ADMIN_TOKEN, BRANDFETCH_CLIENT_ID (opcional, melhora a cobertura).
// Fontes, em ordem: Wikimedia Commons (SVG oficial das grandes) → Brandfetch CDN (se houver client id) → Clearbit.
// Sem dependências; Node 18+.
import { mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";

const SITE = process.env.SITE || "https://pneupromeucarro.com.br";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const BF = process.env.BRANDFETCH_CLIENT_ID || "";
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const only = (args[args.indexOf("--only") + 1] || "").split(",").filter(Boolean);
const OUT = path.resolve("logos");
const UA = "pneupromeucarro-logos/1.0 (contato@pneupromeucarro.com.br)"; // Wikimedia exige User-Agent identificável

// slug → { domínio para Brandfetch/Clearbit, termo de busca no Commons }
const BRANDS = {
  pirelli: { domain: "pirelli.com", q: "Pirelli logo" },
  goodyear: { domain: "goodyear.com", q: "Goodyear logo" },
  bridgestone: { domain: "bridgestone.com", q: "Bridgestone logo" },
  michelin: { domain: "michelin.com", q: "Michelin logo" },
  continental: { domain: "continental-tires.com", q: "Continental AG logo" },
  dunlop: { domain: "dunloptires.com", q: "Dunlop Tyres logo" },
  firestone: { domain: "firestonetire.com", q: "Firestone logo" },
  hankook: { domain: "hankooktire.com", q: "Hankook logo" },
  yokohama: { domain: "yokohamatire.com", q: "Yokohama Rubber logo" },
  kumho: { domain: "kumhotire.com", q: "Kumho Tire logo" },
  toyo: { domain: "toyotires.com", q: "Toyo Tires logo" },
  falken: { domain: "falkentire.com", q: "Falken Tire logo" },
  bfgoodrich: { domain: "bfgoodrichtires.com", q: "BFGoodrich logo" },
  general: { domain: "generaltire.com", q: "General Tire logo" },
  cooper: { domain: "coopertire.com", q: "Cooper Tire logo" },
  nexen: { domain: "nexentire.com", q: "Nexen Tire logo" },
  maxxis: { domain: "maxxis.com", q: "Maxxis logo" },
  westlake: { domain: "westlaketire.com", q: "Westlake Tires logo" },
  linglong: { domain: "linglong.com", q: "Linglong Tire logo" },
  triangle: { domain: "triangletire.com", q: "Triangle Tyre logo" },
  sailun: { domain: "sailuntire.com", q: "Sailun logo" },
  giti: { domain: "giti.com", q: "Giti Tire logo" },
  kenda: { domain: "kendatire.com", q: "Kenda Rubber logo" },
  nankang: { domain: "nankang-tyre.com", q: "Nankang logo" },
  landsail: { domain: "landsail.com", q: "Landsail logo" },
  goodride: { domain: "goodride.com", q: "Goodride logo" },
  doublestar: { domain: "doublestartyre.com", q: "Doublestar logo" },
  roadstone: { domain: "roadstone.com", q: "Roadstone logo" },
  barum: { domain: "barum-tyres.com", q: "Barum logo" },
  seiberling: { domain: "seiberling.com.br", q: "Seiberling logo" },
  formula: { domain: "pirelli.com", q: "Formula Pirelli tyres logo" },
  delinte: { domain: "delinte.com", q: "Delinte logo" },
  xbri: { domain: "xbri.com.br", q: "XBRI logo" },
  itaro: { domain: "itaro.com.br", q: "Itaro pneus logo" },
  aplus: { domain: "aplustyre.com", q: "Aplus tyre logo" },
  sunfull: { domain: "sunfulltyre.com", q: "Sunfull tyre logo" },
  hifly: { domain: "hiflytire.com", q: "Hifly tire logo" },
  roadx: { domain: "roadxtires.com", q: "RoadX logo" },
  austone: { domain: "austonetyre.com", q: "Austone logo" },
  atlas: { domain: "atlastire.com", q: "Atlas tire logo" },
  speedmax: { domain: "speedmax.com.br", q: "Speedmax pneus logo" },
  cachland: { domain: "cachland.com", q: "Cachland tyre logo" },
  joyroad: { domain: "joyroadtire.com", q: "Joyroad tire logo" },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, headers = {}) {
  const r = await fetch(url, { headers: { "user-agent": UA, ...headers }, redirect: "follow" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}
const extOf = (mime) => (/svg/.test(mime) ? "svg" : /png/.test(mime) ? "png" : /webp/.test(mime) ? "webp" : /jpe?g/.test(mime) ? "jpg" : null);

// 1) Wikimedia Commons: busca arquivos "… logo", prefere SVG, evita variantes antigas/alternativas.
async function fromCommons(q) {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  u.search = new URLSearchParams({ action: "query", list: "search", srnamespace: "6", srsearch: q, srlimit: "20", format: "json" }).toString();
  const j = await (await get(u)).json();
  const hits = (j.query?.search || []).map((s) => s.title).filter((t) => /logo/i.test(t) && !/old|19\d\d|20[01]\d|former|alt|wordmark|icon|black|white|mono|svg\.png|flag|seal/i.test(t));
  hits.sort((a, b) => (/\.svg$/i.test(b) ? 1 : 0) - (/\.svg$/i.test(a) ? 1 : 0) || a.length - b.length);
  for (const title of hits.slice(0, 3)) {
    const file = title.replace(/^File:/, "");
    try {
      const r = await get(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`);
      const mime = r.headers.get("content-type") || "";
      const ext = extOf(mime); if (!ext) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 300_000) continue; // limite do upload do admin
      return { buf, mime: mime.split(";")[0], ext, source: `commons:${file}` };
    } catch {}
  }
  return null;
}
// 2) Brandfetch CDN (precisa de client id gratuito: https://developers.brandfetch.com/register)
async function fromBrandfetch(domain) {
  if (!BF) return null;
  const r = await get(`https://cdn.brandfetch.io/${domain}/w/512/h/256/logo?c=${BF}`);
  const mime = (r.headers.get("content-type") || "").split(";")[0];
  const ext = extOf(mime); if (!ext) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.length > 300_000 ? null : { buf, mime, ext, source: `brandfetch:${domain}` };
}
// 3) Clearbit (ícone quadrado, qualidade menor; serviço em desativação, pode falhar)
async function fromClearbit(domain) {
  const r = await get(`https://logo.clearbit.com/${domain}?size=512&format=png`);
  const buf = Buffer.from(await r.arrayBuffer());
  return { buf, mime: "image/png", ext: "png", source: `clearbit:${domain}` };
}

async function upload(slug, got) {
  const fd = new FormData();
  fd.set("slug", slug);
  fd.set("file", new Blob([got.buf], { type: got.mime }), `${slug}.${got.ext}`);
  const r = await fetch(`${SITE}/api/admin/logo`, { method: "POST", headers: { authorization: `Bearer ${ADMIN_TOKEN}` }, body: fd });
  if (!r.ok) throw new Error(`upload ${r.status}: ${await r.text()}`);
}

await mkdir(OUT, { recursive: true });
const report = [];
for (const [slug, b] of Object.entries(BRANDS)) {
  if (only.length && !only.includes(slug)) continue;
  const existing = await stat(path.join(OUT, `${slug}.svg`)).catch(() => stat(path.join(OUT, `${slug}.png`))).catch(() => null);
  if (existing && !flag("--force")) { report.push([slug, "já existe", ""]); continue; }
  let got = null, err = "";
  for (const fn of [() => fromCommons(b.q), () => fromBrandfetch(b.domain), () => fromClearbit(b.domain)]) {
    try { got = await fn(); if (got) break; } catch (e) { err = e.message; }
    await sleep(300);
  }
  if (!got) { report.push([slug, "NÃO ENCONTRADO", err]); continue; }
  await writeFile(path.join(OUT, `${slug}.${got.ext}`), got.buf);
  let up = "";
  if (flag("--upload")) {
    if (!ADMIN_TOKEN) up = "sem ADMIN_TOKEN";
    else try { await upload(slug, got); up = "enviado"; } catch (e) { up = e.message; }
  }
  report.push([slug, `${got.ext} ${(got.buf.length / 1024).toFixed(0)} KB ← ${got.source}`, up]);
  process.stdout.write(`${slug}: ${report.at(-1)[1]} ${up}\n`);
}
console.log("\nResumo:");
for (const [s, r, u] of report) console.log(`  ${s.padEnd(12)} ${r} ${u}`);
console.log(`\nArquivos em ${OUT}. Revise antes de usar: fontes automáticas às vezes trazem variantes antigas ou com fundo.`);
