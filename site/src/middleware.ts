import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/adminAuth";

/** Protege /admin e /api/admin. Aceita: cookie de sessão; Bearer ADMIN_TOKEN (cron, bookmarklet);
 *  ou ?token= (link antigo): nesse caso cria o cookie e redireciona sem o token na URL. */
export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const secret = process.env.ADMIN_TOKEN;

  // Redirect do domínio da Vercel para o domínio próprio (SEO), quando ligado.
  if (process.env.REDIRECT_TO_SITE_URL === "1" && process.env.SITE_URL && req.nextUrl.hostname.endsWith(".vercel.app")) {
    const url = new URL(req.nextUrl.pathname + req.nextUrl.search, process.env.SITE_URL);
    return NextResponse.redirect(url, 308);
  }

  // www → sem www, só quando ligado por env (se a Vercel já redireciona apex → www, isto viraria um loop).
  if (process.env.REDIRECT_WWW_TO_APEX === "1" && req.nextUrl.hostname.startsWith("www.")) {
    const url = req.nextUrl.clone(); url.hostname = req.nextUrl.hostname.slice(4);
    return NextResponse.redirect(url, 308);
  }

  const isAdminPath = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!isAdminPath) return NextResponse.next();
  if (req.method === "OPTIONS") return NextResponse.next(); // preflight CORS (extensão/bookmarklet): a rota responde os headers
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();
  if (!secret) return new NextResponse("ADMIN_TOKEN não configurado", { status: 503 });

  const auth = req.headers.get("authorization") || "";
  if (auth === `Bearer ${secret}`) return NextResponse.next();
  if (await verifySession(secret, req.cookies.get(COOKIE)?.value)) return NextResponse.next();

  const legacy = searchParams.get("token");
  if (legacy && legacy === secret) {
    const url = req.nextUrl.clone();
    url.searchParams.delete("token");
    const res = NextResponse.redirect(url);
    const { value, expires } = await (await import("@/lib/adminAuth")).signSession(secret);
    res.cookies.set(COOKIE, value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires });
    return res;
  }

  if (pathname.startsWith("/api/")) return new NextResponse("Unauthorized", { status: 401 });
  const login = req.nextUrl.clone();
  login.pathname = "/admin/login";
  login.search = `?next=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/((?!_next/|favicon|icon|og.png|brand/).*)"] };
