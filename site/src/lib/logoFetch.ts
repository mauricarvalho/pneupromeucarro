// Busca automática de logo por marca: Wikimedia Commons (SVG oficial) → Brandfetch (se houver client id) → Clearbit.
// Usado pelo admin (Marcas → "Buscar logos"). Devolve o arquivo; quem grava é a rota.
const UA = "pneupromeucarro/1.0 (admin; contato@pneupromeucarro.com.br)";
const MAX = 300_000;

/** Nomes em chinês (fabricante/marca) para buscar no Wikidata e no Google quando o nome latino não acha nada. */
export const ZH_NAMES: Record<string, string> = {
  linglong: "玲珑轮胎", sailun: "赛轮轮胎", triangle: "三角轮胎", westlake: "西湖轮胎 中策橡胶", goodride: "好运轮胎 中策橡胶", chaoyang: "朝阳轮胎",
  doublestar: "双星轮胎", aptany: "万力轮胎", wanli: "万力轮胎", giti: "佳通轮胎", landsail: "森麒麟 领航轮胎", delinte: "森麒麟轮胎", hifly: "海飞轮胎",
  habilead: "海倍德轮胎 华盛橡胶", kapsen: "华盛橡胶", haida: "海大轮胎", rovelo: "路威轮胎 赛轮", blacklion: "黑狮轮胎 赛轮", austone: "奥斯通轮胎",
  sunfull: "恒丰轮胎", comforser: "康福莱轮胎", compasal: "盛泰轮胎", joyroad: "吉路尔轮胎", roadcruza: "路可兹轮胎", lanvigator: "兰威格轮胎",
  forceland: "福尔兰轮胎", sportrak: "三力士轮胎", massimo: "马西莫轮胎", ovation: "欧威轮胎", autogreen: "奥特格林轮胎", goldway: "金威轮胎", milever: "米乐轮胎",
  roadmarch: "路马奇轮胎", delmax: "德迈斯轮胎", nereus: "尼尔斯轮胎", durable: "杜瑞博轮胎", farroad: "法诺德轮胎", windforce: "风力轮胎", atlas: "阿特拉斯轮胎",
  arivo: "阿里沃轮胎", torque: "拓客轮胎", kinforest: "金峰轮胎", greenmax: "绿马轮胎", cachland: "卡克兰轮胎", roadx: "路德斯特 赛轮", durun: "杜伦轮胎",
};
export const LOGO_SOURCES: Record<string, { domain: string; q: string }> = {
  pirelli: { domain: "pirelli.com", q: "Pirelli logo" }, goodyear: { domain: "goodyear.com", q: "Goodyear logo" }, bridgestone: { domain: "bridgestone.com", q: "Bridgestone logo" },
  michelin: { domain: "michelin.com", q: "Michelin logo" }, continental: { domain: "continental-tires.com", q: "Continental AG logo" }, dunlop: { domain: "dunloptires.com", q: "Dunlop Tyres logo" },
  firestone: { domain: "firestonetire.com", q: "Firestone logo" }, hankook: { domain: "hankooktire.com", q: "Hankook logo" }, yokohama: { domain: "yokohamatire.com", q: "Yokohama Rubber logo" },
  kumho: { domain: "kumhotire.com", q: "Kumho Tire logo" }, toyo: { domain: "toyotires.com", q: "Toyo Tires logo" }, falken: { domain: "falkentire.com", q: "Falken Tire logo" },
  bfgoodrich: { domain: "bfgoodrichtires.com", q: "BFGoodrich logo" }, general: { domain: "generaltire.com", q: "General Tire logo" }, cooper: { domain: "coopertire.com", q: "Cooper Tire logo" },
  nexen: { domain: "nexentire.com", q: "Nexen Tire logo" }, maxxis: { domain: "maxxis.com", q: "Maxxis logo" }, westlake: { domain: "westlaketire.com", q: "Westlake Tires logo" },
  linglong: { domain: "linglong.com", q: "Linglong Tire logo" }, triangle: { domain: "triangletire.com", q: "Triangle Tyre logo" }, sailun: { domain: "sailuntire.com", q: "Sailun logo" },
  giti: { domain: "giti.com", q: "Giti Tire logo" }, kenda: { domain: "kendatire.com", q: "Kenda Rubber logo" }, nankang: { domain: "nankang-tyre.com", q: "Nankang logo" },
  landsail: { domain: "landsail.com", q: "Landsail logo" }, goodride: { domain: "goodride.com", q: "Goodride logo" }, doublestar: { domain: "doublestartyre.com", q: "Doublestar logo" },
  roadstone: { domain: "roadstone.com", q: "Roadstone logo" }, barum: { domain: "barum-tyres.com", q: "Barum logo" }, seiberling: { domain: "seiberling.com.br", q: "Seiberling logo" },
  formula: { domain: "pirelli.com", q: "Formula Pirelli tyres logo" }, delinte: { domain: "delinte.com", q: "Delinte logo" }, xbri: { domain: "xbri.com.br", q: "XBRI logo" },
  itaro: { domain: "itaro.com.br", q: "Itaro pneus logo" }, aplus: { domain: "aplustyre.com", q: "Aplus tyre logo" }, sunfull: { domain: "sunfulltyre.com", q: "Sunfull tyre logo" },
  hifly: { domain: "hiflytire.com", q: "Hifly tire logo" }, roadx: { domain: "roadxtires.com", q: "RoadX logo" }, austone: { domain: "austonetyre.com", q: "Austone logo" },
  atlas: { domain: "atlastire.com", q: "Atlas tire logo" }, speedmax: { domain: "speedmax.com.br", q: "Speedmax pneus logo" }, cachland: { domain: "cachland.com", q: "Cachland tyre logo" },
  joyroad: { domain: "joyroadtire.com", q: "Joyroad tire logo" },
};

export type Found = { buf: Buffer; mime: string; source: string };
const extOk = (mime: string) => /^image\/(svg\+xml|png|webp|jpeg)$/.test(mime);
async function get(url: string) {
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow", signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r;
}

async function fromCommons(q: string): Promise<Found | null> {
  const u = new URL("https://commons.wikimedia.org/w/api.php");
  u.search = new URLSearchParams({ action: "query", list: "search", srnamespace: "6", srsearch: q, srlimit: "20", format: "json" }).toString();
  const j = (await (await get(u.toString())).json()) as { query?: { search?: { title: string }[] } };
  const hits = (j.query?.search || []).map((s) => s.title).filter((t) => /logo/i.test(t) && !/old|19\d\d|20[01]\d|former|alt|wordmark|icon|black|white|mono|svg\.png|flag|seal/i.test(t));
  hits.sort((a, b) => (/\.svg$/i.test(b) ? 1 : 0) - (/\.svg$/i.test(a) ? 1 : 0) || a.length - b.length);
  for (const title of hits.slice(0, 3)) {
    const file = title.replace(/^File:/, "");
    try {
      const r = await get(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`);
      const mime = (r.headers.get("content-type") || "").split(";")[0];
      if (!extOk(mime)) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX) continue;
      return { buf, mime, source: `Wikimedia Commons: ${file}` };
    } catch {}
  }
  return null;
}
async function fromBrandfetch(domain: string, clientId: string): Promise<Found | null> {
  if (!clientId) return null;
  const r = await get(`https://cdn.brandfetch.io/${domain}/w/512/h/256/logo?c=${clientId}`);
  const mime = (r.headers.get("content-type") || "").split(";")[0];
  if (!extOk(mime)) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.length > MAX ? null : { buf, mime, source: `Brandfetch: ${domain}` };
}
async function fromClearbit(domain: string): Promise<Found | null> {
  const r = await get(`https://logo.clearbit.com/${domain}?size=512&format=png`);
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.length > MAX ? null : { buf, mime: "image/png", source: `Clearbit: ${domain}` };
}

export type Candidate = { url: string; source: string; label: string; direct?: boolean };
const ALLOWED_HOSTS = ["commons.wikimedia.org", "upload.wikimedia.org", "cdn.brandfetch.io", "logo.clearbit.com", "www.google.com"];
/** Hosts conhecidos sempre; qualquer https quando `direct` (URL colada pelo admin). */
export const allowedLogoUrl = (u: string, direct = false) => { try { const x = new URL(u); return x.protocol === "https:" && (direct || ALLOWED_HOSTS.includes(x.hostname)); } catch { return false; } };

/** Wikidata: a propriedade P154 ("logo image") aponta para o arquivo oficial no Commons. É a fonte mais confiável para marcas conhecidas. */
async function fromWikidata(name: string, language = "en"): Promise<Candidate[]> {
  const out: Candidate[] = [];
  try {
    const u = new URL("https://www.wikidata.org/w/api.php");
    u.search = new URLSearchParams({ action: "wbsearchentities", search: name, language, type: "item", limit: "6", format: "json" }).toString();
    const j = (await (await get(u.toString())).json()) as { search?: { id: string; label?: string; description?: string }[] };
    // Só itens que a descrição liga a pneu/borracha/automotivo: "Magnum" também é sorvete, "Atlas" é tudo.
    const TIRE = /\b(tire|tyre|tires|tyres|pneu|pneus|neum[aá]tic|rubber|automotive|wheel|motor vehicle|borracha)/i;
    for (const e of (j.search || []).slice(0, 6)) {
      if (!TIRE.test(e.description || "")) continue;
      const c = new URL("https://www.wikidata.org/w/api.php");
      c.search = new URLSearchParams({ action: "wbgetclaims", entity: e.id, property: "P154", format: "json" }).toString();
      const k = (await (await get(c.toString())).json()) as { claims?: { P154?: { mainsnak?: { datavalue?: { value?: string } } }[] } };
      for (const cl of k.claims?.P154 || []) { const f = cl.mainsnak?.datavalue?.value; if (f) out.push({ url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}`, source: `Wikidata (logo oficial de "${e.label || e.id}"${e.description ? `, ${e.description}` : ""})`, label: f }); }
      if (out.length >= 3) break;
    }
  } catch {}
  return out;
}

/** Google Imagens via Custom Search JSON API (chave + cx do admin). Resultados são de qualquer site: o proxy aceita com direct=1. */
async function fromGoogleImages(q: string, key: string, cx: string): Promise<Candidate[]> {
  if (!key || !cx) return [];
  try {
    const u = new URL("https://www.googleapis.com/customsearch/v1");
    u.search = new URLSearchParams({ key, cx, q, searchType: "image", num: "8", safe: "active" }).toString();
    const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
    const text = await r.text();
    let j: { items?: { link: string; displayLink?: string; title?: string }[]; error?: { message?: string; code?: number }; searchInformation?: { totalResults?: string } } = {};
    try { j = JSON.parse(text); } catch { return [{ url: "", source: "Google Imagens", label: `erro: HTTP ${r.status} ${text.slice(0, 120)}` }]; }
    if (j.error) return [{ url: "", source: "Google Imagens", label: `erro: ${j.error.code || r.status} ${j.error.message}` }];
    if (!j.items?.length) return [{ url: "", source: "Google Imagens", label: `erro: 0 resultados (totalResults=${j.searchInformation?.totalResults ?? "?"}) — confira 'Pesquisa de imagens' e 'Pesquisar em toda a Web' no mecanismo` }];
    return j.items.map((it) => ({ url: it.link, source: `Google Imagens (${it.displayLink || ""})`, label: it.title || it.link, direct: true }));
  } catch (e) { return [{ url: "", source: "Google Imagens", label: `erro: ${String((e as Error).message)}` }]; }
}

/** Lista candidatos (sem baixar): Wikidata (logo oficial) → Commons (busca) → Brandfetch → Google Imagens (se houver chave) → favicon. */
export async function findCandidates(slug: string, brandfetchId = "", q = "", domain = "", google?: { key: string; cx: string }, label = ""): Promise<Candidate[]> {
  const base = LOGO_SOURCES[slug] || { domain: `${slug}.com`, q: `${slug} tire logo` };
  const s = { ...base, domain: domain || base.domain };
  const out: Candidate[] = [];
  const zh = ZH_NAMES[slug];
  if (!q) {
    out.push(...(await fromWikidata(label || slug)));
    out.push(...(await fromWikidata(`${label || slug} tire`)).filter((c) => !out.some((o) => o.url === c.url)));
    if (zh) out.push(...(await fromWikidata(zh.split(" ")[0], "zh")).filter((c) => !out.some((o) => o.url === c.url)).map((c) => ({ ...c, source: c.source.replace("Wikidata", "Wikidata (zh)") })));
  }
  try {
    const u = new URL("https://commons.wikimedia.org/w/api.php");
    u.search = new URLSearchParams({ action: "query", list: "search", srnamespace: "6", srsearch: q || s.q, srlimit: "30", format: "json" }).toString();
    const j = (await (await get(u.toString())).json()) as { query?: { search?: { title: string }[] } };
    const name = (label || slug).toLowerCase().replace(/[^a-z0-9]/g, "");
    const hits = (j.query?.search || []).map((x) => x.title).filter((t) => /\.(svg|png|webp|jpe?g)$/i.test(t) && (q || /logo/i.test(t)));
    // prioridade: nome da marca no arquivo + "logo" + SVG; o que não tem o nome da marca vai para o fim
    const score = (t: string) => (t.toLowerCase().replace(/[^a-z0-9]/g, "").includes(name) ? 0 : 10) + (/logo/i.test(t) ? 0 : 3) + (/\.svg$/i.test(t) ? 0 : 1) + t.length / 200;
    hits.sort((a, b) => score(a) - score(b));
    for (const t of hits.slice(0, 8)) { const file = t.replace(/^File:/, ""); out.push({ url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`, source: "Wikimedia Commons", label: file }); }
  } catch {}
  if (brandfetchId && process.env.BRANDFETCH_ENABLED === "1") for (const [kind, path] of [["logo", "/logo"], ["símbolo", "/symbol"], ["ícone", "/icon"], ["padrão", ""]] as const) out.push({ url: `https://cdn.brandfetch.io/${s.domain}${path}?c=${brandfetchId}`, source: `Brandfetch (${kind})`, label: s.domain });
  if (google?.key) {
    out.push(...(await fromGoogleImages(q || `${label || slug} tires logo png`, google.key, google.cx)));
    if (!q) out.push(...(await fromGoogleImages(`${label || slug} pneus logo`, google.key, google.cx)).map((c) => ({ ...c, source: c.source.replace("Google Imagens", "Google Imagens (pt)") })));
    if (!q && zh) out.push(...(await fromGoogleImages(`${zh} logo`, google.key, google.cx)).map((c) => ({ ...c, source: c.source.replace("Google Imagens", "Google Imagens (zh)") })));
  }
  out.push({ url: `https://www.google.com/s2/favicons?domain=${s.domain}&sz=256`, source: "Google (favicon, baixa qualidade)", label: s.domain });
  // sem duplicatas
  return out.filter((c, i) => (c.url ? out.findIndex((o) => o.url === c.url) === i : /^erro:/.test(c.label)));
}

/** Baixa uma URL candidata (só hosts conhecidos). */
export async function fetchLogoUrl(url: string, direct = false): Promise<Found> {
  if (!allowedLogoUrl(url, direct)) throw new Error("origem não permitida (use https)");
  const r = await get(url);
  const mime = (r.headers.get("content-type") || "").split(";")[0];
  if (!extOk(mime)) throw new Error(`tipo ${mime || "desconhecido"}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 4_000_000) throw new Error("arquivo acima de 4 MB");
  return { buf, mime, source: url };
}

/** Tenta as fontes em ordem; devolve null se nenhuma tiver um arquivo utilizável. */
export async function findLogo(slug: string, brandfetchId = ""): Promise<Found | null> {
  const s = LOGO_SOURCES[slug] || { domain: `${slug}.com`, q: `${slug} tire logo` };
  const tries = [() => fromCommons(s.q), () => fromBrandfetch(s.domain, brandfetchId), () => fromClearbit(s.domain)];
  for (const t of tries) { try { const f = await t(); if (f) return f; } catch {} }
  return null;
}
