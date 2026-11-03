import type { Metadata } from "next";
export const metadata: Metadata = { title: "Política de privacidade", description: "Quais dados o site coleta, por quê, e como exercer seus direitos previstos na LGPD." };

export default function Page() {
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Política de privacidade</h1>
      <section className="calc">
        <h3>O que coletamos</h3>
        <p>Dados de navegação (páginas visitadas, dispositivo, origem do acesso) por meio de ferramenta de análise, para medir uso do site. Se você se cadastrar em alertas de preço, guardamos seu e-mail (ou identificador do Telegram), a medida de pneu e, se informar, o modelo do carro.</p>
        <h3>O que não coletamos</h3>
        <p>Não pedimos CPF, placa vinculada à sua identidade nem dados de pagamento. Quando uma funcionalidade usar a placa para identificar o modelo do veículo, ela é usada apenas na consulta e não é armazenada junto com seus dados.</p>
        <h3>Compartilhamento</h3>
        <p>Ao clicar em uma oferta, você é redirecionado à loja; a partir daí valem as políticas dela. As redes de afiliados registram o clique para atribuir comissão, sem receber seus dados pessoais do nosso site.</p>
        <h3>Seus direitos (LGPD)</h3>
        <p>Você pode pedir acesso, correção ou exclusão dos seus dados, e cancelar alertas a qualquer momento pelo link no próprio e-mail ou escrevendo para contato@pneupromeucarro.com.br.</p>
        <h3>Cookies</h3>
        <p>Usamos cookies estritamente necessários e de análise de uso. Você pode bloqueá-los no navegador sem perder acesso ao conteúdo.</p>
        <p className="muted">Controlador: Pneu pro Meu Carro. Última atualização: novembro de 2026.</p>
      </section>
    </div></main>
  );
}
