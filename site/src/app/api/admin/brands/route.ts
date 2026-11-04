import { brandSummaries } from "@/lib/brands";
import { logoSlugs } from "@/lib/db";
import { KNOWN } from "@/lib/brandTier";
export const dynamic = "force-dynamic";
/** GET → CSV das marcas (para pedir logos a outra ferramenta). ?format=txt devolve só os nomes. */
export async function GET(req: Request) {
  const fmt = new URL(req.url).searchParams.get("format") || "csv";
  const [brands, logos] = await Promise.all([brandSummaries({ includeHidden: true }), logoSlugs()]);
  if (fmt === "txt") return new Response(brands.map((b) => b.label).join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
  const rows = [["marca", "slug", "anuncios", "medidas", "tem_logo", "conhecida", "url_upload_admin"], ...brands.map((b) => [b.label, b.slug, b.items, b.sizes, logos.has(b.slug) ? "sim" : "nao", KNOWN.includes(b.brand) ? "sim" : "nao", `/admin/marcas`])];
  return new Response(rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=marcas.csv" } });
}
