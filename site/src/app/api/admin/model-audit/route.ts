import { recentTitles } from "@/lib/db";
import { canonicalModel } from "@/lib/models";
export const dynamic = "force-dynamic";
/** GET → modelos não reconhecidos pelo dicionário, agrupados por marca+nome adivinhado, com contagem e títulos de exemplo.
 *  ?all=1 inclui também os reconhecidos (para conferir agrupamento). */
export async function GET(req: Request) {
  const all = new URL(req.url).searchParams.has("all");
  const rows = await recentTitles(30);
  const g = new Map<string, { brand: string; model: string; known: boolean; n: number; titles: string[] }>();
  for (const r of rows) {
    const m = canonicalModel(r.brand, r.title, r.size);
    if (m.known && !all) continue;
    const k = `${m.brand}|${m.model}`;
    const e = g.get(k) || { brand: m.brand, model: m.model, known: m.known, n: 0, titles: [] };
    e.n++; if (e.titles.length < 5 && !e.titles.includes(r.title)) e.titles.push(r.title);
    g.set(k, e);
  }
  const groups = [...g.values()].sort((a, b) => a.brand.localeCompare(b.brand) || b.n - a.n);
  return Response.json({ scanned: rows.length, unknown: groups.filter((x) => !x.known).reduce((a, x) => a + x.n, 0), groups });
}
