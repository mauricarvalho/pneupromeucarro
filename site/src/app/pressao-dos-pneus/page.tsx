import type { Metadata } from "next";
import Link from "next/link";
import PressureTool from "@/components/PressureTool";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Pressão dos pneus: onde ver a calibragem certa, quanto colocar com carga e conversor psi/bar",
  description: "Como achar a pressão recomendada do seu carro (etiqueta da porta), quanto aumentar com carga ou viagem, por que o pneu quente marca mais, e conversor psi, bar e kPa.",
  alternates: { canonical: "./" },
};

export default function Pressao() {
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "Onde fica a pressão recomendada do pneu?", acceptedAnswer: { "@type": "Answer", text: "Na etiqueta da coluna da porta do motorista (às vezes na tampa do tanque ou no porta-luvas) e no manual. Ela traz a pressão para uso normal e para carga máxima, por eixo. O número gravado no pneu é a pressão máxima do pneu, não a do carro." } },
      { "@type": "Question", name: "Quanto calibrar com o carro cheio ou em viagem?", acceptedAnswer: { "@type": "Answer", text: "Use a coluna de carga máxima da etiqueta; se não houver, acrescente 2 a 3 psi, principalmente nos pneus traseiros. Volte ao valor normal depois." } },
      { "@type": "Question", name: "Calibrar com o pneu quente ou frio?", acceptedAnswer: { "@type": "Answer", text: "Frio: parado há pelo menos 3 horas ou menos de 2 km rodados. Quente, a leitura sobe 3 a 5 psi; não esvazie para compensar." } },
      { "@type": "Question", name: "Com que frequência conferir a pressão?", acceptedAnswer: { "@type": "Answer", text: "A cada 15 dias e antes de viagem. Um pneu perde cerca de 1 psi por mês naturalmente e cerca de 1 psi a cada 6 °C de queda de temperatura." } },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Ferramentas", item: "/ferramentas" }, { "@type": "ListItem", position: 3, name: "Pressão dos pneus", item: "/pressao-dos-pneus" }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Pressão dos pneus</p>
        <h1>Pressão dos pneus</h1>
        <p className="lead">O valor certo está na etiqueta da porta do seu carro, não no pneu. Aqui: como ler, quanto ajustar com carga, quente × frio e conversão de unidades.</p>
      </div></section>
      <main><div className="inner">
        <PressureTool />
        <details className="fold" open>
          <summary>Como ler a etiqueta</summary>
          <p>Abra a porta do motorista e procure a etiqueta na coluna (ou na tampa do combustível). Ela mostra a medida original e a pressão em <b>psi</b> ou <b>bar</b> para dianteiros e traseiros, geralmente em duas colunas: uso normal e carga máxima. Se o seu pneu for de outra medida equivalente, a pressão da etiqueta continua valendo como ponto de partida.</p>
          <p className="muted">Faixas usuais, só para referência quando a etiqueta sumiu: hatch e sedã compacto 30–33 psi; SUV e sedã médio 33–36 psi; picape vazia 35–40 psi na frente, mais atrás com carga. Confirme no manual.</p>
        </details>
        <details className="fold">
          <summary>Pressão errada custa quanto</summary>
          <ul className="plain">
            <li><b>5 psi abaixo:</b> consumo ~2% maior, desgaste nos ombros, mais calor no flanco (principal causa de estouro em rodovia).</li>
            <li><b>5 psi acima:</b> desgaste no centro, menos aderência em piso molhado, mais trepidação.</li>
            <li><b>Estepe:</b> costuma pedir pressão maior (verifique: muitos usam 60 psi no temporário). Confira a cada 3 meses.</li>
          </ul>
        </details>
        <p className="trust">Pneu gasto no centro ou nos ombros? Pode ser hora de trocar: <Link href="/pneu">veja o menor preço na sua medida</Link>. Para saber a idade pelo DOT, <Link href="/idade-do-pneu">use o decodificador</Link>.</p>
      </div></main>
    </>
  );
}
