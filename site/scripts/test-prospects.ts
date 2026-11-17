// Prospecção de backlinks: filtro de URLs (SSRF), extração de contato, detecção de link e texto do e-mail. `npm test`.
import { blockedDomain, checkLinkInHtml, draftOutreach, extractPage, isPublicUrl, kindOf, mailto, scoreResult } from "../src/lib/prospects";
let fail = 0;
const bad = (m: string) => { fail++; console.log("PROSPECTS", m); };
const SITE = "https://pneupromeucarro.com.br", SH = "pneupromeucarro.com.br";

for (const u of ["http://localhost/x", "http://127.0.0.1/", "http://10.0.0.5/", "http://192.168.1.1/", "http://172.20.1.1/", "http://169.254.169.254/latest", "http://[::1]/", "file:///etc/passwd", "ftp://a.com/", "http://intranet/", "http://svc.internal/", "javascript:alert(1)", "http://2130706433/"])
  if (isPublicUrl(u)) bad(`deveria recusar ${u}`);
for (const u of ["https://blog.com.br/a", "http://8.8.8.8/", "https://www.motorshow.com.br/tag/x"]) if (!isPublicUrl(u)) bad(`deveria aceitar ${u}`);

for (const h of ["mercadolivre.com.br", "lista.mercadolivre.com.br", "www.buscape.com.br", "pneus.org", "pneupromeucarro.com.br", "blog.pneupromeucarro.com.br", "instagram.com"]) if (!blockedDomain(h.replace(/^www\./, ""), SH)) bad(`deveria bloquear ${h}`);
if (blockedDomain("motorshow.com.br", SH) || blockedDomain("notmercadolivre.com.br", SH)) bad("bloqueou domínio que não devia (sufixo precisa respeitar o ponto)");

const good = scoreResult({ url: "https://blog.com/sites-para-comparar-preco-de-pneu", title: "Sites para comparar preço de pneu: os melhores", snippet: "comparador de pneus" });
const shop = scoreResult({ url: "https://loja.com/produto/pneu-185", title: "Pneu 185/65 R15 por R$ 289", snippet: "" });
if (good < 3 || shop >= 3) bad(`score: bom=${good} loja=${shop}`);
if (kindOf("Os melhores sites para comprar pneu") !== "lista" || kindOf("Como ler a medida do pneu") !== "guia") bad("kindOf");

const html = `<html><head><title> Sites para comparar pneu &amp; preço </title></head><body>
<a href="https://www.buscape.com.br/pneus">Buscapé</a> <a href="https://pneus.org/x" rel="nofollow">Pneus.org</a>
<a href="/contato">Contato</a> <a href="mailto:Redacao@blog.com.br?subject=oi">e-mail</a> <img src="logo@2x.png"> <p>fale: contato@outro.com e foto@x.png</p>
<a href="https://pneupromeucarro.com.br/calculadora" rel="nofollow ugc">calculadora</a> <a href="https://pneupromeucarro.com.br/dados">dados</a></body></html>`;
const ex = extractPage(html, SH, "https://blog.com.br/post");
if (ex.title !== "Sites para comparar pneu & preço") bad(`título: ${ex.title}`);
if (!ex.hasUs) bad("hasUs");
if (ex.competitors.join() !== "buscape.com.br,pneus.org") bad(`concorrentes: ${ex.competitors}`);
if (ex.emails[0] !== "redacao@blog.com.br" || ex.emails.some((e) => /png|2x/.test(e))) bad(`emails: ${ex.emails}`);
if (ex.contactUrl !== "https://blog.com.br/contato") bad(`contato: ${ex.contactUrl}`);
if (extractPage("<a href='https://x.com/a'>a</a>", SH, "https://b.com/").hasUs) bad("hasUs falso");

const lk = checkLinkInHtml(html, SH, "https://blog.com.br/post");
if (!lk.live || lk.rel !== "dofollow" || lk.anchor !== "dados") bad(`prefere o link sem nofollow: ${JSON.stringify(lk)}`);
const onlyNf = checkLinkInHtml(`<a href="https://pneupromeucarro.com.br" rel="nofollow">site</a>`, SH, "https://a.com/");
if (!onlyNf.live || onlyNf.rel !== "nofollow") bad(`nofollow: ${JSON.stringify(onlyNf)}`);
if (checkLinkInHtml(`<a href="https://notpneupromeucarro.com.br">x</a><a href="https://a.com/?u=pneupromeucarro.com.br">y</a>`, SH, "https://a.com/").live) bad("falso positivo de link (domínio parecido / domínio na query)");
if (!checkLinkInHtml(`<a href="/ir">x</a>`, SH, "https://pneupromeucarro.com.br/").live) bad("link relativo na própria página deveria contar? (self)"); // aceitável: só nunca se aplica a páginas de terceiros

for (const kind of ["lista", "guia"]) {
  const d = draftOutreach({ title: "Sites para comparar preço de pneu | Blog X", url: "https://blog.com.br/post", kind, competitors: ["buscape.com.br", "pneus.org"] }, SITE);
  const all = d.subject + d.body;
  if (/[{}]|undefined|null/.test(all)) bad(`${kind}: placeholder ou undefined no texto`);
  if (/mauri|carvalho|cruzeiro/i.test(all)) bad(`${kind}: nome pessoal no texto`);
  if (!d.body.includes(SITE) || !/ignorar/.test(d.body)) bad(`${kind}: falta link do site ou saída fácil`);
  if (kind === "lista" && !/cita o Buscapé e o pneus\.org\./.test(d.body)) bad(`menção aos concorrentes: ${d.body}`);
  if (mailto("a@b.com", d.subject, d.body).length > 1900) bad(`${kind}: mailto passa de 1900 caracteres`);
}
const fu = draftOutreach({ title: "X", url: "https://b.com/p", kind: "lista", competitors: [], sentDays: 8 }, SITE);
if (!/uma vez/.test(fu.body) || fu.body.length > 400) bad("lembrete deve ser curto e único");

if (fail) { console.log(`${fail} falha(s) em prospects`); process.exit(1); }
console.log("prospects ok");
