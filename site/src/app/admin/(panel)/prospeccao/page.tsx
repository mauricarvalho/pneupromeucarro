import { listProspects, listWatch } from "@/lib/db";
import { draftOutreach, mailto } from "@/lib/prospects";
import Prospects, { type Card } from "./Prospects";
export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

/** Prospecção de links: páginas que falam de comparar/comprar pneu, com contato e e-mail pronto para você enviar; e o monitor dos links que já estão no ar. */
export default async function Prospeccao() {
  const [rows, watch] = await Promise.all([listProspects(300), listWatch()]);
  const hasSearch = !!(process.env.BRAVE_API_KEY || (process.env.GOOGLE_CSE_KEY && process.env.GOOGLE_CSE_CX));
  const cards: Card[] = rows.map((p) => {
    const days = p.contacted_at ? Math.floor((Date.now() - new Date(p.contacted_at).getTime()) / 86400000) : 0;
    const d = draftOutreach({ title: p.title || p.url, url: p.url, kind: p.kind, competitors: p.competitors ? p.competitors.split(",") : [], sentDays: p.status === "sent" ? days : 0 }, SITE);
    const email = p.emails?.split(",")[0] || "";
    return { id: p.id, url: p.url, domain: p.domain, title: p.title || p.url, score: p.score, kind: p.kind, status: p.status, emails: p.emails ? p.emails.split(",") : [], contactUrl: p.contact_url, competitors: p.competitors ? p.competitors.split(",") : [], fetchNote: p.fetch_note, enriched: !!p.enriched_at, domainContacted: p.domain_contacted, days, subject: d.subject, body: d.body, mailto: email ? mailto(email, d.subject, d.body) : "", note: p.note || "" };
  });
  return (
    <>
      <h1>Prospecção de links</h1>
      <p className="muted">Toda segunda às 07:30 o site procura páginas sobre comparar e comprar pneu, abre cada uma, tira o e-mail de contato e prepara uma mensagem individual. <b>Nada é enviado sozinho:</b> você revisa, envia do seu e-mail e marca aqui. Quando o link entrar no ar, marque &quot;Link no ar&quot; e a página passa a ser conferida toda semana.</p>
      {!hasSearch ? (
        <div className="adm-note" role="note">
          <b>Busca automática desligada.</b> Falta uma chave de busca nas variáveis de ambiente da Vercel: <code>BRAVE_API_KEY</code> (Brave Search API) ou <code>GOOGLE_CSE_KEY</code> + <code>GOOGLE_CSE_CX</code> (Google Programmable Search). Enquanto isso, cole URLs abaixo: o resto (contato, e-mail pronto, monitor) funciona igual.
        </div>
      ) : null}
      <Prospects cards={cards} watch={watch} hasSearch={hasSearch} />
    </>
  );
}
