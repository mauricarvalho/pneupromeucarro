import { getSettings, addCommunityPosts, cheapestBySize, type CommunityPost } from "@/lib/db";
import { parseTireSize } from "@/lib/tireSize";
import { loadVehicles } from "@/lib/vehicles";
/** Monitor de comunidades brasileiras: encontra tópicos novos que falam de pneu (Reddit via JSON, fóruns via RSS ou pela
 *  própria página de listagem) e grava para responder à mão. Nada é postado automaticamente — postar em lote é o que faz
 *  o Reddit banir o domínio inteiro; aqui o ganho é não precisar vigiar dez sites por dia.
 *  Fontes vêm da configuração `community_sources`, uma por linha: `tipo|nome|url` com tipo reddit, rss ou html. */
export type Source = { kind: "reddit" | "rss" | "html"; name: string; url: string };
export const DEFAULT_SOURCES = `reddit|r/carros|https://www.reddit.com/r/carros
reddit|r/brasil|https://www.reddit.com/r/brasil`;
export const DEFAULT_KEYWORDS = "pneu, pneus, medida de pneu, qual pneu, marca de pneu";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

export function parseSources(text: string): Source[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const [kind, name, url] = l.split("|").map((x) => x.trim()); return { kind, name, url } as Source; })
    .filter((s) => ["reddit", "rss", "html"].includes(s.kind) && /^https?:\/\//.test(s.url || ""));
}
export async function communityConfig() {
  const s = await getSettings(["community_sources", "community_keywords", "community_email", "reddit_client_id", "reddit_secret"]).catch(() => ({} as Record<string, string>));
  redditCreds = { id: (s.reddit_client_id || "").trim(), secret: (s.reddit_secret || "").trim() };
  const kws = (s.community_keywords || DEFAULT_KEYWORDS).split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
  return { sources: parseSources(s.community_sources || DEFAULT_SOURCES), keywords: kws, email: (s.community_email || "contato@pneupromeucarro.com.br").trim() };
}
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Casa palavra-chave ou medida (205/55 R16) no texto. */
export function matches(text: string, kws: string[]) { const n = norm(text); return kws.some((k) => n.includes(norm(k))) || !!parseTireSize(text); }
const strip = (h: string) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

async function fetchText(url: string, accept = "text/html,application/json;q=0.9,*/*;q=0.8") {
  const r = await fetch(url, { headers: { "user-agent": UA, accept, "accept-language": "pt-BR,pt;q=0.9" }, cache: "no-store", signal: AbortSignal.timeout(12000), redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
type Found = { url: string; title: string; excerpt?: string; posted_at?: string | null };

/** Reddit bloqueia IP de nuvem sem OAuth (403). Com um app "script" (reddit.com/prefs/apps) o grant client_credentials dá
 *  token de 1 h e a leitura passa a ser pela api oauth.reddit.com. */
let redditCreds = { id: "", secret: "" };
let redditToken: { v: string; exp: number } | null = null;
async function redditAuth(): Promise<string | null> {
  if (!redditCreds.id || !redditCreds.secret) return null;
  if (redditToken && redditToken.exp > Date.now()) return redditToken.v;
  const r = await fetch("https://www.reddit.com/api/v1/access_token", { method: "POST", headers: { authorization: "Basic " + Buffer.from(`${redditCreds.id}:${redditCreds.secret}`).toString("base64"), "content-type": "application/x-www-form-urlencoded", "user-agent": "web:pneupromeucarro-monitor:1.0 (by /u/pneupromeucarro)" }, body: "grant_type=client_credentials", signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`Reddit OAuth ${r.status}`);
  const j = (await r.json()) as { access_token: string; expires_in: number };
  redditToken = { v: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
  return redditToken.v;
}

/** Reddit: busca "pneu" dentro do sub (JSON público) + os 50 mais novos. Sem login; se a Vercel levar 403, o status mostra. */
async function fromReddit(s: Source, kws: string[]): Promise<Found[]> {
  const sub = (s.url.match(/\/r\/([^/?#]+)/) || [])[1]; if (!sub) throw new Error("URL sem /r/<sub>");
  const token = await redditAuth();
  const base = token ? `https://oauth.reddit.com/r/${sub}` : `https://www.reddit.com/r/${sub}`;
  const q = encodeURIComponent(kws[0] || "pneu");
  const urls = [`${base}/search${token ? "" : ".json"}?q=${q}&restrict_sr=1&sort=new&limit=50&t=month&raw_json=1`, `${base}/new${token ? "" : ".json"}?limit=50&raw_json=1`];
  const out: Found[] = [];
  for (const u of urls) {
    const r = await fetch(u, { headers: token ? { authorization: `Bearer ${token}`, "user-agent": "web:pneupromeucarro-monitor:1.0 (by /u/pneupromeucarro)" } : { "user-agent": UA, accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}${token ? "" : " (sem OAuth: cadastre o app do Reddit)"}`);
    const j = (await r.json()) as { data?: { children?: { data: { title: string; selftext?: string; permalink: string; created_utc: number } }[] } };
    for (const c of j.data?.children || []) {
      const d = c.data; const text = `${d.title} ${d.selftext || ""}`;
      if (!matches(text, kws)) continue;
      out.push({ url: `https://www.reddit.com${d.permalink}`, title: d.title, excerpt: (d.selftext || "").slice(0, 400), posted_at: new Date(d.created_utc * 1000).toISOString() });
    }
  }
  return out;
}
/** RSS/Atom genérico. */
async function fromRss(s: Source, kws: string[]): Promise<Found[]> {
  const xml = await fetchText(s.url, "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8");
  const items = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  const out: Found[] = [];
  for (const it of items) {
    const title = strip((it.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
    let link = ((it.match(/<link[^>]*href="([^"]+)"/i) || it.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || "").replace(/&amp;/g, "&").trim();
    const wrapped = /google\.com\/url\?/.test(link) ? new URL(link).searchParams.get("url") : null; if (wrapped) link = wrapped; // Google Alerts
    const desc = strip((it.match(/<(description|summary|content)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2] || "").slice(0, 400);
    const date = (it.match(/<(pubDate|published|updated)[^>]*>([\s\S]*?)<\/\1>/i) || [])[2];
    if (!title || !link || !matches(`${title} ${desc}`, kws)) continue;
    out.push({ url: link, title, excerpt: desc, posted_at: date && !isNaN(Date.parse(date)) ? new Date(date).toISOString() : null });
  }
  return out;
}
/** Página de listagem de qualquer fórum: todo link cujo texto bate com as palavras-chave vira um tópico. Serve para phpBB,
 *  IPS, vBulletin e Pelando sem adaptador próprio; o custo é pegar algum link de menu de vez em quando (filtrado por tamanho). */
async function fromHtml(s: Source, kws: string[]): Promise<Found[]> {
  const html = await fetchText(s.url);
  const out: Found[] = []; const seen = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const text = strip(m[2]); if (text.length < 12 || text.length > 200 || !matches(text, kws)) continue;
    let href: string; try { href = new URL(m[1].replace(/&amp;/g, "&"), s.url).toString(); } catch { continue; }
    href = href.replace(/[?&](sid|s)=[^&]+/g, "").replace(/&start=\d+/, "");
    if (seen.has(href) || new URL(href).hostname !== new URL(s.url).hostname) continue;
    seen.add(href); out.push({ url: href, title: text });
  }
  return out;
}

export type ScanResult = { new: CommunityPost[]; sources: { name: string; found: number; added: number; error?: string }[] };
export async function scanCommunities(): Promise<ScanResult> {
  const cfg = await communityConfig();
  const res: ScanResult = { new: [], sources: [] };
  await Promise.all(cfg.sources.map(async (s) => {
    try {
      const found = await (s.kind === "reddit" ? fromReddit(s, cfg.keywords) : s.kind === "rss" ? fromRss(s, cfg.keywords) : fromHtml(s, cfg.keywords));
      const added = await addCommunityPosts(found.map((f) => ({ ...f, source: s.name, size: parseTireSize(`${f.title} ${f.excerpt || ""}`)?.canonical || null })));
      res.new.push(...added); res.sources.push({ name: s.name, found: found.length, added: added.length });
    } catch (e) { res.sources.push({ name: s.name, found: 0, added: 0, error: String((e as Error).message).slice(0, 120) }); }
  }));
  return res;
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
/** Resposta sugerida: acha a medida (no texto ou pelo modelo de carro citado) e traz o menor preço atual. Texto para colar
 *  e editar; propositalmente curto e sem link quando não há medida — responder sem vender é o que mantém a conta viva. */
export async function suggestReply(p: CommunityPost, site: string): Promise<string> {
  const text = `${p.title} ${p.excerpt || ""}`;
  let size = parseTireSize(text)?.canonical || p.size || null; let car = "";
  if (!size) {
    const n = norm(text);
    const v = loadVehicles().find((x) => n.includes(norm(x.modelo)) && x.sizes.length);
    if (v) { size = v.sizes[0].canonical; car = `${v.marca} ${v.modelo}`; }
  }
  if (!size) return `Depende da medida que está na lateral do pneu (ex.: 185/65 R15) e do uso (cidade, estrada, chuva). Diz a medida que eu ajudo a comparar.`;
  const slug = size.replace(/[\/ ]+/g, "-").toLowerCase();
  const c = (await cheapestBySize().catch(() => ({} as Record<string, never>)))[size];
  const intro = car ? `Para ${car} a medida original costuma ser ${size}.` : `Na medida ${size}:`;
  if (!c) return `${intro} Vale olhar o índice de carga/velocidade igual ao original e comparar preço entre lojas antes de fechar — a diferença entre vendedores passa de 30% na mesma medida.`;
  return `${intro} hoje o mais barato que achei foi ${c.brand || c.title.split(" ").slice(0, 3).join(" ")} a ${brl(c.price)} por pneu (${c.seller || "loja"}), de ${c.n} anúncios comparados. Se quiser ver todos com histórico de preço: ${site}/pneu/${slug}`;
}
