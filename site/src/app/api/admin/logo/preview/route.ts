import { fetchLogoUrl } from "@/lib/logoFetch";
import { normalizeLogo } from "@/lib/logoNormalize";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** GET ?u=<url>[&raw=1] → prévia. Por padrão já mostra o resultado NORMALIZADO (o que vai para o site); raw=1 mostra o original. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const u = sp.get("u") || "";
  try {
    const f = await fetchLogoUrl(u);
    if (sp.get("raw") === "1") return new Response(new Uint8Array(f.buf), { headers: { "content-type": f.mime, "cache-control": "private, max-age=600" } });
    const n = await normalizeLogo(f.buf, f.mime);
    return new Response(new Uint8Array(n.buf), { headers: { "content-type": n.mime, "cache-control": "private, max-age=600", "x-logo-size": `${n.width}x${n.height}` } });
  } catch (e) {
    return new Response(String((e as Error).message), { status: 422 });
  }
}
