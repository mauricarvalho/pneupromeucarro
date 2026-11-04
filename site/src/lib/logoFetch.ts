// Busca automática de logo por marca: Wikimedia Commons (SVG oficial) → Brandfetch (se houver client id) → Clearbit.
// Usado pelo admin (Marcas → "Buscar logos"). Devolve o arquivo; quem grava é a rota.
const UA = "pneupromeucarro/1.0 (admin; contato@pneupromeucarro.com.br)";
const MAX = 300_000;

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

export type Candidate = { url: string; source: string; label: string };
const ALLOWED_HOSTS = ["commons.wikimedia.org", "upload.wikimedia.org", "cdn.brandfetch.io", "logo.clearbit.com", "www.google.com"];
/** Hosts conhecidos sempre; qualquer https quando `direct` (URL colada pelo admin). */
export const allowedLogoUrl = (u: string, direct = false) => { try { const x = new URL(u); return x.protocol === "https:" && (direct || ALLOWED_HOSTS.includes(x.hostname)); } catch { return false; } };

/** Lista candidatos (sem baixar): até 8 do Commons + Brandfetch (se houver chave) + Clearbit. `q` sobrescreve a busca. */
export async function findCandidates(slug: string, brandfetchId = "", q = "", domain = ""): Promise<Candidate[]> {
  const base = LOGO_SOURCES[slug] || { domain: `${slug}.com`, q: `${slug} tire logo` };
  const s = { ...base, domain: domain || base.domain };
  const out: Candidate[] = [];
  try {
    const u = new URL("https://commons.wikimedia.org/w/api.php");
    u.search = new URLSearchParams({ action: "query", list: "search", srnamespace: "6", srsearch: q || s.q, srlimit: "30", format: "json" }).toString();
    const j = (await (await get(u.toString())).json()) as { query?: { search?: { title: string }[] } };
    const hits = (j.query?.search || []).map((x) => x.title).filter((t) => /\.(svg|png|webp|jpe?g)$/i.test(t) && (q || /logo/i.test(t)));
    hits.sort((a, b) => (/\.svg$/i.test(b) ? 1 : 0) - (/\.svg$/i.test(a) ? 1 : 0) || a.length - b.length);
    for (const t of hits.slice(0, 8)) { const file = t.replace(/^File:/, ""); out.push({ url: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`, source: "Wikimedia Commons", label: file }); }
  } catch {}
  if (brandfetchId) for (const [kind, path] of [["logo", "/logo"], ["símbolo", "/symbol"], ["ícone", "/icon"], ["padrão", ""]] as const) out.push({ url: `https://cdn.brandfetch.io/${s.domain}${path}?c=${brandfetchId}`, source: `Brandfetch (${kind})`, label: s.domain });
  out.push({ url: `https://logo.clearbit.com/${s.domain}?size=512&format=png`, source: "Clearbit (ícone)", label: s.domain });
  out.push({ url: `https://www.google.com/s2/favicons?domain=${s.domain}&sz=256`, source: "Google (favicon, baixa qualidade)", label: s.domain });
  return out;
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
