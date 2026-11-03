import { timingSafeEqual } from "node:crypto";

/** Autoriza por ADMIN_TOKEN via header Authorization: Bearer, cookie "admin" ou ?token= (só para abrir a página). */
export function isAdmin(req: Request): boolean {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;
  const url = new URL(req.url);
  const auth = req.headers.get("authorization") || "";
  const cookie = req.headers.get("cookie") || "";
  const candidates = [
    auth.startsWith("Bearer ") ? auth.slice(7) : "",
    /(?:^|;\s*)admin=([^;]+)/.exec(cookie)?.[1] || "",
    url.searchParams.get("token") || "",
  ];
  return candidates.some((c) => c && c.length === expected.length && timingSafeEqual(Buffer.from(c), Buffer.from(expected)));
}

/** Interpreta a saída do gerador em lote do Mercado Afiliados: pares "url-do-anuncio … meli.la/xxx" em qualquer ordem/linhas. */
export function parseBatch(text: string): { itemId: string; url: string }[] {
  const out: { itemId: string; url: string }[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  // Formato A: cada linha contém o ID do anúncio (MLB-123 ou MLB123) e um link curto.
  for (const line of lines) {
    const id = /MLB-?(\d{6,})/i.exec(line);
    const short = /https?:\/\/(?:meli\.la|mercadolivre\.com\/sec)\/[A-Za-z0-9]+/.exec(line);
    if (id && short) out.push({ itemId: `MLB${id[1]}`, url: short[0] });
  }
  if (out.length) return out;
  // Formato B: linhas alternadas (URL do anúncio, depois link curto).
  let lastId: string | null = null;
  for (const line of lines) {
    const id = /MLB-?(\d{6,})/i.exec(line);
    const short = /https?:\/\/(?:meli\.la|mercadolivre\.com\/sec)\/[A-Za-z0-9]+/.exec(line);
    if (id && !short) lastId = `MLB${id[1]}`;
    else if (short && lastId) { out.push({ itemId: lastId, url: short[0] }); lastId = null; }
  }
  return out;
}

/** Formato posicional do gerador: uma linha por URL de entrada, na mesma ordem — ou um link meli.la,
 *  ou o aviso "não cumpre com os requisitos". Casa cada linha com o lote enviado. */
export function parsePositional(resultText: string, batchIds: string[]): { links: { itemId: string; url: string }[]; rejected: string[] } {
  const lines = resultText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const links: { itemId: string; url: string }[] = [];
  const rejected: string[] = [];
  lines.forEach((line, i) => {
    const id = batchIds[i];
    if (!id) return;
    const short = /https?:\/\/(?:meli\.la|mercadolivre\.com\/sec)\/[A-Za-z0-9]+/.exec(line);
    if (short) links.push({ itemId: id, url: short[0] });
    else if (/n[ãa]o cumpre|requisitos|⚠/i.test(line)) rejected.push(id);
  });
  return { links, rejected };
}

/** Resposta JSON do endpoint createLink do Mercado Afiliados: urls[] com origin_url + short_url ou error_code. */
export function parseCreateLinkJson(obj: unknown): { links: { itemId: string; url: string }[]; rejected: string[] } | null {
  const o = obj as { urls?: { origin_url?: string; short_url?: string; error_code?: number }[] } | null;
  if (!o || !Array.isArray(o.urls)) return null;
  const idOf = (u?: string) => { const m = /MLB-?(\d{6,})/i.exec(u || ""); return m ? `MLB${m[1]}` : null; };
  const links: { itemId: string; url: string }[] = [];
  const rejected: string[] = [];
  for (const u of o.urls) {
    const id = idOf(u.origin_url);
    if (!id) continue;
    if (u.short_url) links.push({ itemId: id, url: u.short_url });
    else if (u.error_code) rejected.push(id);
  }
  return { links, rejected };
}
