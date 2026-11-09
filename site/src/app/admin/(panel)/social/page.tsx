import { listSocial, minPriceBySize } from "@/lib/db";
import { buildPost } from "@/lib/social";
import Queue from "./Queue";
export const dynamic = "force-dynamic";
const SITE = process.env.SITE_URL || "https://pneupromeucarro.com.br";

/** Fila de posts para X e Instagram: o site gera texto e imagem com os preços de hoje; você copia, posta e marca. Nada é publicado sozinho. */
export default async function Social() {
  const [rows, prices] = await Promise.all([listSocial(60), minPriceBySize().catch(() => ({}))]);
  const posts = rows.map((r) => buildPost(r, prices, SITE));
  const open = posts.filter((p) => p.status === "draft").length;
  return (
    <>
      <h1>Posts sociais</h1>
      <p className="muted">Todo dia às 07:00 o site cria um rascunho, alternando <b>preço do dia</b> (a medida com mais ofertas, com o menor preço de hoje) e <b>dica</b> (biblioteca fixa). Cada rascunho traz a legenda do X (até 280 caracteres), a legenda do Instagram e a imagem pronta (quadrada e story). <b>Nada é publicado automaticamente.</b> Os textos de preço são recalculados quando você abre esta página, então nunca saem com preço velho; rascunhos com mais de 5 dias saem da fila.</p>
      <div className="adm-cards">
        <div><b>{open}</b><span>rascunhos abertos</span></div>
        <div><b>{posts.filter((p) => p.status === "posted").length}</b><span>postados</span></div>
      </div>
      <Queue posts={posts} />
      <section className="adm-sec">
        <h2>Como postar sem se queimar</h2>
        <ul style={{ fontSize: 14, lineHeight: 1.6, paddingLeft: 20 }}>
          <li><b>Ritmo:</b> 3 a 4 posts por semana nas primeiras semanas. Conta nova que posta todo dia com o mesmo formato é tratada como spam.</li>
          <li><b>Alterne:</b> não poste 2 de preço seguidos. Dica educativa não vende, mas é o que dá cara de perfil real.</li>
          <li><b>Link:</b> no Instagram o link da legenda não clica, então o texto diz &quot;link na bio&quot;. No X use a versão sem link e deixe o site no perfil; a versão com link serve para quando fizer sentido.</li>
          <li><b>Preço:</b> o texto diz &quot;menor preço que encontramos hoje&quot;. Se o dado mudou desde que você abriu a página, recarregue antes de postar.</li>
        </ul>
      </section>
    </>
  );
}
