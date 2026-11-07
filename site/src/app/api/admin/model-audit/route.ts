import { recentTitles } from "@/lib/db";
import { canonicalModel } from "@/lib/models";
import { isNotNewTire } from "@/lib/brandDict";
export const dynamic = "force-dynamic";
/** GET → modelos não reconhecidos pelo dicionário, agrupados por marca+nome adivinhado, com contagem e títulos de exemplo.
 *  ?all=1 inclui também os reconhecidos (para conferir agrupamento). */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams; const all = sp.has("all"); const after = (sp.get("after") || "").toUpperCase(); // paginação alfabética por marca: ?after=IRONHEAD
  const rows = (await recentTitles(30)).filter((r) => !isNotNewTire(r.title) && (!after || (r.brand || "").toUpperCase() > after));
  const g = new Map<string, { brand: string; model: string; known: boolean; n: number; titles: string[] }>();
  for (const r of rows) {
    const m = canonicalModel(r.brand, r.title, r.size);
    if (m.known && !all) continue;
    const k = `${m.brand}|${m.model}`;
    const e = g.get(k) || { brand: m.brand, model: m.model, known: m.known, n: 0, titles: [] };
    e.n++; if (e.titles.length < 2 && !e.titles.includes(r.title)) e.titles.push(r.title.slice(0, 80));
    g.set(k, e);
  }
  const groups = [...g.values()].sort((a, b) => a.brand.localeCompare(b.brand) || b.n - a.n);
  return new Response(JSON.stringify({ scanned: rows.length, unknown: groups.filter((x) => !x.known).reduce((a, x) => a + x.n, 0), groups: groups.map((g) => ({ b: g.brand, m: g.model, n: g.n, t: g.titles })) }), { headers: { "content-type": "application/json; charset=utf-8" } });
}
