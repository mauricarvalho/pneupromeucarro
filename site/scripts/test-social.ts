// Garante que a biblioteca de dicas cabe no X (280) e na imagem, e que os textos de preço saem corretos. `npm test`.
import { TIPS, buildPost, pickNext } from "../src/lib/social";
let fail = 0;
const bad = (m: string) => { fail++; console.log("SOCIAL", m); };
const ids = new Set<number>();
for (const t of TIPS) {
  if (ids.has(t.id) || TIPS[t.id] !== t) bad(`dica ${t.id}: id duplicado ou fora de posição`);
  ids.add(t.id);
  if (t.x.length > 270) bad(`dica ${t.id}: X com ${t.x.length} caracteres`);
  if (t.pts.length < 2 || t.pts.length > 3) bad(`dica ${t.id}: ${t.pts.length} pontos`);
  if (t.pts.some((p) => p.length > 60)) bad(`dica ${t.id}: ponto longo demais para a imagem`);
  if (t.title.length > 40) bad(`dica ${t.id}: título longo`);
}
const prices = { "185/65 R15": { price: 289.9, n: 14 }, "175/70 R14": { price: 251, n: 9 }, "205/55 R16": { price: 330, n: 2 } };
const row = { id: 1, kind: "preco" as const, ref: "185/65 R15", status: "draft", created_at: new Date().toISOString() };
const b = buildPost(row, prices, "https://x.test");
if (!/R\$\s?290/.test(b.x) || !b.x.includes("14 ofertas")) bad(`texto de preço: ${b.x}`);
if (b.x.length > 280) bad("preço: X passa de 280");
if (b.x.includes("http") || !b.xWithLink.endsWith("https://x.test/pneu/185-65-r15")) bad(`links: ${b.x} | ${b.xWithLink}`);
if (!buildPost({ ...row, ref: "999/99 R99" }, prices, "").missing) bad("medida sem oferta deveria vir como missing");
// Alternância: depois de preço vem dica; depois de dica vem preço, sem repetir medida; medida com <3 ofertas nunca sai.
if (pickNext([{ kind: "preco", ref: "185/65 R15" }], prices).kind !== "dica") bad("depois de preço deve vir dica");
const n1 = pickNext([{ kind: "dica", ref: "0" }], prices); if (n1.kind !== "preco" || n1.ref !== "185/65 R15") bad(`primeiro preço: ${JSON.stringify(n1)}`);
const n2 = pickNext([{ kind: "dica", ref: "0" }, { kind: "preco", ref: "185/65 R15" }], prices); if (n2.ref !== "175/70 R14") bad(`não repete medida: ${JSON.stringify(n2)}`);
const n3 = pickNext([{ kind: "dica", ref: "0" }, { kind: "preco", ref: "185/65 R15" }, { kind: "preco", ref: "175/70 R14" }], prices); if (n3.kind !== "dica") bad(`sem medida elegível deve cair em dica: ${JSON.stringify(n3)}`);
const seq: string[] = []; const hist: { kind: string; ref: string }[] = [];
for (let i = 0; i < TIPS.length; i++) { const t = pickNext([{ kind: "preco", ref: "x" }, ...hist], {}); hist.unshift(t); seq.push(t.ref); }
if (new Set(seq).size !== TIPS.length) bad(`dicas devem rodar todas antes de repetir: ${seq.join(",")}`);
if (fail) { console.log(`FALHAS: ${fail}`); process.exit(1); }
console.log(`ok: ${TIPS.length} dicas cabem no X e na imagem, textos de preço, alternância`);
