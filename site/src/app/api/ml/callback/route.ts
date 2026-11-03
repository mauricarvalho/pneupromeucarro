import { exchangeCode } from "@/lib/mlAuth";

export const dynamic = "force-dynamic";

/** Redirect URI cadastrada na aplicação do ML. Recebe ?code=... e guarda os tokens. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");
  if (error) return new Response(`Autorização negada: ${error}`, { status: 400 });
  if (!code) return new Response("Faltou o parâmetro code", { status: 400 });
  const redirectUri = `${url.origin}${url.pathname}`;
  try {
    const userId = await exchangeCode(code, redirectUri);
    return new Response(`Mercado Livre autorizado (usuário ${userId ?? "?"}). Pode fechar esta aba e voltar ao /admin.`, { headers: { "content-type": "text/plain; charset=utf-8" } });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
}
