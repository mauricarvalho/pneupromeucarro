import { getLogo } from "@/lib/db";
export const dynamic = "force-dynamic";
/** O logo vem do banco (BYTEA). Antes saía com no-store: cada <img> de cada visita, de gente ou de robô, lia o arquivo inteiro no Neon, acordava o banco e contava como transferência.
 *  Toda URL do site leva ?v=<updated_at em epoch>, então o conteúdo daquela URL nunca muda: dá para cachear para sempre (CDN e navegador). Sem ?v (link antigo) cache curto. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const versioned = new URL(req.url).searchParams.has("v");
  const l = await getLogo(slug.replace(/\.(png|svg|webp|jpg)$/, ""));
  if (!l) return new Response("not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  const cc = versioned ? "public, max-age=31536000, s-maxage=31536000, immutable" : "public, max-age=3600, s-maxage=86400";
  return new Response(new Uint8Array(l.data), { headers: { "content-type": l.mime, "cache-control": cc } });
}
