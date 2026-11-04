import { brandInfo } from "@/lib/brandInfo";
import { brandTier, TIER_LABEL } from "@/lib/brandTier";
import type { MediaRow } from "@/lib/media";
import type { BrandSummary } from "@/lib/brands";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "Pneu X é bom?" — resposta direta a partir dos dados + fatos da marca, vídeos e reviews de terceiros, com FAQPage e VideoObject. */
export default function BrandReview({ b, media, siteUrl }: { b: BrandSummary; media: MediaRow[]; siteUrl: string }) {
  const info = brandInfo(b.brand);
  const tier = brandTier(b.brand);
  const idx = b.index;
  const rel = idx == null ? "" : idx < 0.97 ? `${Math.round((1 - idx) * 100)}% abaixo do mercado` : idx > 1.03 ? `${Math.round((idx - 1) * 100)}% acima do mercado` : "na média do mercado";
  const verdict = tier === "premium"
    ? `Sim. ${b.label} é ${TIER_LABEL[tier]}${info ? `, ${info.country.startsWith("Estados") ? "dos" : "da"} ${info.country}` : ""}: fornece pneu original de fábrica para montadoras e tem presença consolidada no Brasil. Costuma durar mais e frear melhor no molhado que as marcas de entrada; a contrapartida é o preço, hoje ${rel || "acima das marcas de entrada"}.`
    : tier === "intermediaria"
    ? `Depende do uso. ${b.label} é ${TIER_LABEL[tier]}${info ? ` (${info.country})` : ""}: o preço fica ${rel || "abaixo das premium"} e, para uso urbano e quilometragem baixa, entrega bom custo-benefício. Em rodovia, chuva e carga, as premium ainda têm vantagem em frenagem e durabilidade. Confira o índice de velocidade/carga igual ou maior que o original.`
    : `${b.label} é uma marca de entrada${info ? ` (${info.country})` : ""}: o atrativo é o preço, ${rel || "bem abaixo das premium"}. Serve para quem roda pouco e na cidade; para rodovia e chuva, vale pagar mais por uma intermediária ou premium. Verifique sempre o índice de carga/velocidade e a data de fabricação (DOT).`;
  const videos = media.filter((m) => m.kind === "video").slice(0, 6);
  const links = media.filter((m) => m.kind === "link").slice(0, 6);
  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [
    { "@type": "Question", name: `Pneu ${b.label} é bom?`, acceptedAnswer: { "@type": "Answer", text: verdict } },
    ...(info ? [{ "@type": "Question", name: `Pneu ${b.label} é de qual país?`, acceptedAnswer: { "@type": "Answer", text: `${b.label} é ${info.country.startsWith("Estados") ? "dos" : "da"} ${info.country}${info.group ? `, do grupo ${info.group}` : ""}${info.since ? `, fundada em ${info.since}` : ""}. ${info.note.charAt(0).toUpperCase() + info.note.slice(1)}.` } }] : []),
    { "@type": "Question", name: `Quanto custa um pneu ${b.label}?`, acceptedAnswer: { "@type": "Answer", text: `Hoje, a partir de ${brl(b.min)} por pneu, em ${b.sizes} medidas e ${b.items} anúncios comparados. O preço varia por medida; veja a tabela por medida nesta página.` } },
  ] };
  const vld = videos.map((v) => ({ "@context": "https://schema.org", "@type": "VideoObject", name: v.title, thumbnailUrl: v.thumb || undefined, uploadDate: v.published || undefined, embedUrl: `https://www.youtube.com/embed/${v.ref}`, contentUrl: `https://www.youtube.com/watch?v=${v.ref}`, description: `Review do pneu ${b.label} (${v.source})`, publisher: { "@type": "Organization", name: v.source } }));
  return (
    <section className="review">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      {vld.length ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(vld) }} /> : null}
      <h2>Pneu {b.label} é bom?</h2>
      <p className="review-verdict">{verdict}</p>
      {info ? <dl className="review-facts"><dt>Origem</dt><dd>{/brasileira/.test(info.country) ? <><b>Marca brasileira</b> (de importador nacional), <b>fabricada na China</b> — a empresa é daqui, o pneu é produzido na Ásia</> : <>{info.country}{info.group ? ` · grupo ${info.group}` : ""}{info.since ? ` · desde ${info.since}` : ""}</>}</dd><dt>No Brasil</dt><dd>{info.note.charAt(0).toUpperCase() + info.note.slice(1)}.</dd><dt>Faixa</dt><dd>{TIER_LABEL[tier]} · hoje {rel || "sem comparação"}</dd></dl> : null}
      {videos.length ? (
        <>
          <h3>Reviews em vídeo</h3>
          <ul className="review-videos">
            {videos.map((v) => <li key={v.ref}><a href={`https://www.youtube.com/watch?v=${v.ref}`} target="_blank" rel="noopener nofollow"><span className="thumb">{v.thumb ? <img src={v.thumb} alt="" loading="lazy" /> : null}<span className="play">▶</span></span><b>{v.title}</b><small>{v.source}</small></a></li>)}
          </ul>
        </>
      ) : null}
      {links.length ? (
        <>
          <h3>O que dizem por aí</h3>
          <ul className="review-links">{links.map((l) => <li key={l.ref}><a href={l.ref} target="_blank" rel="noopener nofollow">{l.title}</a><small>{l.source}</small></li>)}</ul>
        </>
      ) : null}
      <p className="fine">Opinião editorial baseada na faixa da marca e nos preços comparados hoje; vídeos e links são de terceiros e não são patrocinados. <a href={`${siteUrl}/como-ganhamos-dinheiro`}>Como ganhamos dinheiro</a>.</p>
    </section>
  );
}
