import type { Metadata } from "next";
export const metadata: Metadata = { title: "Como funciona", description: "Como o site encontra a medida de pneu do seu carro e como compara pneus além do preço." };

export default function Page() {
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Como funciona</h1>
      <section className="calc">
        <h3>A medida do seu carro</h3>
        <p>Mantemos uma base de versões de carros vendidos no Brasil com a medida de pneu original de fábrica, compilada a partir de manuais e fichas técnicas. Cada linha tem um grau de confiança; quando a medida varia por versão ou ano, dizemos isso. A confirmação final é sempre a lateral do pneu que está no carro.</p>
        <h3>Além do preço</h3>
        <p>Todo pneu vendido no Brasil traz a etiqueta do Inmetro com três notas: resistência ao rolamento (impacta o consumo de combustível), aderência em piso molhado (impacta a frenagem na chuva) e ruído externo. Mostramos essas notas ao lado do preço, porque um pneu mais barato com rolamento ruim pode custar mais ao longo do ano.</p>
        <h3>Custo por km</h3>
        <p>Combinamos preço do kit, durabilidade estimada (índice treadwear) e o consumo extra de combustível da classe de rolamento com a sua quilometragem anual, para estimar quanto cada pneu custa por quilômetro rodado. É uma estimativa, e dizemos onde ela é frágil.</p>
        <h3>Independência</h3>
        <p>Somos remunerados por comissão de afiliado, que não interfere no ranking. Veja <a href="/como-ganhamos-dinheiro">como ganhamos dinheiro</a>.</p>
      </section>
    </div></main>
  );
}
