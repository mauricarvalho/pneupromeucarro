import { listCommunity, communityCounts, getSettings } from "@/lib/db";
import { suggestReply, DEFAULT_SOURCES, DEFAULT_KEYWORDS } from "@/lib/community";
import SettingsForm from "../SettingsForm";
import Posts from "./Posts";
export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

/** Tópicos sobre pneu em Reddit e fóruns brasileiros, com resposta sugerida. Responder é manual, de propósito. */
export default async function Comunidade() {
  const [posts, counts, s] = await Promise.all([listCommunity(200), communityCounts(), getSettings(["community_sources", "community_keywords", "community_email", "community_last"])]);
  const withReply = await Promise.all(posts.map(async (p) => ({ id: p.id, url: p.url, source: p.source, title: p.title, size: p.size, posted_at: p.posted_at, found_at: p.found_at, status: p.status, reply: await suggestReply(p, SITE) })));
  const last = s.community_last ? (JSON.parse(s.community_last) as { at: string; added: number; sources: { name: string; found: number; added: number; error?: string }[] }) : null;
  return (
    <>
      <h1>Comunidades</h1>
      <p className="muted">Todo dia às 08:00 o monitor lê r/carros, r/brasil e fóruns de modelos atrás de tópicos novos que falam de pneu, e manda um resumo por e-mail com resposta sugerida. <b>Nada é postado automaticamente</b>: você copia, ajusta e responde na sua conta. Regra de ouro: responda à pergunta primeiro; link só quando ajuda, e no máximo em 1 de cada 4 respostas — mais que isso o Reddit remove o domínio inteiro.</p>
      <div className="adm-cards">
        <div><b>{counts.new}</b><span>para responder</span></div>
        <div><b>{counts.replied}</b><span>respondidos</span></div>
        <div><b>{counts.total}</b><span>encontrados no total</span></div>
      </div>
      <section className="adm-sec">
        <h2>Última varredura {last ? <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>{new Date(last.at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span> : null}</h2>
        {last ? <ul className="adm-list">{last.sources.map((x) => <li key={x.name}><span>{x.name}</span><b>{x.error ? <span className="pill no">erro: {x.error}</span> : `${x.found} candidatos, ${x.added} novos`}</b></li>)}</ul> : <p className="muted">Ainda não rodou. Use "Varrer agora".</p>}
      </section>
      <section className="adm-sec">
        <h2>Tópicos</h2>
        <Posts posts={withReply} />
      </section>
      <section className="adm-sec">
        <SettingsForm title="Fontes e palavras-chave" values={s} fields={[
          { key: "community_sources", label: "Fontes (uma por linha: tipo|nome|url; tipo = reddit, rss ou html)", type: "textarea", placeholder: DEFAULT_SOURCES, hint: "reddit: URL do sub. rss: feed do fórum. html: qualquer página de listagem de tópicos (phpBB, IPS, vBulletin, Pelando) — pega os links cujo título bate com as palavras-chave. Vazio = padrão acima." },
          { key: "community_keywords", label: "Palavras-chave (separadas por vírgula)", placeholder: DEFAULT_KEYWORDS, hint: "Medidas como 185/65 R15 casam sempre, mesmo sem palavra-chave." },
          { key: "community_email", label: "E-mail do resumo diário", placeholder: "contato@pneupromeucarro.com.br" },
        ]} />
      </section>
    </>
  );
}
