import { neon } from "@neondatabase/serverless";
import { FIXTURE_ON, fx, fixtureItems } from "./fixture";

// Cliente SQL simples (sem ORM): o schema é pequeno e SQL explícito é mais fácil de auditar.
// Sem DATABASE_URL (build local, preview sem banco) as funções devolvem vazio em vez de quebrar a página.
export function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

let ready: Promise<void> | null = null;
export function ensureSchema() {
  const db = sql();
  if (!db) return Promise.resolve();
  if (!ready) {
    ready = (async () => {
      await db`CREATE TABLE IF NOT EXISTS affiliate_links (
        store TEXT NOT NULL,
        item_id TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (store, item_id)
      )`;
      await db`CREATE TABLE IF NOT EXISTS ml_items (
        item_id TEXT PRIMARY KEY,
        size TEXT NOT NULL,
        title TEXT NOT NULL,
        brand TEXT,
        price NUMERIC,
        quantity INT NOT NULL DEFAULT 1,
        free_shipping BOOLEAN NOT NULL DEFAULT false,
        permalink TEXT NOT NULL,
        thumbnail TEXT,
        seller TEXT,
        sold INT,
        seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await db`CREATE INDEX IF NOT EXISTS ml_items_size ON ml_items (size)`;
      await db`ALTER TABLE ml_items ADD COLUMN IF NOT EXISTS attrs JSONB`;
      await db`CREATE TABLE IF NOT EXISTS affiliate_rejected (store TEXT NOT NULL, item_id TEXT NOT NULL, reason TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (store, item_id))`;
      await db`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await db`CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await db`CREATE TABLE IF NOT EXISTS brand_logos (slug TEXT PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await db`CREATE TABLE IF NOT EXISTS crawl_runs (id SERIAL PRIMARY KEY, started_at TIMESTAMPTZ NOT NULL, finished_at TIMESTAMPTZ, items INT, priced INT, purged INT, errors INT, detail JSONB)`;
      await db`CREATE TABLE IF NOT EXISTS price_history (item_id TEXT NOT NULL, day DATE NOT NULL, price NUMERIC(10,2) NOT NULL, quantity INT NOT NULL DEFAULT 1, PRIMARY KEY (item_id, day))`;
      // Curadoria manual por anúncio: quantidade corrigida, escondido, remold, revisado (sai da lista de anomalias)
      await db`CREATE TABLE IF NOT EXISTS item_overrides (item_id TEXT PRIMARY KEY, quantity INT, hidden BOOLEAN NOT NULL DEFAULT false, remold BOOLEAN NOT NULL DEFAULT false, reviewed BOOLEAN NOT NULL DEFAULT false, note TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await db`CREATE TABLE IF NOT EXISTS price_alerts (
        id SERIAL PRIMARY KEY, email TEXT NOT NULL, size TEXT NOT NULL, target NUMERIC(10,2) NOT NULL,
        token TEXT NOT NULL UNIQUE, confirmed_at TIMESTAMPTZ, notified_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (email, size)
      )`;
      // Reportes de visitantes sobre um anúncio (preço diferente, kit/unidade errado, fora do ar…). Curadoria em /admin/anomalias.
      await db`CREATE TABLE IF NOT EXISTS item_reports (id SERIAL PRIMARY KEY, item_id TEXT NOT NULL, size TEXT, reason TEXT NOT NULL, note TEXT, ip TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), resolved_at TIMESTAMPTZ)`;
      // Cliques em "Ver na loja" (primeira parte, sem cookie): loja, anúncio, página de origem, cidade (geo da Vercel), aparelho, IP com hash.
      await db`CREATE TABLE IF NOT EXISTS offer_clicks (id SERIAL PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), item_id TEXT, store TEXT, title TEXT, size TEXT, page TEXT, city TEXT, region TEXT, country TEXT, device TEXT, ref TEXT, ip TEXT)`;
      await db`CREATE INDEX IF NOT EXISTS offer_clicks_created ON offer_clicks (created_at DESC)`;
      // Tópicos de comunidades (Reddit, fóruns) que falam de pneu: achados pelo monitor, respondidos à mão.
      await db`CREATE TABLE IF NOT EXISTS community_posts (id SERIAL PRIMARY KEY, url TEXT UNIQUE NOT NULL, source TEXT NOT NULL, title TEXT NOT NULL, excerpt TEXT, size TEXT, posted_at TIMESTAMPTZ, found_at TIMESTAMPTZ NOT NULL DEFAULT now(), status TEXT NOT NULL DEFAULT 'new')`;
      // Fila de posts para redes sociais (fase 1: texto e imagem gerados aqui, publicação manual). O texto de preço é calculado ao abrir a página, só kind+ref ficam gravados.
      await db`CREATE TABLE IF NOT EXISTS social_posts (id SERIAL PRIMARY KEY, kind TEXT NOT NULL, ref TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), posted_at TIMESTAMPTZ)`;
      // Prospecção de backlinks: páginas que falam de pneu, com contato extraído e status do outreach (manual). emails/competitors vão como texto separado por vírgula.
      await db`CREATE TABLE IF NOT EXISTS link_prospects (id SERIAL PRIMARY KEY, url TEXT UNIQUE NOT NULL, domain TEXT NOT NULL, title TEXT, snippet TEXT, query TEXT, score INT NOT NULL DEFAULT 0, kind TEXT NOT NULL DEFAULT 'guia', status TEXT NOT NULL DEFAULT 'new', emails TEXT, contact_url TEXT, competitors TEXT, has_us BOOLEAN NOT NULL DEFAULT false, fetch_note TEXT, enriched_at TIMESTAMPTZ, found_at TIMESTAMPTZ NOT NULL DEFAULT now(), contacted_at TIMESTAMPTZ, note TEXT)`;
      await db`CREATE INDEX IF NOT EXISTS link_prospects_domain ON link_prospects (domain)`;
      // Monitor: páginas onde já existe (ou deveria existir) um link para o site. fails conta checagens seguidas sem achar o link.
      await db`CREATE TABLE IF NOT EXISTS backlink_watch (url TEXT PRIMARY KEY, prospect_id INT, label TEXT, added_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_checked TIMESTAMPTZ, live BOOLEAN, rel TEXT, anchor TEXT, http INT, fails INT NOT NULL DEFAULT 0, last_live_at TIMESTAMPTZ, lost_at TIMESTAMPTZ)`;
    })();
  }
  return ready;
}

export async function getAffiliateLinks(store: string): Promise<Record<string, string>> {
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT item_id, url FROM affiliate_links WHERE store = ${store}`) as { item_id: string; url: string }[];
  return Object.fromEntries(rows.map((r) => [r.item_id, r.url]));
}

export async function upsertAffiliateLinks(store: string, pairs: { itemId: string; url: string }[]) {
  const db = sql();
  if (!db || !pairs.length) return 0;
  await ensureSchema();
  let n = 0;
  for (const p of pairs) {
    await db`INSERT INTO affiliate_links (store, item_id, url) VALUES (${store}, ${p.itemId}, ${p.url})
             ON CONFLICT (store, item_id) DO UPDATE SET url = EXCLUDED.url`;
    n++;
  }
  return n;
}

export type MlItemRow = { item_id: string; size: string; title: string; brand: string | null; price: string | null; quantity: number; free_shipping: boolean; permalink: string; thumbnail: string | null; seller: string | null; sold: number | null; attrs?: Record<string, string> | null };

export async function upsertMlItems(items: Omit<MlItemRow, "seen_at">[]) {
  const db = sql();
  if (!db || !items.length) return;
  await ensureSchema();
  const rejected = new Set(((await db`SELECT item_id FROM affiliate_rejected WHERE store = 'mercadolivre'`) as { item_id: string }[]).map((r) => r.item_id));
  for (const i of items) {
    if (rejected.has(i.item_id)) continue; // vendedor fora do programa: nunca volta para o site
    await db`INSERT INTO ml_items (item_id, size, title, brand, price, quantity, free_shipping, permalink, thumbnail, seller, sold, attrs, seen_at)
             VALUES (${i.item_id}, ${i.size}, ${i.title}, ${i.brand}, ${i.price}, ${i.quantity}, ${i.free_shipping}, ${i.permalink}, ${i.thumbnail}, ${i.seller}, ${i.sold}, ${i.attrs ? JSON.stringify(i.attrs) : null}, now())
             ON CONFLICT (item_id) DO UPDATE SET price = EXCLUDED.price, quantity = EXCLUDED.quantity, free_shipping = EXCLUDED.free_shipping, thumbnail = EXCLUDED.thumbnail, sold = EXCLUDED.sold, attrs = COALESCE(EXCLUDED.attrs, ml_items.attrs), seen_at = now()`;
    // Um ponto por anúncio por dia; o último crawl do dia prevalece.
    if (Number(i.price) > 0) await db`INSERT INTO price_history (item_id, day, price, quantity) VALUES (${i.item_id}, CURRENT_DATE, ${i.price}, ${i.quantity})
             ON CONFLICT (item_id, day) DO UPDATE SET price = EXCLUDED.price, quantity = EXCLUDED.quantity`;
    await db`UPDATE ml_items m SET quantity = o.quantity FROM item_overrides o WHERE o.item_id = m.item_id AND m.item_id = ${i.item_id} AND o.quantity IS NOT NULL AND m.quantity <> o.quantity`;
  }
}

// Medidas mais buscadas primeiro: os primeiros lotes já cobrem as páginas de maior tráfego.
const POPULAR = ["185/65 R15","175/70 R14","205/55 R16","175/65 R14","185/60 R15","195/55 R16","205/60 R16","215/60 R17","165/70 R14","195/65 R15","185/70 R14","215/55 R17","205/65 R16","175/70 R13","225/55 R18","265/65 R17","215/65 R16","195/60 R16","205/50 R17","225/45 R17"];

export async function pendingMlItems(limit = 600): Promise<MlItemRow[]> {
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.* FROM ml_items m
                   LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   LEFT JOIN affiliate_rejected r ON r.store = 'mercadolivre' AND r.item_id = m.item_id
                   WHERE a.item_id IS NULL AND r.item_id IS NULL AND m.item_id NOT LIKE 'LM-%' AND m.seen_at > now() - interval '14 days'
                   ORDER BY array_position(${POPULAR}::text[], m.size) NULLS LAST, m.size, m.price ASC NULLS LAST LIMIT ${limit}`) as MlItemRow[];
}

/** Anúncios da medida vistos nos últimos 14 dias. `url` é o link de afiliado quando já foi gerado; senão null (a página usa o permalink). */
export async function mlItemsBySize(size: string): Promise<(MlItemRow & { url: string | null })[]> {
  if (FIXTURE_ON) return fx.mlItemsBySize(size);
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.*, a.url FROM ml_items m LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   WHERE m.size = ${size} AND m.seen_at > now() - interval '7 days' AND m.price > 0
                     AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                   ORDER BY (m.price IS NULL OR m.price = 0), (m.price / NULLIF(m.quantity,0)) ASC NULLS LAST`) as (MlItemRow & { url: string | null })[];
}

/** Menor preço por pneu de cada medida (para a home e os chips). */
export async function minPriceBySize(): Promise<Record<string, { price: number; n: number }>> {
  if (FIXTURE_ON) return fx.minPriceBySize();
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT m.size, MIN(m.price / NULLIF(m.quantity,0))::float AS price, COUNT(*)::int AS n FROM ml_items m
                         WHERE m.price > 0 AND m.seen_at > now() - interval '7 days' AND m.title !~* 'remold|recauchut|reform|recap'
                           AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden) GROUP BY m.size`) as { size: string; price: number; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.size, { price: r.price, n: r.n }]));
}

export async function getSetting(key: string): Promise<string | null> {
  const db = sql();
  if (!db) return null;
  await ensureSchema();
  const rows = (await db`SELECT value FROM settings WHERE key = ${key}`) as { value: string }[];
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const db = sql();
  if (!db) return;
  await ensureSchema();
  await db`INSERT INTO settings (key, value, updated_at) VALUES (${key}, ${value}, now()) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}

/** Apaga anúncios que a loja confirmou sem estoque (o site não deve mostrar preço de produto que ela não vende). */
export async function deleteMlItems(ids: string[]): Promise<number> {
  const db = sql();
  if (!db || !ids.length) return 0;
  await ensureSchema();
  return ((await db`DELETE FROM ml_items WHERE item_id = ANY(${ids}) RETURNING item_id`) as unknown[]).length;
}

export async function rejectItems(store: string, itemIds: string[], reason = "fora do programa") {
  const db = sql();
  if (!db || !itemIds.length) return 0;
  await ensureSchema();
  for (const id of itemIds) await db`INSERT INTO affiliate_rejected (store, item_id, reason) VALUES (${store}, ${id}, ${reason}) ON CONFLICT DO NOTHING`;
  return itemIds.length;
}

/** Ofertas do dia: o anúncio mais barato (por pneu) de cada medida, com foto e preço, para a vitrine da home. */
export async function topDeals(limit = 6, brands?: string[]): Promise<(MlItemRow & { url: string | null; unit: number })[]> {
  if (FIXTURE_ON) return fx.topDeals(limit);
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  const BR = brands && brands.length ? brands : null;
  return ((await db`SELECT DISTINCT ON (m.size) m.*, a.url, (m.price / NULLIF(m.quantity,0))::float AS unit
                   FROM ml_items m LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   WHERE m.price > 0 AND m.thumbnail IS NOT NULL AND m.seen_at > now() - interval '14 days'
                     AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                     AND m.size = ANY(${POPULAR})
                     AND m.title !~* 'remold|recauchut|reform|recap'
                     AND (${BR}::text[] IS NULL OR m.brand = ANY(${BR}::text[]))
                   ORDER BY m.size, (m.price / NULLIF(m.quantity,0)) ASC
                   LIMIT ${limit * 3}`) as (MlItemRow & { url: string | null; unit: number })[]).sort((a, b) => a.unit - b.unit).slice(0, limit);
}

// Alertas de preço
export type AlertRow = { id: number; email: string; size: string; target: string; token: string; confirmed_at: string | null; notified_at: string | null };

export async function upsertAlert(email: string, size: string, target: number, token: string): Promise<AlertRow | null> {
  const db = sql();
  if (!db) return null;
  await ensureSchema();
  const rows = (await db`INSERT INTO price_alerts (email, size, target, token) VALUES (${email}, ${size}, ${target}, ${token})
                         ON CONFLICT (email, size) DO UPDATE SET target = EXCLUDED.target, notified_at = NULL RETURNING *`) as AlertRow[];
  return rows[0] || null;
}

export async function confirmAlert(token: string): Promise<AlertRow | null> {
  const db = sql();
  if (!db) return null;
  const rows = (await db`UPDATE price_alerts SET confirmed_at = COALESCE(confirmed_at, now()) WHERE token = ${token} RETURNING *`) as AlertRow[];
  return rows[0] || null;
}

export async function deleteAlert(token: string) {
  const db = sql();
  if (!db) return;
  await db`DELETE FROM price_alerts WHERE token = ${token}`;
}

/** Alertas confirmados cuja medida tem anúncio abaixo do alvo e que não foram avisados nos últimos 7 dias. */
export async function dueAlerts(): Promise<(AlertRow & { min: number })[]> {
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT p.*, x.min FROM price_alerts p
                   JOIN (SELECT size, MIN(price / NULLIF(quantity,0))::float AS min FROM ml_items
                         WHERE price > 0 AND seen_at > now() - interval '3 days' AND item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden) GROUP BY size) x ON x.size = p.size
                   WHERE p.confirmed_at IS NOT NULL AND x.min <= p.target
                     AND (p.notified_at IS NULL OR p.notified_at < now() - interval '7 days')`) as (AlertRow & { min: number })[];
}

export async function markNotified(ids: number[]) {
  const db = sql();
  if (!db || !ids.length) return;
  await db`UPDATE price_alerts SET notified_at = now() WHERE id = ANY(${ids})`;
}

/** Totais para o admin: anúncios vistos nos últimos 14 dias, com preço, medidas cobertas, produtos distintos (marca+título). */
export async function inventoryStats(): Promise<{ items: number; priced: number; sizes: number; products: number; sellers: number }> {
  if (FIXTURE_ON) return fx.inventoryStats();
  const db = sql();
  if (!db) return { items: 0, priced: 0, sizes: 0, products: 0, sellers: 0 };
  await ensureSchema();
  const r = (await db`SELECT COUNT(*)::int AS items, COUNT(*) FILTER (WHERE m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden))::int AS priced, COUNT(DISTINCT size)::int AS sizes,
                             COUNT(DISTINCT title)::int AS products, COUNT(DISTINCT seller)::int AS sellers
                      FROM ml_items m WHERE seen_at > now() - interval '7 days'`) as { items: number; priced: number; sizes: number; products: number; sellers: number }[];
  return r[0];
}

/** Histórico de preço por pneu (unitário) dos anúncios da medida, últimos N dias. */
export async function priceHistoryBySize(size: string, days = 90): Promise<Record<string, { d: string; p: number }[]>> {
  if (FIXTURE_ON) return fx.priceHistoryBySize(size);
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT h.item_id, to_char(h.day, 'YYYY-MM-DD') AS d, (h.price / NULLIF(h.quantity,0))::float AS p
                         FROM price_history h JOIN ml_items m ON m.item_id = h.item_id
                         WHERE m.size = ${size} AND h.day > CURRENT_DATE - ${days}::int ORDER BY h.day`) as { item_id: string; d: string; p: number }[];
  const out: Record<string, { d: string; p: number }[]> = {};
  for (const r of rows) (out[r.item_id] ||= []).push({ d: r.d, p: r.p });
  return out;
}

/** Limpeza: anúncios sem preço (não comparáveis) e anúncios não vistos há 7 dias (saíram do ar ou do catálogo). */
export async function purgeStaleItems(): Promise<number> {
  const db = sql();
  if (!db) return 0;
  await ensureSchema();
  // Lojas parceiras (LM- feed Lomadee, LS- crawl): saem em 4 dias sem serem vistas (sem estoque ou fora do ar; o rodízio revisita tudo em 1–2 dias),
  // e preço por pneu abaixo de R$ 90 é leitura errada (parcela, desconto, opção sem estoque) e nunca pneu novo.
  const r = (await db`DELETE FROM ml_items WHERE price IS NULL OR price <= 0 OR seen_at < now() - interval '7 days'
                      OR (item_id ~ '^L[MS]-' AND (seen_at < now() - interval '4 days' OR price / NULLIF(quantity, 0) < 90))
                      OR item_id IN (SELECT item_id FROM affiliate_rejected WHERE store = 'mercadolivre') RETURNING item_id`) as { item_id: string }[];
  return r.length;
}

// ---- Marcas ----
export type BrandSizeRow = { brand: string; size: string; min: number; models: number; items: number; free: number };

/** Menor preço por pneu, modelos e anúncios de cada marca em cada medida (pneu novo, últimos 7 dias). */
export async function brandSizeStats(): Promise<BrandSizeRow[]> {
  if (FIXTURE_ON) return fx.brandSizeStats();
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT brand, size, MIN(price / NULLIF(quantity,0))::float AS min, COUNT(DISTINCT title)::int AS models, COUNT(*)::int AS items,
                          COUNT(*) FILTER (WHERE free_shipping)::int AS free
                   FROM ml_items m WHERE price > 0 AND brand IS NOT NULL AND seen_at > now() - interval '7 days' AND title !~* 'remold|recauchut|reform|recap' AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                   GROUP BY brand, size`) as BrandSizeRow[];
}

/** Mediana do preço por pneu de cada medida (pneu novo), base do índice de preço das marcas. */
export async function sizeMedians(): Promise<Record<string, number>> {
  if (FIXTURE_ON) return fx.sizeMedians();
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT size, percentile_cont(0.5) WITHIN GROUP (ORDER BY price / NULLIF(quantity,0))::float AS med
                         FROM ml_items m WHERE price > 0 AND seen_at > now() - interval '7 days' AND title !~* 'remold|recauchut|reform|recap' AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden) GROUP BY size`) as { size: string; med: number }[];
  return Object.fromEntries(rows.map((r) => [r.size, r.med]));
}

/** Uma foto por marca: o anúncio mais vendido da marca que tem imagem. */
export async function brandThumbs(): Promise<Record<string, string>> {
  if (FIXTURE_ON) return fx.brandThumbs();
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT DISTINCT ON (brand) brand, thumbnail FROM ml_items m
                         WHERE brand IS NOT NULL AND thumbnail IS NOT NULL AND price > 0 AND seen_at > now() - interval '7 days' AND title !~* 'remold|recauchut|reform|recap' AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                         ORDER BY brand, sold DESC NULLS LAST`) as { brand: string; thumbnail: string }[];
  return Object.fromEntries(rows.map((r) => [r.brand, r.thumbnail]));
}

/** Anúncios de uma marca (todas as medidas), mais baratos por pneu primeiro. */
export async function mlItemsByBrand(brand: string): Promise<(MlItemRow & { url: string | null })[]> {
  if (FIXTURE_ON) return fx.mlItemsByBrand(brand);
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.*, a.url FROM ml_items m LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   WHERE m.brand = ${brand} AND m.price > 0 AND m.seen_at > now() - interval '7 days'
                     AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                   ORDER BY (m.price / NULLIF(m.quantity,0)) ASC`) as (MlItemRow & { url: string | null })[];
}

export async function getSettings(keys: string[]): Promise<Record<string, string>> {
  const db = sql();
  if (!db || !keys.length) return {};
  await ensureSchema();
  const rows = (await db`SELECT key, value FROM settings WHERE key = ANY(${keys})`) as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSettings(entries: Record<string, string>) {
  for (const [k, v] of Object.entries(entries)) {
    if (v === "") { const db = sql(); if (db) await db`DELETE FROM settings WHERE key = ${k}`; }
    else await setSetting(k, v);
  }
}

export async function putLogo(slug: string, mime: string, data: Buffer) {
  const db = sql(); if (!db) return;
  await ensureSchema();
  await db`INSERT INTO brand_logos (slug, mime, data, updated_at) VALUES (${slug}, ${mime}, ${data}, now()) ON CONFLICT (slug) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = now()`;
}
export async function deleteLogo(slug: string) { const db = sql(); if (!db) return; await db`DELETE FROM brand_logos WHERE slug = ${slug}`; }
export async function getLogo(slug: string): Promise<{ mime: string; data: Buffer; updated_at: string } | null> {
  const db = sql(); if (!db) return null;
  await ensureSchema();
  const r = (await db`SELECT mime, data, updated_at FROM brand_logos WHERE slug = ${slug}`) as { mime: string; data: Buffer; updated_at: string }[];
  return r[0] || null;
}
export async function logoSlugs(): Promise<Set<string>> {
  const db = sql(); if (!db) return new Set();
  await ensureSchema();
  return new Set(((await db`SELECT slug FROM brand_logos`) as { slug: string }[]).map((r) => r.slug));
}
/** slug → versão (epoch do updated_at) para furar o cache do navegador/CDN quando o logo troca. */
export async function logoVersions(): Promise<Record<string, number>> {
  const db = sql(); if (!db) return {};
  await ensureSchema();
  return Object.fromEntries(((await db`SELECT slug, extract(epoch from updated_at)::bigint AS v FROM brand_logos`) as { slug: string; v: number }[]).map((r) => [r.slug, Number(r.v)]));
}

export async function recordCrawlRun(r: { started_at: Date; items: number; priced: number; purged: number; errors: number; detail: unknown }) {
  const db = sql(); if (!db) return;
  await ensureSchema();
  await db`INSERT INTO crawl_runs (started_at, finished_at, items, priced, purged, errors, detail) VALUES (${r.started_at}, now(), ${r.items}, ${r.priced}, ${r.purged}, ${r.errors}, ${JSON.stringify(r.detail)})`;
  await db`DELETE FROM crawl_runs WHERE id NOT IN (SELECT id FROM crawl_runs ORDER BY id DESC LIMIT 60)`;
}
export async function lastCrawlRuns(n = 10) {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT id, started_at, finished_at, items, priced, purged, errors FROM crawl_runs ORDER BY id DESC LIMIT ${n}`) as { id: number; started_at: string; finished_at: string; items: number; priced: number; purged: number; errors: number }[];
}

/** Anúncios cujo preço por pneu caiu nos últimos 7 dias (vs. o registro mais antigo dentro de 7 dias), maiores quedas primeiro. Pneu novo, medidas populares. */
export async function priceDrops(limit = 8, brands?: string[]): Promise<(MlItemRow & { url: string | null; unit: number; before: number })[]> {
  if (FIXTURE_ON) return fx.priceDrops(limit);
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  const BR = brands && brands.length ? brands : null;
  return (await db`SELECT m.*, a.url, (m.price / NULLIF(m.quantity,0))::float AS unit, h.before
                   FROM ml_items m
                   JOIN LATERAL (SELECT (price / NULLIF(quantity,0))::float AS before FROM price_history WHERE item_id = m.item_id AND day >= CURRENT_DATE - 7 ORDER BY day ASC LIMIT 1) h ON true
                   LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   WHERE m.price > 0 AND m.thumbnail IS NOT NULL AND m.seen_at > now() - interval '7 days'
                     AND m.title !~* 'remold|recauchut|reform|recap' AND m.size = ANY(${POPULAR})
                     AND (m.price / NULLIF(m.quantity,0)) < h.before * 0.97
                     AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                     AND (${BR}::text[] IS NULL OR m.brand = ANY(${BR}::text[]))
                   ORDER BY (h.before - m.price / NULLIF(m.quantity,0)) DESC LIMIT ${limit}`) as (MlItemRow & { url: string | null; unit: number; before: number })[];
}

/** Média dos menores preços diários da medida nos últimos 30 dias e quantos dias de histórico há. */
export async function sizeAvg30(size: string): Promise<{ avg: number; days: number } | null> {
  if (FIXTURE_ON) return fx.sizeAvg30(size);
  const db = sql();
  if (!db) return null;
  await ensureSchema();
  const r = (await db`SELECT AVG(dmin)::float AS avg, COUNT(*)::int AS days FROM (
                        SELECT h.day, MIN(h.price / NULLIF(h.quantity,0)) AS dmin FROM price_history h JOIN ml_items m ON m.item_id = h.item_id
                        WHERE m.size = ${size} AND h.day > CURRENT_DATE - 30 AND m.title !~* 'remold|recauchut|reform|recap' AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden) GROUP BY h.day) x`) as { avg: number | null; days: number }[];
  return r[0]?.avg ? { avg: r[0].avg, days: r[0].days } : null;
}

// ---- Curadoria de anúncios (overrides) ----
export type OverrideRow = { item_id: string; quantity: number | null; hidden: boolean; remold: boolean; reviewed: boolean; note: string | null };
export async function setOverride(itemId: string, patch: Partial<Omit<OverrideRow, "item_id">>) {
  const db = sql(); if (!db) return;
  await ensureSchema();
  const cur = ((await db`SELECT * FROM item_overrides WHERE item_id = ${itemId}`) as OverrideRow[])[0] || { item_id: itemId, quantity: null, hidden: false, remold: false, reviewed: false, note: null };
  const o = { ...cur, ...patch };
  await db`INSERT INTO item_overrides (item_id, quantity, hidden, remold, reviewed, note, updated_at) VALUES (${itemId}, ${o.quantity}, ${o.hidden}, ${o.remold}, ${o.reviewed}, ${o.note}, now())
           ON CONFLICT (item_id) DO UPDATE SET quantity = EXCLUDED.quantity, hidden = EXCLUDED.hidden, remold = EXCLUDED.remold, reviewed = EXCLUDED.reviewed, note = EXCLUDED.note, updated_at = now()`;
  if (o.quantity) await db`UPDATE ml_items SET quantity = ${o.quantity} WHERE item_id = ${itemId}`;
  // remold entra pelo título (é o que todas as consultas filtram); a marca "[Remold]" sobrevive ao crawl, que não reescreve título
  if (patch.remold === true) await db`UPDATE ml_items SET title = '[Remold] ' || title WHERE item_id = ${itemId} AND title !~* 'remold|recauchut|reform|recap'`;
  if (patch.remold === false) await db`UPDATE ml_items SET title = regexp_replace(title, '^\\[Remold\\] ', '') WHERE item_id = ${itemId}`;
}

export type Anomaly = MlItemRow & { unit: number; med: number; kind: "preco_baixo" | "preco_alto" | "kit_duvidoso"; url: string | null };
/** Anúncios suspeitos (não revisados): preço/pneu fora de ±45% da mediana da medida, ou quantidade que não bate com o título. */
export async function anomalies(limit = 150): Promise<Anomaly[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`WITH med AS (SELECT size, percentile_cont(0.5) WITHIN GROUP (ORDER BY price / NULLIF(quantity,0))::float AS med FROM ml_items
                                 WHERE price > 0 AND seen_at > now() - interval '7 days' AND title !~* 'remold|recauchut|reform|recap' GROUP BY size)
                   SELECT m.*, a.url, (m.price / NULLIF(m.quantity,0))::float AS unit, med.med,
                          CASE WHEN (m.price / NULLIF(m.quantity,0)) < med.med * 0.55 THEN 'preco_baixo'
                               WHEN (m.price / NULLIF(m.quantity,0)) > med.med * 1.45 THEN 'preco_alto'
                               ELSE 'kit_duvidoso' END AS kind
                   FROM ml_items m JOIN med ON med.size = m.size
                   LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   WHERE m.price > 0 AND m.seen_at > now() - interval '7 days'
                     AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee'))
                     AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE reviewed OR hidden)
                     AND ((m.price / NULLIF(m.quantity,0)) < med.med * 0.55 OR (m.price / NULLIF(m.quantity,0)) > med.med * 1.45
                          OR (m.quantity > 1 AND m.title !~* 'kit|jogo|\\yjg\\y|combo|conjunto|unid|\\yun\\y|\\ypar\\y|x\\s?[2-8]|pcs|pe[cç]as')
                          OR (m.quantity = 1 AND m.title ~* '(kit|jogo|combo)\\s*(c/|com|de)?\\s*[2-8]'))
                   ORDER BY abs(ln((m.price / NULLIF(m.quantity,0)) / med.med)) DESC LIMIT ${limit}`) as Anomaly[];
}
export async function overridesCount(): Promise<{ hidden: number; qty: number; remold: number; reviewed: number }> {
  const db = sql(); if (!db) return { hidden: 0, qty: 0, remold: 0, reviewed: 0 };
  await ensureSchema();
  const r = (await db`SELECT COUNT(*) FILTER (WHERE hidden)::int AS hidden, COUNT(*) FILTER (WHERE quantity IS NOT NULL)::int AS qty, COUNT(*) FILTER (WHERE remold)::int AS remold, COUNT(*) FILTER (WHERE reviewed)::int AS reviewed FROM item_overrides`) as { hidden: number; qty: number; remold: number; reviewed: number }[];
  return r[0];
}

/** Todos os anúncios com preço dos últimos 7 dias (com link), para análise em memória. Inclui remold (quem usa filtra). */
export async function allPricedItems(): Promise<(MlItemRow & { reviewed: boolean; hidden: boolean; url: string | null; qty_override: number | null })[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.*, a.url, COALESCE(o.reviewed, false) AS reviewed, COALESCE(o.hidden, false) AS hidden, o.quantity AS qty_override FROM ml_items m
                   LEFT JOIN affiliate_links a ON a.store IN ('mercadolivre','lomadee') AND a.item_id = m.item_id
                   LEFT JOIN item_overrides o ON o.item_id = m.item_id
                   WHERE m.price > 0 AND m.seen_at > now() - interval '7 days' AND a.item_id IS NOT NULL`) as (MlItemRow & { reviewed: boolean; hidden: boolean; url: string | null; qty_override: number | null })[];
}

/** Índice mensal (por medida): mediana do menor preço diário nos últimos 30 dias vs. 30 dias anteriores. */
export async function marketIndexSizes(): Promise<{ size: string; now: number; before: number | null; n: number }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`WITH d AS (
      SELECT m.size, h.day, MIN(h.price / NULLIF(h.quantity,0))::float AS dmin FROM price_history h JOIN ml_items m ON m.item_id = h.item_id
      WHERE h.day > CURRENT_DATE - 60 AND m.title !~* 'remold|recauchut|reform|recap' AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden) GROUP BY m.size, h.day)
    SELECT size,
      (percentile_cont(0.5) WITHIN GROUP (ORDER BY dmin) FILTER (WHERE day > CURRENT_DATE - 30))::float AS now,
      (percentile_cont(0.5) WITHIN GROUP (ORDER BY dmin) FILTER (WHERE day <= CURRENT_DATE - 30))::float AS before,
      COUNT(*) FILTER (WHERE day > CURRENT_DATE - 30)::int AS n
    FROM d GROUP BY size HAVING COUNT(*) FILTER (WHERE day > CURRENT_DATE - 30) >= 1 ORDER BY size`) as { size: string; now: number; before: number | null; n: number }[];
}
/** Preço por pneu de todos os anúncios ativos (para índice por faixa de marca). */
export async function activeUnitPrices(): Promise<{ brand: string; size: string; u: number }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT brand, size, (price / NULLIF(quantity,0))::float AS u FROM ml_items m WHERE price > 0 AND brand IS NOT NULL AND seen_at > now() - interval '7 days' AND title !~* 'remold|recauchut|reform|recap' AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)`) as { brand: string; size: string; u: number }[];
}

/** Anúncio mais barato (por pneu) de cada medida, com marca/modelo/loja: alimenta o assistente "meu carro" e os embeds. */
export type Cheapest = { size: string; price: number; brand: string | null; title: string; seller: string | null; n: number; free: boolean; item_id?: string };
export async function cheapestBySize(): Promise<Record<string, Cheapest>> {
  if (FIXTURE_ON) {
    const o: Record<string, Cheapest> = {};
    for (const r of fixtureItems()) { const u = Number(r.price) / r.quantity; const c = o[r.size]; if (!c || u < c.price) o[r.size] = { size: r.size, price: u, brand: r.brand, title: r.title, seller: r.seller, n: (c?.n || 0) + 1, free: r.free_shipping }; else c.n++; }
    return o;
  }
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT DISTINCT ON (m.size) m.size, (m.price / NULLIF(m.quantity,0))::float AS price, m.brand, m.title, m.seller, m.item_id, m.free_shipping AS free,
                           COUNT(*) OVER (PARTITION BY m.size)::int AS n
                         FROM ml_items m
                         WHERE m.price > 0 AND m.seen_at > now() - interval '7 days' AND m.title !~* 'remold|recauchut|reform|recap'
                           AND m.item_id IN (SELECT item_id FROM affiliate_links WHERE store IN ('mercadolivre','lomadee')) AND m.item_id NOT IN (SELECT item_id FROM item_overrides WHERE hidden)
                         ORDER BY m.size, price ASC`) as Cheapest[];
  return Object.fromEntries(rows.map((r) => [r.size, r]));
}

// ---- Reportes de anúncio (usuário comum) ----
export type ReportRow = { id: number; item_id: string; size: string | null; reason: string; note: string | null; created_at: string; title: string | null; brand: string | null; seller: string | null; price: number | null; quantity: number | null; thumbnail: string | null; permalink: string | null; url: string | null; hidden: boolean; qty_override: number | null; n: number };
export async function itemExists(itemId: string): Promise<boolean> {
  const db = sql(); if (!db) return false;
  await ensureSchema();
  const [{ n }] = (await db`SELECT COUNT(*)::int AS n FROM ml_items WHERE item_id = ${itemId}`) as { n: number }[];
  return n > 0;
}
export async function addReport(r: { item_id: string; size?: string; reason: string; note?: string; ip?: string }): Promise<{ ok: boolean; reason?: string }> {
  const db = sql(); if (!db) return { ok: false, reason: "sem banco" };
  await ensureSchema();
  // Limites globais (proteção do banco contra enxurrada): 300/hora no total e 20 abertos por anúncio.
  const [{ g }] = (await db`SELECT COUNT(*)::int AS g FROM item_reports WHERE created_at > now() - interval '1 hour'`) as { g: number }[];
  if (g >= 300) return { ok: false, reason: "limite" };
  const [{ o }] = (await db`SELECT COUNT(*)::int AS o FROM item_reports WHERE item_id = ${r.item_id} AND resolved_at IS NULL`) as { o: number }[];
  if (o >= 20) return { ok: true };
  // Limpeza: reportes resolvidos há mais de 90 dias saem (dado pessoal mínimo, só o hash do IP, mas ainda assim não acumula).
  await db`DELETE FROM item_reports WHERE resolved_at < now() - interval '90 days'`;
  // Limite por IP (hash): 10 reportes por hora, 1 por anúncio por dia.
  if (r.ip) {
    const [{ n }] = (await db`SELECT COUNT(*)::int AS n FROM item_reports WHERE ip = ${r.ip} AND created_at > now() - interval '1 hour'`) as { n: number }[];
    if (n >= 10) return { ok: false, reason: "limite" };
    const [{ d }] = (await db`SELECT COUNT(*)::int AS d FROM item_reports WHERE ip = ${r.ip} AND item_id = ${r.item_id} AND created_at > now() - interval '1 day'`) as { d: number }[];
    if (d >= 1) return { ok: true };
  }
  await db`INSERT INTO item_reports (item_id, size, reason, note, ip) VALUES (${r.item_id}, ${r.size || null}, ${r.reason}, ${r.note || null}, ${r.ip || null})`;
  return { ok: true };
}
export async function openReports(): Promise<ReportRow[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT DISTINCT ON (r.item_id) r.id, r.item_id, r.size, r.reason, r.note, r.created_at::text, m.title, m.brand, m.seller, m.price::float AS price, m.quantity, m.thumbnail, m.permalink, a.url,
                      COALESCE(o.hidden, false) AS hidden, o.quantity AS qty_override,
                      (SELECT COUNT(*)::int FROM item_reports x WHERE x.item_id = r.item_id AND x.resolved_at IS NULL) AS n
                   FROM item_reports r LEFT JOIN ml_items m ON m.item_id = r.item_id
                   LEFT JOIN affiliate_links a ON a.item_id = r.item_id AND a.store IN ('mercadolivre','lomadee')
                   LEFT JOIN item_overrides o ON o.item_id = r.item_id
                   WHERE r.resolved_at IS NULL ORDER BY r.item_id, r.created_at DESC`) as ReportRow[];
}
export async function resolveReports(itemId: string) {
  const db = sql(); if (!db) return;
  await db`UPDATE item_reports SET resolved_at = now() WHERE item_id = ${itemId} AND resolved_at IS NULL`;
}
export async function openReportsCount(): Promise<number> {
  const db = sql(); if (!db) return 0;
  await ensureSchema();
  const [{ n }] = (await db`SELECT COUNT(DISTINCT item_id)::int AS n FROM item_reports WHERE resolved_at IS NULL`) as { n: number }[];
  return n;
}

/** Reclassifica a marca de todos os anúncios ativos pelo título (mesma regra para ML e lojas). Devolve quantos mudaram. */
export async function rebrandItems(brandOf: (title: string) => string | null, isKnown: (brand: string) => boolean = () => true, isJunk: (title: string) => boolean = () => false): Promise<{ scanned: number; changed: number; removed: number; examples: string[] }> {
  const db = sql();
  if (!db) return { scanned: 0, changed: 0, removed: 0, examples: [] };
  await ensureSchema();
  // Remold, câmara, roda etc. que entraram antes do filtro: fora do banco (e dos links).
  const junk = ((await db`SELECT item_id, title FROM ml_items`) as { item_id: string; title: string }[]).filter((r) => isJunk(r.title)).map((r) => r.item_id);
  for (const id of junk) { await db`DELETE FROM affiliate_links WHERE item_id = ${id}`; await db`DELETE FROM price_history WHERE item_id = ${id}`.catch(() => {}); await db`DELETE FROM ml_items WHERE item_id = ${id}`; }
  const rows = (await db`SELECT item_id, title, brand FROM ml_items WHERE seen_at > now() - interval '30 days'`) as { item_id: string; title: string; brand: string | null }[];
  let changed = 0; const examples: string[] = [];
  for (const r of rows) {
    const b = brandOf(r.title) || (r.brand && isKnown(r.brand) ? r.brand : null); // sem marca no título: mantém só se a atual for marca de verdade
    if (b === r.brand) continue;
    await db`UPDATE ml_items SET brand = ${b} WHERE item_id = ${r.item_id}`;
    changed++; if (examples.length < 8) examples.push(`${r.brand || "—"} → ${b}: ${r.title.slice(0, 50)}`);
  }
  return { scanned: rows.length, changed, removed: junk.length, examples };
}

/** Auditoria de marcas: contagem por marca (anúncios ativos) e amostras de título para cada uma; títulos sem marca à parte. */
export async function brandAudit(): Promise<{ brands: { brand: string | null; n: number; titles: string[] }[] }> {
  const db = sql();
  if (!db) return { brands: [] };
  await ensureSchema();
  const rows = (await db`SELECT brand, count(*)::int AS n, (array_agg(title ORDER BY seen_at DESC))[1:4] AS titles FROM ml_items WHERE seen_at > now() - interval '30 days' GROUP BY brand ORDER BY n DESC`) as { brand: string | null; n: number; titles: string[] }[];
  return { brands: rows };
}

/** Remove anúncios por prefixo de id (ex.: "LM-" = feed do Lomadee) e seus links. Usado quando uma loja sai do ar/do programa. */
export async function purgeItemsByPrefix(prefix: string): Promise<number> {
  const db = sql();
  if (!db || !prefix) return 0;
  await ensureSchema();
  const like = `${prefix}%`;
  await db`DELETE FROM affiliate_links WHERE item_id LIKE ${like}`;
  const r = (await db`DELETE FROM ml_items WHERE item_id LIKE ${like} RETURNING item_id`) as { item_id: string }[];
  return r.length;
}

/** Alertas de preço: totais e os últimos cadastros (para o admin). */
export async function alertStats(): Promise<{ total: number; confirmed: number; pending: number; notified: number; week: number; recent: (AlertRow & { created_at: string })[]; bySize: { size: string; n: number }[] }> {
  const db = sql();
  const empty = { total: 0, confirmed: 0, pending: 0, notified: 0, week: 0, recent: [], bySize: [] };
  if (!db) return empty;
  await ensureSchema();
  const [t] = (await db`SELECT count(*)::int AS total, count(confirmed_at)::int AS confirmed, count(*) FILTER (WHERE confirmed_at IS NULL)::int AS pending,
                              count(notified_at)::int AS notified, count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS week FROM price_alerts`) as { total: number; confirmed: number; pending: number; notified: number; week: number }[];
  const recent = (await db`SELECT * FROM price_alerts ORDER BY created_at DESC LIMIT 50`) as (AlertRow & { created_at: string })[];
  const bySize = (await db`SELECT size, count(*)::int AS n FROM price_alerts WHERE confirmed_at IS NOT NULL GROUP BY size ORDER BY n DESC LIMIT 10`) as { size: string; n: number }[];
  return { ...t, recent, bySize };
}

// ---- Cliques em ofertas (analytics próprio) ----
export type ClickRow = { item_id: string | null; store: string | null; title: string | null; size: string | null; page: string | null; city: string | null; region: string | null; country: string | null; device: string | null; ref: string | null; ip: string | null };
export async function addClick(c: ClickRow): Promise<boolean> {
  const db = sql();
  if (!db) return false;
  await ensureSchema();
  // 60 cliques/hora por IP: o suficiente para uma pessoa comparando; barra script.
  if (c.ip) { const [{ n }] = (await db`SELECT COUNT(*)::int AS n FROM offer_clicks WHERE ip = ${c.ip} AND created_at > now() - interval '1 hour'`) as { n: number }[]; if (n >= 60) return false; }
  await db`INSERT INTO offer_clicks (item_id, store, title, size, page, city, region, country, device, ref, ip) VALUES (${c.item_id}, ${c.store}, ${c.title}, ${c.size}, ${c.page}, ${c.city}, ${c.region}, ${c.country}, ${c.device}, ${c.ref}, ${c.ip})`;
  return true;
}
export async function itemBrief(itemId: string): Promise<{ seller: string | null; title: string; size: string } | null> {
  const db = sql();
  if (!db) return null;
  const r = (await db`SELECT seller, title, size FROM ml_items WHERE item_id = ${itemId} LIMIT 1`) as { seller: string | null; title: string; size: string }[];
  return r[0] || null;
}
type Agg = { k: string; n: number }[];
export async function clickStats(days = 30): Promise<{ today: number; d7: number; d30: number; total: number; byDay: { d: string; n: number }[]; byStore: Agg; byCity: Agg; byPage: Agg; bySize: Agg; byTitle: Agg; byDevice: Agg; recent: (ClickRow & { id: number; created_at: string })[] }> {
  const db = sql();
  const empty = { today: 0, d7: 0, d30: 0, total: 0, byDay: [], byStore: [], byCity: [], byPage: [], bySize: [], byTitle: [], byDevice: [], recent: [] };
  if (!db) return empty;
  await ensureSchema();
  const iv = `${days} days`;
  const [t] = (await db`SELECT count(*) FILTER (WHERE created_at > date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo')::int AS today,
                              count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS d7, count(*) FILTER (WHERE created_at > now() - interval '30 days')::int AS d30, count(*)::int AS total FROM offer_clicks`) as { today: number; d7: number; d30: number; total: number }[];
  // Uma query por coluna (o driver não aceita nome de coluna como parâmetro).
  const Q: Record<string, () => Promise<Agg>> = {
    store: async () => (await db`SELECT COALESCE(store, '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
    city: async () => (await db`SELECT COALESCE(NULLIF(city, '') || COALESCE(' – ' || region, ''), '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
    page: async () => (await db`SELECT COALESCE(page, '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
    size: async () => (await db`SELECT COALESCE(size, '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
    title: async () => (await db`SELECT COALESCE(title, '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
    device: async () => (await db`SELECT COALESCE(device, '—') AS k, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY n DESC LIMIT 15`) as Agg,
  };
  const agg = (col: string) => Q[col]();
  const byDay = (await db`SELECT to_char(created_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS d, count(*)::int AS n FROM offer_clicks WHERE created_at > now() - ${iv}::interval GROUP BY 1 ORDER BY 1`) as { d: string; n: number }[];
  const recent = (await db`SELECT * FROM offer_clicks ORDER BY created_at DESC LIMIT 100`) as (ClickRow & { id: number; created_at: string })[];
  return { ...t, byDay, byStore: await agg("store"), byCity: await agg("city"), byPage: await agg("page"), bySize: await agg("size"), byTitle: await agg("title"), byDevice: await agg("device"), recent };
}
export async function purgeOldClicks(): Promise<void> { const db = sql(); if (!db) return; await db`DELETE FROM offer_clicks WHERE created_at < now() - interval '180 days'`; }

/** Monitor de comunidades: grava só URLs novas; devolve quantas entraram. */
export type CommunityPost = { id: number; url: string; source: string; title: string; excerpt: string | null; size: string | null; posted_at: string | null; found_at: string; status: string };
export async function addCommunityPosts(rows: { url: string; source: string; title: string; excerpt?: string | null; size?: string | null; posted_at?: string | null }[]): Promise<CommunityPost[]> {
  const db = sql(); if (!db || !rows.length) return [];
  await ensureSchema();
  const out: CommunityPost[] = [];
  for (const r of rows) {
    const ins = (await db`INSERT INTO community_posts (url, source, title, excerpt, size, posted_at) VALUES (${r.url}, ${r.source}, ${r.title.slice(0, 300)}, ${(r.excerpt || "").slice(0, 600) || null}, ${r.size || null}, ${r.posted_at || null}) ON CONFLICT (url) DO NOTHING RETURNING *`) as CommunityPost[];
    if (ins[0]) out.push(ins[0]);
  }
  return out;
}
export async function listCommunity(limit = 200): Promise<CommunityPost[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT * FROM community_posts ORDER BY (status = 'new') DESC, COALESCE(posted_at, found_at) DESC LIMIT ${limit}`) as CommunityPost[];
}
export async function setCommunityStatus(id: number, status: string) {
  const db = sql(); if (!db) return;
  await db`UPDATE community_posts SET status = ${status} WHERE id = ${id}`;
}
export async function communityCounts(): Promise<{ new: number; replied: number; total: number }> {
  const db = sql(); if (!db) return { new: 0, replied: 0, total: 0 };
  await ensureSchema();
  const r = (await db`SELECT COUNT(*) FILTER (WHERE status = 'new')::int AS new, COUNT(*) FILTER (WHERE status = 'replied')::int AS replied, COUNT(*)::int AS total FROM community_posts`) as { new: number; replied: number; total: number }[];
  return r[0] || { new: 0, replied: 0, total: 0 };
}

/** Títulos recentes com marca, para a auditoria de modelos no admin (o modelo é calculado em código, não no banco). */
export async function recentTitles(days = 30): Promise<{ brand: string | null; title: string; size: string; item_id: string }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT brand, title, size, item_id FROM ml_items WHERE seen_at > now() - make_interval(days => ${days}) AND price > 0`) as { brand: string | null; title: string; size: string; item_id: string }[];
}

// ---- Fila de posts sociais ----
export type SocialDbRow = { id: number; kind: "preco" | "dica"; ref: string; status: string; created_at: string };
export async function listSocial(limit = 60): Promise<SocialDbRow[]> {
  if (FIXTURE_ON) { const t = new Date().toISOString(); return [{ id: 3, kind: "preco", ref: "185/65 R15", status: "draft", created_at: t }, { id: 2, kind: "dica", ref: "1", status: "draft", created_at: t }, { id: 1, kind: "dica", ref: "5", status: "posted", created_at: t }]; }
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT id, kind, ref, status, created_at FROM social_posts ORDER BY (status = 'draft') DESC, created_at DESC LIMIT ${limit}`) as SocialDbRow[];
}
export async function recentSocial(days = 30): Promise<{ kind: string; ref: string }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT kind, ref FROM social_posts WHERE created_at > now() - make_interval(days => ${days}) ORDER BY created_at DESC, id DESC`) as { kind: string; ref: string }[];
}
export async function openSocialCount(): Promise<number> {
  const db = sql(); if (!db) return 0;
  await ensureSchema();
  return ((await db`SELECT COUNT(*)::int AS n FROM social_posts WHERE status = 'draft'`) as { n: number }[])[0]?.n || 0;
}
export async function addSocial(kind: string, ref: string): Promise<number | null> {
  const db = sql(); if (!db) return null;
  await ensureSchema();
  return ((await db`INSERT INTO social_posts (kind, ref) VALUES (${kind}, ${ref}) RETURNING id`) as { id: number }[])[0]?.id ?? null;
}
export async function setSocialStatus(id: number, status: string) {
  const db = sql(); if (!db) return;
  await db`UPDATE social_posts SET status = ${status}, posted_at = ${status === "posted" ? new Date().toISOString() : null} WHERE id = ${id}`;
}
/** Rascunho com mais de 5 dias já não reflete o preço nem o assunto do momento: sai da fila sozinho. */
export async function expireSocialDrafts(): Promise<number> {
  const db = sql(); if (!db) return 0;
  await ensureSchema();
  return ((await db`UPDATE social_posts SET status = 'skipped' WHERE status = 'draft' AND created_at < now() - interval '5 days' RETURNING id`) as unknown[]).length;
}

// ---- Prospecção de backlinks e monitor ----
export type Prospect = { id: number; url: string; domain: string; title: string | null; snippet: string | null; score: number; kind: string; status: string; emails: string | null; contact_url: string | null; competitors: string | null; has_us: boolean; fetch_note: string | null; enriched_at: string | null; found_at: string; contacted_at: string | null; note: string | null; domain_contacted: boolean };
export type WatchRow = { url: string; prospect_id: number | null; label: string | null; added_at: string; last_checked: string | null; live: boolean | null; rel: string | null; anchor: string | null; http: number | null; fails: number; last_live_at: string | null; lost_at: string | null };

export async function listProspects(limit = 200): Promise<Prospect[]> {
  if (FIXTURE_ON) {
    const t = new Date().toISOString();
    const base = { snippet: null, has_us: false, fetch_note: null, enriched_at: t, found_at: t, contacted_at: null, note: null, domain_contacted: false, contact_url: null };
    return [
      { ...base, id: 3, url: "https://blog-exemplo.test/sites-para-comparar-preco-de-pneu", domain: "blog-exemplo.test", title: "Sites para comparar preço de pneu | Blog Exemplo", score: 7, kind: "lista", status: "new", emails: "contato@blog-exemplo.test", competitors: "buscape.com.br,pneus.org" },
      { ...base, id: 2, url: "https://guia-auto.test/como-ler-a-medida-do-pneu", domain: "guia-auto.test", title: "Como ler a medida do pneu | Guia Auto", score: 4, kind: "guia", status: "new", emails: null, contact_url: "https://guia-auto.test/contato", competitors: "" },
      { ...base, id: 1, url: "https://revista.test/onde-comprar-pneu-online", domain: "revista.test", title: "Onde comprar pneu online | Revista", score: 6, kind: "lista", status: "sent", emails: "redacao@revista.test", competitors: "zoom.com.br", contacted_at: new Date(Date.now() - 9 * 86400000).toISOString() },
    ];
  }
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT p.*, EXISTS (SELECT 1 FROM link_prospects q WHERE q.domain = p.domain AND q.id <> p.id AND q.status IN ('sent','replied','won')) AS domain_contacted FROM link_prospects p ORDER BY (p.status = 'new') DESC, p.score DESC, p.found_at DESC LIMIT ${limit}`) as Prospect[];
}
export async function addProspects(rows: { url: string; domain: string; title?: string; snippet?: string; query?: string; score: number; kind: string }[]): Promise<number> {
  const db = sql(); if (!db || !rows.length) return 0;
  await ensureSchema();
  let n = 0;
  for (const r of rows) {
    const out = (await db`INSERT INTO link_prospects (url, domain, title, snippet, query, score, kind) VALUES (${r.url}, ${r.domain}, ${r.title || null}, ${r.snippet || null}, ${r.query || null}, ${r.score}, ${r.kind}) ON CONFLICT (url) DO NOTHING RETURNING id`) as unknown[];
    n += out.length;
  }
  return n;
}
export async function pendingEnrich(limit: number): Promise<{ id: number; url: string; domain: string; title: string | null }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT id, url, domain, title FROM link_prospects WHERE enriched_at IS NULL AND status = 'new' ORDER BY score DESC, id LIMIT ${limit}`) as { id: number; url: string; domain: string; title: string | null }[];
}
export async function saveEnrichment(id: number, e: { title?: string; emails: string; contactUrl: string | null; competitors: string; hasUs: boolean; note: string | null; kind?: string }) {
  const db = sql(); if (!db) return;
  await db`UPDATE link_prospects SET title = COALESCE(NULLIF(${e.title || ""}::text, ''), title), emails = ${e.emails || null}, contact_url = ${e.contactUrl}, competitors = ${e.competitors || null}, has_us = ${e.hasUs}, fetch_note = ${e.note}, kind = COALESCE(${e.kind ?? null}::text, kind), enriched_at = now() WHERE id = ${id}`;
}
export async function setProspectStatus(id: number, status: string): Promise<{ url: string; title: string | null } | null> {
  const db = sql(); if (!db) return null;
  const r = (await db`UPDATE link_prospects SET status = ${status}, contacted_at = CASE WHEN ${status}::text = 'sent' THEN now() WHEN ${status}::text = 'new' THEN NULL ELSE contacted_at END WHERE id = ${id} RETURNING url, title`) as { url: string; title: string | null }[];
  return r[0] || null;
}
export async function setProspectNote(id: number, note: string) {
  const db = sql(); if (!db) return;
  await db`UPDATE link_prospects SET note = ${note.slice(0, 500) || null} WHERE id = ${id}`;
}

export async function listWatch(): Promise<WatchRow[]> {
  if (FIXTURE_ON) {
    const t = new Date().toISOString();
    return [
      { url: "https://www.crunchbase.com/organization/pneu-pro-meu-carro", prospect_id: null, label: "Crunchbase", added_at: t, last_checked: t, live: true, rel: "nofollow", anchor: "pneupromeucarro.com.br", http: 200, fails: 0, last_live_at: t, lost_at: null },
      { url: "https://revista.test/onde-comprar-pneu-online", prospect_id: 1, label: "Revista", added_at: t, last_checked: t, live: false, rel: null, anchor: null, http: 200, fails: 2, last_live_at: t, lost_at: t },
      { url: "https://blog-exemplo.test/novo", prospect_id: null, label: null, added_at: t, last_checked: null, live: null, rel: null, anchor: null, http: null, fails: 0, last_live_at: null, lost_at: null },
    ];
  }
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT * FROM backlink_watch ORDER BY (lost_at IS NOT NULL) DESC, added_at DESC`) as WatchRow[];
}
export async function addWatch(url: string, label?: string | null, prospectId?: number | null) {
  const db = sql(); if (!db) return;
  await ensureSchema();
  await db`INSERT INTO backlink_watch (url, label, prospect_id) VALUES (${url}, ${label || null}, ${prospectId ?? null}) ON CONFLICT (url) DO NOTHING`;
}
export async function removeWatch(url: string) {
  const db = sql(); if (!db) return;
  await db`DELETE FROM backlink_watch WHERE url = ${url}`;
}
export async function watchDue(limit: number): Promise<{ url: string; live: boolean | null; fails: number; lost_at: string | null; last_live_at: string | null }[]> {
  const db = sql(); if (!db) return [];
  await ensureSchema();
  return (await db`SELECT url, live, fails, lost_at, last_live_at FROM backlink_watch ORDER BY last_checked NULLS FIRST LIMIT ${limit}`) as { url: string; live: boolean | null; fails: number; lost_at: string | null; last_live_at: string | null }[];
}
/** Uma checagem só não derruba o link (timeout, 5xx, bloqueio): "perdido" exige 2 falhas seguidas. */
export async function saveWatchCheck(url: string, c: { http: number | null; live: boolean; rel: string | null; anchor: string | null; reachable: boolean }) {
  const db = sql(); if (!db) return;
  if (c.live) {
    await db`UPDATE backlink_watch SET last_checked = now(), live = true, rel = ${c.rel}, anchor = ${c.anchor}, http = ${c.http}, fails = 0, last_live_at = now(), lost_at = NULL WHERE url = ${url}`;
  } else if (!c.reachable) {
    // Página não respondeu: não sabemos se o link caiu. Só registra a tentativa e o código.
    await db`UPDATE backlink_watch SET last_checked = now(), http = ${c.http}, fails = fails + 1, lost_at = CASE WHEN fails + 1 >= 2 AND last_live_at IS NOT NULL AND lost_at IS NULL THEN now() ELSE lost_at END WHERE url = ${url}`;
  } else {
    await db`UPDATE backlink_watch SET last_checked = now(), live = false, rel = NULL, anchor = NULL, http = ${c.http}, fails = fails + 1, lost_at = CASE WHEN fails + 1 >= 2 AND last_live_at IS NOT NULL AND lost_at IS NULL THEN now() ELSE lost_at END WHERE url = ${url}`;
  }
}

// ---- Uso do banco e limpeza ----
/** Retenção que faltava: price_history nunca era podado (anúncio sai de ml_items em 4–7 dias, o histórico ficava para sempre) e login_attempts só crescia.
 *  Todas as leituras de histórico fazem JOIN com ml_items, então linha de anúncio que não existe mais não é lida por ninguém. Roda a cada crawl. */
export async function purgeHistory(): Promise<{ history: number; logins: number }> {
  const db = sql(); if (!db) return { history: 0, logins: 0 };
  await ensureSchema();
  const h = (await db`DELETE FROM price_history h WHERE (h.day < CURRENT_DATE - 14 AND NOT EXISTS (SELECT 1 FROM ml_items m WHERE m.item_id = h.item_id)) OR h.day < CURRENT_DATE - 400 RETURNING 1`) as unknown[];
  const l = (await db`DELETE FROM login_attempts WHERE at < now() - interval '2 days' RETURNING 1`) as unknown[];
  return { history: h.length, logins: l.length };
}

const mb = (b: number | string) => Math.round((Number(b) / 1048576) * 10) / 10;
/** Tamanho do banco por tabela (inclui índices), linhas mortas e o que é lixo comprovado. Só leitura. */
export async function dbUsage() {
  const db = sql(); if (!db) return null;
  await ensureSchema();
  const [size] = (await db`SELECT pg_database_size(current_database())::float8 AS b`) as { b: number }[];
  const tables = (await db`SELECT relname AS name, pg_total_relation_size(relid)::float8 AS total, pg_relation_size(relid)::float8 AS heap, n_live_tup::float8 AS live, n_dead_tup::float8 AS dead FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC`) as { name: string; total: number; heap: number; live: number; dead: number }[];
  const [ph] = (await db`SELECT count(*)::float8 AS rows, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM ml_items m WHERE m.item_id = h.item_id))::float8 AS orphans, min(day)::text AS oldest, count(DISTINCT item_id)::float8 AS items FROM price_history h`) as { rows: number; orphans: number; oldest: string | null; items: number }[];
  const [al] = (await db`SELECT count(*)::float8 AS rows, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM ml_items m WHERE m.item_id = a.item_id))::float8 AS orphans FROM affiliate_links a`) as { rows: number; orphans: number }[];
  const [mi] = (await db`SELECT count(*)::float8 AS rows, count(*) FILTER (WHERE item_id ~ '^LS-')::float8 AS ls, count(*) FILTER (WHERE item_id ~ '^LM-')::float8 AS lm FROM ml_items`) as { rows: number; ls: number; lm: number }[];
  const [ck] = (await db`SELECT count(*)::float8 AS rows, min(created_at)::text AS oldest FROM offer_clicks`) as { rows: number; oldest: string | null }[];
  const [lg] = (await db`SELECT count(*)::float8 AS rows FROM login_attempts`) as { rows: number }[];
  return {
    database_mb: mb(size.b),
    tables: tables.slice(0, 15).map((t) => ({ table: t.name, total_mb: mb(t.total), heap_mb: mb(t.heap), index_mb: mb(t.total - t.heap), live_rows: t.live, dead_rows: t.dead, dead_pct: t.live + t.dead ? Math.round((t.dead / (t.live + t.dead)) * 100) : 0 })),
    garbage: {
      price_history: { rows: ph.rows, distinct_items: ph.items, orphan_rows_no_item_in_ml_items: ph.orphans, oldest_day: ph.oldest },
      affiliate_links: { rows: al.rows, orphans_not_deleted_on_purpose: al.orphans },
      ml_items: { rows: mi.rows, lojas_LS: mi.ls, lomadee_LM: mi.lm },
      offer_clicks: { rows: ck.rows, oldest: ck.oldest },
      login_attempts: { rows: lg.rows },
    },
  };
}
/** VACUUM FULL reescreve a tabela e devolve o espaço ao disco (DELETE sozinho só libera para reuso interno; o tamanho cobrado não cai). Trava a tabela por alguns segundos. */
export async function vacuumFull(table: string): Promise<string> {
  const db = sql(); if (!db) return "sem banco";
  if (!["price_history", "ml_items", "login_attempts", "offer_clicks"].includes(table)) return "tabela não permitida";
  try { await db.query(`VACUUM FULL ${table}`); return "ok"; } catch (e) { return `falhou: ${(e as Error).message}`; }
}
