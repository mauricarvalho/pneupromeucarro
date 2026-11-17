// Prospecção de backlinks: achar páginas que falam de comparar/comprar pneu, ver se já linkam para concorrentes ou para nós,
// extrair um contato e preparar um e-mail individual. Nada é enviado: o envio é seu (e-mail automático em massa queima o domínio).
// Funções puras ficam aqui (testáveis sem rede); banco e execução ficam em prospectRun.ts.

export const COMPETITORS = ["buscape.com.br", "zoom.com.br", "pneus.org"];

/** Consultas rotativas (pt-BR). Cada rodada semanal usa 4; o ciclo completo leva ~3 semanas. */
export const QUERIES = [
  "comparador de preços de pneus",
  "sites para comparar preço de pneu",
  "onde comprar pneu barato online é seguro",
  "melhores sites para comprar pneus",
  "como comprar pneu pela internet",
  "como economizar na compra de pneus",
  "tabela de medidas de pneus por carro",
  "calculadora de pneus equivalentes aro",
  "como ler a medida do pneu 185/65 R15",
  "preço médio de pneu aro 15 aro 16",
  "kit 4 pneus ou unidade qual compensa",
  "índice de carga e velocidade do pneu o que significa",
];

/** Domínios que nunca viram prospect: lojas, redes sociais, buscadores, enciclopédia, e os próprios concorrentes (queremos páginas que citam eles, não eles). */
const BLOCK = [
  "mercadolivre.com.br", "mercadolibre.com", "magazineluiza.com.br", "amazon.com.br", "amazon.com", "shopee.com.br", "americanas.com.br", "casasbahia.com.br",
  "pneustore.com.br", "kabum.com.br", "aliexpress.com", "olx.com.br", "youtube.com", "facebook.com", "instagram.com", "twitter.com", "x.com", "linkedin.com",
  "pinterest.com", "tiktok.com", "reddit.com", "wikipedia.org", "google.com", "bing.com", "github.com", "medium.com", "gov.br", ...COMPETITORS,
];

export const host = (u: string): string => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const under = (h: string, d: string) => h === d || h.endsWith("." + d);

export function blockedDomain(h: string, siteHost: string): boolean {
  return !h || under(h, siteHost) || BLOCK.some((d) => under(h, d));
}

/** Só http(s) para hosts públicos. Barra localhost, IPs privados/loopback/link-local e nomes internos (SSRF: a URL vem de busca ou de campo de texto). */
export function isPublicUrl(u: string): boolean {
  let x: URL; try { x = new URL(u); } catch { return false; }
  if (x.protocol !== "http:" && x.protocol !== "https:") return false;
  const h = x.hostname.toLowerCase();
  if (!h.includes(".") || h.includes(":") || /\.(local|internal|localhost|lan|home|test)$/.test(h) || h === "localhost") return false;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (m) { const [a, b] = [Number(m[1]), Number(m[2])]; if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224) return false; }
  if (!m && /^[\d.]+$/.test(h)) return false; // numérico mas não é IPv4 completo (ex.: 10.1): ambíguo, recusa
  return true;
}

export function kindOf(title: string): "lista" | "guia" {
  return /comparador|comparar|compare|melhores sites|onde comprar|sites para|lojas|lista/i.test(title) ? "lista" : "guia";
}

/** Nota de 0 a ~8. Aceita a partir de 3: precisa falar de pneu e de comparar/comprar/guia. Penaliza páginas de produto. */
export function scoreResult(r: { url: string; title: string; snippet?: string }): number {
  const t = `${r.title} ${r.snippet || ""}`.toLowerCase();
  let s = 0;
  if (/pneu/.test(t)) s += 2;
  if (/comparador|comparar|compare/.test(t)) s += 3;
  if (/onde comprar|melhores sites|sites para|lojas|comprar pela internet|comprar online/.test(t)) s += 2;
  if (/guia|dicas|como (escolher|comprar|ler|economizar)|tabela|calculadora|medida/.test(t)) s += 1;
  let path = ""; try { path = new URL(r.url).pathname; } catch { /* ignora */ }
  if (/\/(produto|produtos|p|product|loja|shop|carrinho|checkout)(\/|$)/i.test(path)) s -= 3;
  if (/r\$\s?\d/.test(r.title.toLowerCase())) s -= 2;
  return s;
}

export type Extracted = { title: string; hasUs: boolean; competitors: string[]; emails: string[]; contactUrl: string | null };

const IMG_EXT = /\.(png|jpe?g|gif|webp|svg|avif|css|js)$/i;
const JUNK_MAIL = /(example\.|sentry|wixpress|schema\.org|domain\.com|email\.com|seuemail|@2x|noreply|no-reply)/i;

function anchors(html: string): { href: string; rel: string; text: string }[] {
  const out: { href: string; rel: string; text: string }[] = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi; let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(m[1])?.[1];
    if (!href) continue;
    out.push({ href: href.replace(/&amp;/g, "&").trim(), rel: (/\brel\s*=\s*["']([^"']*)["']/i.exec(m[1])?.[1] || "").toLowerCase(), text: m[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) });
  }
  return out;
}
const absolute = (href: string, base: string) => { try { return new URL(href, base).toString(); } catch { return ""; } };

export function extractPage(html: string, siteHost: string, base: string): Extracted {
  const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || "").replace(/\s+/g, " ").replace(/&amp;/g, "&").trim().slice(0, 160);
  const links = anchors(html);
  const hosts = new Set(links.map((l) => host(absolute(l.href, base))).filter(Boolean));
  const emails = new Set<string>();
  for (const l of links) { const m = /^mailto:([^?]+)/i.exec(l.href); if (m) emails.add(decodeURIComponent(m[1]).trim().toLowerCase()); }
  for (const m of html.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g)) emails.add(m[0].toLowerCase());
  const pageHost = host(base);
  const clean = [...emails].filter((e) => !IMG_EXT.test(e) && !JUNK_MAIL.test(e) && e.length < 80);
  // E-mail do próprio domínio da página vem primeiro: é quem responde pelo site.
  clean.sort((a, b) => Number(under(b.split("@")[1], pageHost)) - Number(under(a.split("@")[1], pageHost)));
  const contact = links.map((l) => absolute(l.href, base)).find((u) => { const h = host(u); return h && under(h, pageHost) && /contato|fale-conosco|contact|anuncie|sobre-nos|quem-somos/i.test(new URL(u).pathname); });
  return {
    title,
    hasUs: [...hosts].some((h) => under(h, siteHost)),
    competitors: COMPETITORS.filter((c) => [...hosts].some((h) => under(h, c))),
    emails: clean.slice(0, 3),
    contactUrl: contact || null,
  };
}

export type LinkCheck = { live: boolean; rel: string | null; anchor: string | null };
/** A página tem link para o nosso domínio? Se houver mais de um, prefere o que não é nofollow. `rel` volta "dofollow" ou o valor que impede (nofollow, ugc, sponsored). */
export function checkLinkInHtml(html: string, siteHost: string, base: string): LinkCheck {
  const ours = anchors(html).filter((l) => { const h = host(absolute(l.href, base)); return h && under(h, siteHost); });
  if (!ours.length) return { live: false, rel: null, anchor: null };
  const blocked = (rel: string) => /nofollow|ugc|sponsored/.test(rel);
  const best = ours.find((l) => !blocked(l.rel)) || ours[0];
  return { live: true, rel: blocked(best.rel) ? best.rel.split(/\s+/).filter((x) => /nofollow|ugc|sponsored/.test(x)).join(" ") : "dofollow", anchor: best.text || null };
}

// ---- Busca ----
export type SearchHit = { url: string; title: string; snippet: string };
/** Brave Search API (BRAVE_API_KEY) ou Google Programmable Search (GOOGLE_CSE_KEY + GOOGLE_CSE_CX). Sem chave nenhuma devolve null: a descoberta fica parada, o resto funciona. */
export async function searchWeb(q: string): Promise<SearchHit[] | null> {
  const brave = process.env.BRAVE_API_KEY;
  if (brave) {
    const r = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&country=br&search_lang=pt&count=20`, { headers: { accept: "application/json", "x-subscription-token": brave }, signal: AbortSignal.timeout(10000), cache: "no-store" });
    if (!r.ok) throw new Error(`Brave ${r.status}`);
    const j = (await r.json()) as { web?: { results?: { url: string; title: string; description?: string }[] } };
    return (j.web?.results || []).map((x) => ({ url: x.url, title: x.title, snippet: (x.description || "").replace(/<[^>]*>/g, "") }));
  }
  const key = process.env.GOOGLE_CSE_KEY, cx = process.env.GOOGLE_CSE_CX;
  if (key && cx) {
    const r = await fetch(`https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(key)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(q)}&num=10&gl=br&lr=lang_pt`, { signal: AbortSignal.timeout(10000), cache: "no-store" });
    if (!r.ok) throw new Error(`Google CSE ${r.status}`);
    const j = (await r.json()) as { items?: { link: string; title: string; snippet?: string }[] };
    return (j.items || []).map((x) => ({ url: x.link, title: x.title, snippet: x.snippet || "" }));
  }
  return null;
}

// ---- Download de página ----
const BOT_UA = "Mozilla/5.0 (compatible; PneuProMeuCarroBot/1.0; +https://pneupromeucarro.com.br)";
/** Baixa uma página pública. Segue até 3 redirecionamentos conferindo cada destino (um redirect para IP interno seria SSRF). Identifica-se como robô: se o site bloquear, fica anotado e você abre a página à mão. */
export async function fetchPage(u: string, timeoutMs = 8000): Promise<{ status: number; html: string; finalUrl: string }> {
  let cur = u;
  for (let hop = 0; hop < 4; hop++) {
    if (!isPublicUrl(cur)) throw new Error("URL não pública");
    const r = await fetch(cur, { headers: { "user-agent": BOT_UA, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "accept-language": "pt-BR,pt;q=0.9" }, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { cur = new URL(r.headers.get("location")!, cur).toString(); continue; }
    const ct = r.headers.get("content-type") || "";
    if (r.ok && ct && !/html|text|xml/i.test(ct)) return { status: 415, html: "", finalUrl: cur };
    const html = r.ok ? (await r.text()).slice(0, 1_200_000) : "";
    return { status: r.status, html, finalUrl: cur };
  }
  throw new Error("redirecionamentos demais");
}

// ---- Texto do e-mail ----
export type OutreachInput = { title: string; url: string; kind: string; competitors: string[]; sentDays?: number };
const NAMES: Record<string, string> = { "buscape.com.br": "o Buscapé", "zoom.com.br": "o Zoom", "pneus.org": "o pneus.org" };
const nice = (h: string) => NAMES[h] || h;
const shorten = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** Rascunho individual, sem nome de pessoa (marca apenas). Só afirma o que o site faz de fato. Um lembrete no máximo, 7 dias depois. */
export function draftOutreach(p: OutreachInput, site: string): { subject: string; body: string } {
  const clean = site.replace(/\/$/, "");
  const label = shorten(p.title.replace(/\s*[|\-–—·].*$/, "").trim() || p.url, 70);
  const bare = clean.replace(/^https?:\/\//, "");
  if ((p.sentDays ?? 0) >= 7) {
    return { subject: `Re: ${label}`, body: `Olá,\n\nVoltando só uma vez ao e-mail sobre a página "${label}" (${p.url}). Se o ${bare} não servir para os seus leitores, sem problema, e não escrevo de novo.\n\nObrigado pela atenção,\nEquipe Pneu pro Meu Carro\n${clean}` };
  }
  const cites = p.competitors.length ? ` e vi que ela cita ${p.competitors.map(nice).join(" e ")}` : "";
  const ask = p.kind === "lista"
    ? "Se fizer sentido para os seus leitores, ficaria feliz se o site entrasse nessa lista. Se preferir, indico a medida e o preço de hoje para você conferir antes de decidir."
    : `Se algum trecho falar de preço ou de medida, o ${bare}/dados traz a mediana por medida e por faixa de marca em CSV (licença CC BY), e pode ser citado com link. A calculadora de medidas equivalentes fica em ${clean}/calculadora.`;
  return {
    subject: p.kind === "lista" ? `Sugestão para a página "${label}"` : `Dado aberto para complementar "${label}"`,
    body: `Olá,\n\nLi a página "${label}" (${p.url})${cites}.\n\nMantemos o Pneu pro Meu Carro (${clean}), um comparador gratuito de preço de pneus por medida e por carro. A diferença prática: ele converte kit de 4 e unidade para preço por pneu, para a comparação não enganar, e guarda o histórico diário de preço de cada medida.\n\n${ask}\n\nSe não for o caso, é só ignorar. Mando no máximo um lembrete.\n\nObrigado,\nEquipe Pneu pro Meu Carro\n${clean}`,
  };
}

export const mailto = (email: string, subject: string, body: string) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
