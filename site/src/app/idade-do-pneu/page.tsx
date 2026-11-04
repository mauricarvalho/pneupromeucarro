import type { Metadata } from "next";
import Link from "next/link";
import DotDecoder from "@/components/DotDecoder";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Idade do pneu pelo DOT: descubra a semana e o ano de fabricação",
  description: "Digite os 4 últimos dígitos do código DOT e veja quando o pneu foi fabricado, quantos anos tem e se ainda é seguro usar. Regra dos 5, 8 e 10 anos explicada.",
  alternates: { canonical: "./" },
};

export default function IdadePneu() {
  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
      { "@type": "Question", name: "Onde fica a data de fabricação do pneu?", acceptedAnswer: { "@type": "Answer", text: "No flanco, depois das letras DOT, numa sequência de até 13 caracteres. Os 4 últimos dígitos são semana e ano: 2324 = 23ª semana de 2024. A sequência completa pode estar só de um lado do pneu." } },
      { "@type": "Question", name: "Pneu tem validade?", acceptedAnswer: { "@type": "Answer", text: "Não há prazo legal no Brasil, mas os fabricantes recomendam inspeção anual a partir de 5 anos e substituição aos 10, mesmo com sulco. Para pneu novo, prefira fabricação de até 2–3 anos." } },
      { "@type": "Question", name: "Pneu novo com 3 anos de fabricação é problema?", acceptedAnswer: { "@type": "Answer", text: "Armazenado corretamente, um pneu de até 3 anos é considerado novo pela indústria. Acima de 5 anos de estoque, negocie ou recuse." } },
    ] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: "/" }, { "@type": "ListItem", position: 2, name: "Ferramentas", item: "/ferramentas" }, { "@type": "ListItem", position: 3, name: "Idade do pneu (DOT)", item: "/idade-do-pneu" }] },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(o) }} />)}
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › <Link href="/ferramentas">Ferramentas</Link> › Idade do pneu</p>
        <h1>Idade do pneu pelo código DOT</h1>
        <p className="lead">Os 4 últimos dígitos do DOT dizem a semana e o ano de fabricação. Digite e veja a idade e o que fazer.</p>
      </div></section>
      <main><div className="inner">
        <DotDecoder />
        <details className="fold" open>
          <summary>Como ler o DOT no flanco</summary>
          <p>Procure <b>DOT</b> seguido de letras e números, por exemplo <code>DOT XY7A 1B2C 2324</code>. Os dois primeiros caracteres identificam a fábrica; o bloco final de 4 dígitos é a data: <b>23</b> = semana 23, <b>24</b> = 2024. Em muitos pneus a data só aparece de um lado — se não achar, olhe o outro flanco.</p>
          <p className="muted">Antes de 2000 a data tinha 3 dígitos (ex.: 239 = semana 23 de 1999). Qualquer pneu assim já passou da idade de uso.</p>
        </details>
        <details className="fold">
          <summary>Regras práticas de idade</summary>
          <ul className="plain">
            <li><b>Até 5 anos:</b> decida pelo desgaste (TWI a 1,6 mm) e por trincas no flanco.</li>
            <li><b>5 a 8 anos:</b> inspeção anual; evite longas viagens com pneus assim sem checar.</li>
            <li><b>8 a 10 anos:</b> substituição recomendada pela maioria dos fabricantes, mesmo com sulco.</li>
            <li><b>Pneu novo na loja:</b> até 3 anos de fabricação é normal; acima de 5, não aceite.</li>
          </ul>
        </details>
        <p className="trust">Vai trocar? Veja o <Link href="/pneu">menor preço por pneu</Link> na sua medida ou use a <Link href="/calculadora">calculadora</Link> para comparar medidas.</p>
      </div></main>
    </>
  );
}
