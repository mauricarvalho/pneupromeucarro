import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import Link from "next/link";

export const revalidate = 86400;
export async function generateMetadata(): Promise<Metadata> { return pageMeta("ferramentas"); }

const TOOLS = [
  { href: "/calculadora", t: "Calculadora de medidas", d: "Compare duas medidas: diâmetro, velocímetro, rotações por km, tala e equivalentes dentro de ±3%." },
  { href: "/idade-do-pneu", t: "Idade do pneu (DOT)", d: "Semana e ano de fabricação pelos 4 últimos dígitos do DOT, com a regra dos 5, 8 e 10 anos." },
  { href: "/indice-carga-velocidade", t: "Índice de carga e velocidade", d: "88H, 91V, 104T: quantos kg por pneu e qual a velocidade máxima. Tabela completa." },
  { href: "/conversor-polegadas", t: "Conversor polegadas ↔ métrico", d: "31x10.50R15 é 265/75 R15? Converta nos dois sentidos, com a diferença real de diâmetro." },
  { href: "/trocar-aro/185-65-r15", t: "Trocar de aro", d: "Subir de aro 15 para 16 ou 17 sem mexer no velocímetro: as medidas equivalentes para cada medida original." },
  { href: "/pressao-dos-pneus", t: "Pressão dos pneus", d: "Onde ver a calibragem certa, quanto colocar com carga, quente × frio e conversor psi/bar/kPa." },
  { href: "/rodizio-alinhamento-balanceamento", t: "Rodízio, alinhamento e balanceamento", d: "Quando fazer, como é o esquema de troca por tração e o que cobrar da oficina." },
  { href: "/precos", t: "Painel de preços", d: "Gráfico diário por medida (mediana e menor preço), índice por marca e faixa; se hoje é bom dia para comprar." },
  { href: "/dados", t: "Índice de preço de pneus", d: "Dados abertos do mês: mediana por medida, premium vs. entrada, quedas e altas. Livre para citar." },
  { href: "/incorporar", t: "Incorpore no seu site", d: "Calculadora e conversor como widget gratuito para blogs, fóruns e lojas." },
  { href: "/pneu/185-65-r15#custo", t: "Custo por km", d: "Na página de cada medida: preço, durabilidade e consumo juntos, para saber se o premium se paga." },
];

export default function Ferramentas() {
  const ld = { "@context": "https://schema.org", "@type": "ItemList", itemListElement: TOOLS.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.t, url: x.href })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="hero"><div className="inner">
        <p className="crumbs"><Link href="/">Início</Link> › Ferramentas</p>
        <h1>Ferramentas</h1>
        <p className="lead">Contas que você faria na mão antes de comprar, prontas. Sem cadastro.</p>
      </div></section>
      <main><div className="inner">
        <ul className="tools">{TOOLS.map((x) => <li key={x.href}><Link href={x.href}><b>{x.t}</b><span>{x.d}</span></Link></li>)}</ul>
      </div></main>
    </>
  );
}
