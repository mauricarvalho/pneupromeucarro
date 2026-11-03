import type { Metadata } from "next";
export const metadata: Metadata = { title: "Como ganhamos dinheiro", description: "Transparência: o site é gratuito e remunerado por comissões de afiliado quando você compra em lojas parceiras." };

export default function Page() {
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Como ganhamos dinheiro</h1>
      <section className="calc">
        <p>O Pneu pro Meu Carro é gratuito. Quando você clica em uma oferta e compra na loja, a loja pode nos pagar uma comissão. O preço que você paga é o mesmo, com ou sem o nosso link.</p>
        <p>Participamos de programas de afiliados de lojas como Mercado Livre, PneuStore e outras redes de varejo. Links de lojas parceiras são identificados como patrocinados (<span className="m">rel=&quot;sponsored&quot;</span>).</p>
        <p>A comissão não altera a ordem das ofertas. O ranking é calculado por preço com frete, etiqueta Inmetro, ruído e avaliações, com pesos que você mesmo escolhe pelo perfil de uso. Não aceitamos pagamento para posicionar produto.</p>
        <p>Não vendemos pneus, não entregamos e não fazemos atendimento de pedidos: a compra é feita na loja, com a garantia e as regras dela.</p>
      </section>
    </div></main>
  );
}
