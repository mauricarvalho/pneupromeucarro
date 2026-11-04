import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Rodízio, alinhamento e balanceamento: quando fazer, como fazer e quanto custa",
  description: "Intervalos de rodízio por tipo de tração, esquema de troca (cruzado ou em linha), sinais de desalinhamento e desbalanceamento, e o que cobrar na oficina.",
  alternates: { canonical: "./" },
};

export default function Rodizio() {
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "De quanto em quanto tempo fazer rodízio dos pneus?", acceptedAnswer: { "@type": "Answer", text: "A cada 10.000 km, ou a cada troca de óleo. Carros de tração dianteira gastam os da frente muito mais rápido; o rodízio iguala e pode render 20% a mais de vida ao jogo." } },
      { "@type": "Question", name: "Qual a diferença entre alinhamento e balanceamento?", acceptedAnswer: { "@type": "Answer", text: "Alinhamento ajusta os ângulos das rodas (convergência, câmber, cáster) para o carro andar reto e o pneu gastar por igual. Balanceamento distribui o peso da roda com contrapesos para não vibrar. Um não substitui o outro." } },
      { "@type": "Question", name: "Precisa alinhar ao trocar pneu?", acceptedAnswer: { "@type": "Answer", text: "Balancear sempre (a roda foi desmontada). Alinhar é recomendado ao trocar o jogo, se o antigo gastou irregular, após bater em buraco forte ou mexer na suspensão." } },
    ] },
    { "@context": "https://schema.org", "@type": "HowTo", name: "Como fazer o rodízio dos pneus", step: [
      { "@type": "HowToStep", name: "Confira o tipo de pneu", text: "Pneus direcionais (seta no flanco) só trocam de eixo no mesmo lado. Assimétricos podem cruzar." },
      { "@type": "HowToStep", name: "Tração dianteira", text: "Dianteiros vão para trás em linha reta; traseiros vêm para a frente cruzados." },
      { "@type": "HowToStep", name: "Tração traseira ou 4x4", text: "Traseiros vão para a frente em linha reta; dianteiros vão para trás cruzados." },
      { "@type": "HowToStep", name: "Balanceie e calibre", text: "Após o rodízio, balanceamento das quatro rodas e pressão da etiqueta, pneu frio." },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Ferramentas", item: "/ferramentas" }, { "@type": "ListItem", position: 3, name: "Rodízio, alinhamento e balanceamento", item: "/rodizio-alinhamento-balanceamento" }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Rodízio, alinhamento e balanceamento</p>
        <h1>Rodízio, alinhamento e balanceamento</h1>
        <p className="lead">Três serviços baratos que decidem se o jogo dura 40 ou 60 mil km. Quando fazer cada um, como é feito e o que é golpe de oficina.</p>
      </div></section>
      <main><div className="inner">
        <section className="two">
          <div>
            <h2>Rodízio: a cada 10.000 km</h2>
            <ul className="plain">
              <li><b>Tração dianteira</b> (quase todos os carros no Brasil): dianteiros vão para trás no mesmo lado; traseiros vêm para a frente <b>cruzados</b>.</li>
              <li><b>Tração traseira e 4x4</b>: traseiros vão para a frente no mesmo lado; dianteiros vão para trás cruzados.</li>
              <li><b>Pneu direcional</b> (seta no flanco): nunca cruza; troca só frente ↔ trás no mesmo lado.</li>
              <li><b>Estepe igual aos outros</b>: pode entrar no rodízio de 5, se as medidas forem iguais.</li>
            </ul>
            <p className="muted">Sem rodízio, num carro de tração dianteira os pneus da frente gastam até 2× mais rápido: você troca 2 e depois mais 2, sempre com um par velho. Com rodízio, troca os 4 juntos e mais tarde.</p>
          </div>
          <div className="how">
            <h2>Alinhamento × balanceamento</h2>
            <dl>
              <dt>Alinhamento</dt><dd>Ajusta os ângulos das rodas. Sinais: carro puxa para um lado, volante torto, desgaste só na borda interna ou externa. Fazer ao trocar o jogo, após buraco forte, a cada 10–20 mil km.</dd>
              <dt>Balanceamento</dt><dd>Contrapesos na roda. Sinal: vibração no volante entre 80 e 120 km/h. Fazer sempre que o pneu sai da roda (troca, conserto de furo).</dd>
              <dt>Cambagem</dt><dd>Parte do alinhamento; em muitos carros não é ajustável de fábrica. Se a oficina "cobra cambagem" sem o carro ter regulagem, pergunte o que foi feito.</dd>
            </dl>
          </div>
        </section>
        <details className="fold">
          <summary>Preço de referência e o que pedir</summary>
          <p>Alinhamento + balanceamento das 4 rodas fica tipicamente entre R$ 120 e R$ 250 em 2026, dependendo da cidade e do aro. Peça o <b>relatório impresso do alinhamento</b> (valores antes/depois); é padrão nas máquinas modernas e evita cobrança sem serviço. Rodízio costuma ser gratuito ou simbólico quando feito junto.</p>
          <p className="muted">Muitas lojas incluem montagem, balanceamento e alinhamento ao comprar o jogo; compare o preço final, não só o do pneu. Nosso comparador mostra o preço por pneu entregue; o serviço de instalação é à parte.</p>
        </details>
        <p className="trust">Pneu gastou irregular e já está no TWI? <Link href="/pneu">Compare o menor preço por pneu</Link> na sua medida.</p>
      </div></main>
    </>
  );
}
