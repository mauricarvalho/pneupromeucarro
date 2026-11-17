import { addProspects, addWatch, getSetting, pendingEnrich, saveEnrichment, saveWatchCheck, setSettings, setProspectStatus, watchDue } from "./db";
import { QUERIES, blockedDomain, checkLinkInHtml, extractPage, fetchPage, host, isPublicUrl, kindOf, scoreResult, searchWeb } from "./prospects";

const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";
const SITE_HOST = host(SITE);
export const MIN_SCORE = 3;

/** Roda `fn` sobre `items` com no máximo `n` em paralelo e para de abrir novos quando passa do prazo (a função da Vercel morre em 60 s). */
async function pool<T>(items: T[], n: number, deadline: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length && Date.now() < deadline) { const x = items[i++]; await fn(x).catch(() => {}); }
  }));
}

/** Busca as próximas `n` consultas da lista rotativa e grava os resultados que passam no filtro. Sem chave de busca, devolve provider: null. */
export async function runDiscovery(n = 4): Promise<{ provider: boolean; queries: string[]; seen: number; added: number; error?: string }> {
  const cur = Number(await getSetting("prospect_cursor").catch(() => "0")) || 0;
  const queries = Array.from({ length: n }, (_, i) => QUERIES[(cur + i) % QUERIES.length]);
  let seen = 0, added = 0; let error: string | undefined; let provider = false;
  for (const q of queries) {
    try {
      const hits = await searchWeb(q);
      if (hits === null) return { provider: false, queries: [], seen, added };
      provider = true;
      const rows = hits.filter((h) => isPublicUrl(h.url) && !blockedDomain(host(h.url), SITE_HOST)).map((h) => ({ url: h.url.split("#")[0], domain: host(h.url), title: h.title, snippet: h.snippet, query: q, score: scoreResult(h), kind: kindOf(h.title) })).filter((r) => r.score >= MIN_SCORE);
      seen += hits.length; added += await addProspects(rows);
    } catch (e) { error = (e as Error).message; }
  }
  if (provider) await setSettings({ prospect_cursor: String((cur + n) % QUERIES.length) }).catch(() => {});
  return { provider, queries, seen, added, error };
}

/** Abre as páginas ainda não lidas: título, contato, se cita concorrentes, se já linka para nós. Se já linka, entra direto no monitor. */
export async function enrichPending(limit: number, deadline: number): Promise<{ done: number; blocked: number; alreadyLinked: number }> {
  const rows = await pendingEnrich(limit);
  let done = 0, blocked = 0, alreadyLinked = 0;
  await pool(rows, 4, deadline, async (p) => {
    let note: string | null = null; let ex = null as ReturnType<typeof extractPage> | null;
    try {
      const r = await fetchPage(p.url);
      if (r.status >= 400 || !r.html) { note = r.status === 415 ? "não é uma página HTML" : `HTTP ${r.status}${r.status === 403 || r.status === 429 ? " (bloqueou o robô: abra à mão)" : ""}`; blocked++; }
      else ex = extractPage(r.html, SITE_HOST, r.finalUrl);
    } catch (e) { note = `não abriu: ${(e as Error).message}`.slice(0, 120); blocked++; }
    await saveEnrichment(p.id, { title: ex?.title || undefined, emails: ex?.emails.join(",") || "", contactUrl: ex?.contactUrl || null, competitors: ex?.competitors.join(",") || "", hasUs: !!ex?.hasUs, note, kind: ex ? kindOf(ex.title || p.title || "") : undefined });
    if (ex?.hasUs) { await setProspectStatus(p.id, "won"); await addWatch(p.url, ex.title || p.title, p.id); alreadyLinked++; }
    done++;
  });
  return { done, blocked, alreadyLinked };
}

/** Confere cada página do monitor e devolve o que mudou desde a última vez. */
export async function checkWatch(limit: number, deadline: number): Promise<{ checked: number; live: number; newlyLost: string[]; recovered: string[] }> {
  const rows = await watchDue(limit);
  const out = { checked: 0, live: 0, newlyLost: [] as string[], recovered: [] as string[] };
  await pool(rows, 5, deadline, async (w) => {
    let c: Parameters<typeof saveWatchCheck>[1];
    try {
      const r = await fetchPage(w.url, 10000);
      if (r.status >= 400 || r.status === 415) c = { http: r.status, live: false, rel: null, anchor: null, reachable: false };
      else { const k = checkLinkInHtml(r.html, SITE_HOST, r.finalUrl); c = { http: r.status, live: k.live, rel: k.rel, anchor: k.anchor, reachable: true }; }
    } catch { c = { http: null, live: false, rel: null, anchor: null, reachable: false }; }
    await saveWatchCheck(w.url, c);
    out.checked++;
    if (c.live) { out.live++; if (w.lost_at) out.recovered.push(w.url); }
    else if (!w.lost_at && w.last_live_at && w.fails + 1 >= 2) out.newlyLost.push(w.url); // só quem já esteve no ar pode "cair"
  });
  return out;
}
