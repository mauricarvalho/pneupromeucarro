import { fetchLogoUrl } from "@/lib/logoFetch";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** GET ?u=<url> → repassa a imagem remota (só hosts conhecidos). A normalização é feita no navegador (canvas). */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const u = sp.get("u") || "";
  try {
    const f = await fetchLogoUrl(u, sp.get("direct") === "1");
    return new Response(new Uint8Array(f.buf), { headers: { "content-type": f.mime, "cache-control": "private, max-age=600" } });
  } catch (e) {
    return new Response(String((e as Error).message), { status: 422 });
  }
}
