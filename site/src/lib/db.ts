import { neon } from "@neondatabase/serverless";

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
      await db`CREATE TABLE IF NOT EXISTS affiliate_rejected (store TEXT NOT NULL, item_id TEXT NOT NULL, reason TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (store, item_id))`;
      await db`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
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

export type MlItemRow = { item_id: string; size: string; title: string; brand: string | null; price: string | null; quantity: number; free_shipping: boolean; permalink: string; thumbnail: string | null; seller: string | null; sold: number | null };

export async function upsertMlItems(items: Omit<MlItemRow, "seen_at">[]) {
  const db = sql();
  if (!db || !items.length) return;
  await ensureSchema();
  for (const i of items) {
    await db`INSERT INTO ml_items (item_id, size, title, brand, price, quantity, free_shipping, permalink, thumbnail, seller, sold, seen_at)
             VALUES (${i.item_id}, ${i.size}, ${i.title}, ${i.brand}, ${i.price}, ${i.quantity}, ${i.free_shipping}, ${i.permalink}, ${i.thumbnail}, ${i.seller}, ${i.sold}, now())
             ON CONFLICT (item_id) DO UPDATE SET price = EXCLUDED.price, quantity = EXCLUDED.quantity, free_shipping = EXCLUDED.free_shipping, thumbnail = EXCLUDED.thumbnail, sold = EXCLUDED.sold, seen_at = now()`;
  }
}

// Medidas mais buscadas primeiro: os primeiros lotes já cobrem as páginas de maior tráfego.
const POPULAR = ["185/65 R15","175/70 R14","205/55 R16","175/65 R14","185/60 R15","195/55 R16","205/60 R16","215/60 R17","165/70 R14","195/65 R15","185/70 R14","215/55 R17","205/65 R16","175/70 R13","225/55 R18","265/65 R17","215/65 R16","195/60 R16","205/50 R17","225/45 R17"];

export async function pendingMlItems(limit = 600): Promise<MlItemRow[]> {
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.* FROM ml_items m
                   LEFT JOIN affiliate_links a ON a.store = 'mercadolivre' AND a.item_id = m.item_id
                   LEFT JOIN affiliate_rejected r ON r.store = 'mercadolivre' AND r.item_id = m.item_id
                   WHERE a.item_id IS NULL AND r.item_id IS NULL AND m.seen_at > now() - interval '14 days'
                   ORDER BY array_position(${POPULAR}::text[], m.size) NULLS LAST, m.size, m.price ASC NULLS LAST LIMIT ${limit}`) as MlItemRow[];
}

/** Anúncios da medida vistos nos últimos 14 dias. `url` é o link de afiliado quando já foi gerado; senão null (a página usa o permalink). */
export async function mlItemsBySize(size: string): Promise<(MlItemRow & { url: string | null })[]> {
  const db = sql();
  if (!db) return [];
  await ensureSchema();
  return (await db`SELECT m.*, a.url FROM ml_items m LEFT JOIN affiliate_links a ON a.store = 'mercadolivre' AND a.item_id = m.item_id
                   WHERE m.size = ${size} AND m.seen_at > now() - interval '14 days'
                     AND m.item_id NOT IN (SELECT item_id FROM affiliate_rejected WHERE store = 'mercadolivre')
                   ORDER BY (m.price IS NULL OR m.price = 0), (m.price / NULLIF(m.quantity,0)) ASC NULLS LAST`) as (MlItemRow & { url: string | null })[];
}

/** Menor preço por pneu de cada medida (para a home e os chips). */
export async function minPriceBySize(): Promise<Record<string, { price: number; n: number }>> {
  const db = sql();
  if (!db) return {};
  await ensureSchema();
  const rows = (await db`SELECT size, MIN(price / NULLIF(quantity,0))::float AS price, COUNT(*)::int AS n FROM ml_items
                         WHERE price > 0 AND seen_at > now() - interval '14 days' GROUP BY size`) as { size: string; price: number; n: number }[];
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

export async function rejectItems(store: string, itemIds: string[], reason = "fora do programa") {
  const db = sql();
  if (!db || !itemIds.length) return 0;
  await ensureSchema();
  for (const id of itemIds) await db`INSERT INTO affiliate_rejected (store, item_id, reason) VALUES (${store}, ${id}, ${reason}) ON CONFLICT DO NOTHING`;
  return itemIds.length;
}
