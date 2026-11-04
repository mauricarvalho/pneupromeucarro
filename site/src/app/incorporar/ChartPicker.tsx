"use client";
import { useState } from "react";
import CopyBlock from "@/components/CopyBlock";

/** Escolhe a medida; prévia e código mudam juntos. */
export default function ChartPicker({ sizes, siteUrl, resize }: { sizes: { slug: string; canonical: string }[]; siteUrl: string; resize: string }) {
  const [slug, setSlug] = useState(sizes.find((s) => s.slug === "185-65-r15")?.slug || sizes[0]?.slug || "");
  const c = sizes.find((s) => s.slug === slug)?.canonical || slug;
  const title = `Histórico de preço do pneu ${c}`;
  const code = `<iframe data-pmc src="${siteUrl}/embed/grafico/${slug}" width="100%" height="360" style="border:0;border-radius:12px" loading="lazy" title="${title}"></iframe>\n<p><a href="${siteUrl}/precos?medida=${slug}">${title}</a> por Pneu pro Meu Carro</p>\n${resize}`;
  return (
    <>
      <div className="pc-pick"><label htmlFor="emb-size">Medida</label><select id="emb-size" value={slug} onChange={(e) => setSlug(e.target.value)}>{sizes.map((s) => <option key={s.slug} value={s.slug}>{s.canonical}</option>)}</select><span className="muted">a prévia e o código abaixo mudam juntos</span></div>
      <iframe key={slug} data-pmc src={`/embed/grafico/${slug}`} width="100%" height={360} style={{ border: "1px solid var(--line)", borderRadius: 12, background: "var(--panel)" }} title={title} />
      <CopyBlock code text={code} label="Copiar código" />
    </>
  );
}
