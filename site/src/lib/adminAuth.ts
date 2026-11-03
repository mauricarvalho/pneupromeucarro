// Sessão do admin: cookie assinado (HMAC-SHA256 via Web Crypto, roda no edge e no node). Segredo = ADMIN_TOKEN.
// Formato: base64url(exp) + "." + base64url(hmac(exp)). Sem estado no servidor; expira em 30 dias.
export const COOKIE = "pmc_admin";
const DAYS = 30;

const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}

export async function signSession(secret: string): Promise<{ value: string; expires: Date }> {
  const exp = Date.now() + DAYS * 864e5;
  const payload = String(exp);
  return { value: `${payload}.${await hmac(secret, payload)}`, expires: new Date(exp) };
}

export async function verifySession(secret: string | undefined, cookie: string | undefined): Promise<boolean> {
  if (!secret || !cookie) return false;
  const [payload, sig] = cookie.split(".");
  if (!payload || !sig) return false;
  if (Number(payload) < Date.now()) return false;
  const expect = await hmac(secret, payload);
  if (expect.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expect.length; i++) diff |= expect.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
