import { listCommunity, communityCounts, getSettings } from "@/lib/db";
import { suggestReply, DEFAULT_SOURCES, DEFAULT_KEYWORDS } from "@/lib/community";
import SettingsForm from "../SettingsForm";
import Posts from "./Posts";
export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

/** Tópicos sobre pneu em Reddit e fóruns brasileiros, com resposta sugerida. Responder é manual, de propósito. */
export default async function Comunidade() {
  const [posts, counts, s] = await Promise.all([listCommunity(200), communityCounts(), getSettings(["community_sources", "community_keywords", "community_email", "community_last", "reddit_client_id", "reddit_secret"])]);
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
        <h2>Como ligar cada fonte</h2>
        <p className="muted">Fóruns, Pelando e Reddit bloqueiam o IP da Vercel (HTTP 403). Dois caminhos sem custo:</p>
        <ol style={{ fontSize: 14, lineHeight: 1.6, paddingLeft: 20 }}>
          <li><b>Reddit por OAuth.</b> Logado no Reddit, abra <a href="https://www.reddit.com/prefs/apps" target="_blank" rel="noopener noreferrer">reddit.com/prefs/apps</a> → &quot;create another app…&quot; → tipo <b>script</b>, nome <code>pneupromeucarro-monitor</code>, redirect uri <code>http://localhost</code> → Create. Copie o <b>client id</b> (texto curto embaixo do nome) e o <b>secret</b> nos campos abaixo. Não precisa de aprovação.</li>
          <li><b>Fóruns por Google Alerts.</b> Em <a href="https://www.google.com/alerts" target="_blank" rel="noopener noreferrer">google.com/alerts</a> crie um alerta por fórum, ex.: <code>pneu site:hb20clube.com.br</code>, <code>pneu site:clubedoonix.com.br</code>, <code>pneu site:4x4brasil.com.br</code>, <code>pneu site:pelando.com.br</code> (ou só <code>&quot;qual pneu&quot;</code> para o Brasil inteiro). Em &quot;Mostrar opções&quot; → Entregar para: <b>Feed RSS</b> → Criar alerta. Clique no ícone de RSS ao lado do alerta, copie a URL (<code>https://www.google.com/alerts/feeds/…</code>) e adicione uma linha <code>rss|HB20 Clube|URL</code> nas fontes.</li>
        </ol>
        <SettingsForm title="Reddit (OAuth)" values={s} fields={[
          { key: "reddit_client_id", label: "Client id", placeholder: "abc123XYZ" },
          { key: "reddit_secret", label: "Secret", type: "password" },
        ]} />
      </section>
      <section className="adm-sec">
        <SettingsForm title="Fontes e palavras-chave" values={s} fields={[
          { key: "community_sources", label: "Fontes (uma por linha: tipo|nome|url; tipo = reddit, rss ou html)", type: "textarea", placeholder: DEFAULT_SOURCES, hint: "reddit: URL do sub (precisa do OAuth acima). rss: feed do Google Alerts ou do próprio fórum. html: página de listagem de tópicos — só funciona em sites que não bloqueiam a Vercel. Vazio = padrão acima." },
          { key: "community_keywords", label: "Palavras-chave (separadas por vírgula)", placeholder: DEFAULT_KEYWORDS, hint: "Medidas como 185/65 R15 casam sempre, mesmo sem palavra-chave." },
          { key: "community_email", label: "E-mail do resumo diário", placeholder: "contato@pneupromeucarro.com.br" },
        ]} />
      </section>
    </>
  );
}
