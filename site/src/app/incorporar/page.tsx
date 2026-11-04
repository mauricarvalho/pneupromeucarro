import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";
import CopyBlock from "@/components/CopyBlock";
export const revalidate = 86400;
export const metadata: Metadata = { title: "Incorpore a calculadora de pneus no seu site", description: "Widgets gratuitos: calculadora de medidas, conversor de polegadas e gráficos de preço de pneu para blogs, fóruns e lojas. Copie o código e cole.", alternates: { canonical: "./" } };

/** O snippet ajusta a altura do iframe pela mensagem que o embed envia (EmbedResize); sem JS a altura inicial ainda serve. */
const RESIZE = `<script>addEventListener("message",function(e){if(e.data&&e.data.pmcEmbed){for(const f of document.querySelectorAll("iframe[data-pmc]"))if(f.contentWindow===e.source)f.style.height=e.data.height+"px"}})</script>`;

export default async function Incorporar() {
  const site = await getSite();
  const code = (path: string, h: number, title: string, back: string) =>
    `<iframe data-pmc src="${site.url}/embed/${path}" width="100%" height="${h}" style="border:0;border-radius:12px" loading="lazy" title="${title}"></iframe>\n<p><a href="${site.url}/${back}">${title}</a> por Pneu pro Meu Carro</p>\n${RESIZE}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: RESIZE.slice(8, -9) }} />
      <section className="hero"><div className="inner"><p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Incorporar</p><h1>Incorpore no seu site</h1><p className="lead">Gratuito para blogs, fóruns, oficinas e lojas. Cole o código onde quiser; o widget se ajusta à largura e à altura sozinho. Pedimos só que o link de crédito fique visível.</p></div></section>
      <main><div className="inner embed-page">
        <section className="embed-demo">
          <div className="sec-head"><h2>Calculadora de medidas</h2><span className="muted">prévia real</span></div>
          <iframe data-pmc src="/embed/calculadora?a=185-65-r15" width="100%" height={560} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--panel)" }} title="Calculadora de pneus" />
          <CopyBlock code text={code("calculadora?a=185-65-r15", 560, "Calculadora de pneus", "calculadora")} label="Copiar código" />
        </section>
        <section className="embed-demo">
          <div className="sec-head"><h2>Conversor polegadas ↔ métrico</h2><span className="muted">prévia real</span></div>
          <iframe data-pmc src="/embed/conversor" width="100%" height={420} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--panel)" }} title="Conversor de medidas de pneu" />
          <CopyBlock code text={code("conversor", 420, "Conversor de medidas de pneu", "conversor-polegadas")} label="Copiar código" />
        </section>
        <section className="embed-demo">
          <div className="sec-head"><h2>Gráfico de preço por medida</h2><span className="muted">prévia real</span></div>
          <iframe data-pmc src="/embed/grafico/185-65-r15" width="100%" height={360} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--panel)" }} title="Histórico de preço do pneu 185/65 R15" />
          <CopyBlock code text={code("grafico/185-65-r15", 360, "Histórico de preço do pneu 185/65 R15", "precos?medida=185-65-r15")} label="Copiar código" />
          <p className="fine" style={{ margin: 0 }}>Troque <code>185-65-r15</code> pela medida que quiser (mesmo formato da URL em <Link href="/precos">/precos</Link>).</p>
        </section>
        <section className="embed-demo">
          <div className="sec-head"><h2>Ranking de marcas por preço</h2><span className="muted">prévia real</span></div>
          <iframe data-pmc src="/embed/marcas" width="100%" height={640} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--panel)" }} title="Índice de preço por marca de pneu" />
          <CopyBlock code text={code("marcas", 640, "Índice de preço por marca de pneu", "precos")} label="Copiar código" />
        </section>
        <section className="adm-sec" style={{ gap: 6 }}>
          <h2>Como colar</h2>
          <ol className="plain">
            <li><b>WordPress:</b> bloco "HTML personalizado" (editor de blocos) ou aba "Código" no editor clássico.</li>
            <li><b>Wix / Squarespace:</b> elemento "Embed / Code".</li>
            <li><b>Blogger:</b> no post, mude para "Visualização em HTML".</li>
            <li><b>Fórum (phpBB, XenForo):</b> peça ao moderador; em geral só admins inserem iframes.</li>
          </ol>
          <p className="trust" style={{ margin: 0 }}>Quer a tabela de preços por medida no seu site, atualizada todo dia? Veja <Link href="/dados">Dados</Link> (CSV aberto) ou fale com a gente em <Link href="/sobre">Sobre</Link>.</p>
        </section>
      </div></main>
    </>
  );
}
