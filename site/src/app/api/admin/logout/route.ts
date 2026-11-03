import { COOKIE } from "@/lib/adminAuth";
export async function POST() {
  return new Response(null, { status: 302, headers: { location: "/admin/login", "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` } });
}
