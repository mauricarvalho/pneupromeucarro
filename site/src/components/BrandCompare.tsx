"use client";
import { brandFlag } from "@/lib/brandInfo";
import { brandOrder } from "@/lib/brandTier";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { BrandSummary } from "@/lib/brands";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (r: number | null) => r == null ? "—" : r < 0.97 ? `${Math.round((1 - r) * 100)}% abaixo` : r > 1.03 ? `${Math.round((r - 1) * 100)}% acima` : "na média";
const slugOfSize = (s: string) => s.toLowerCase().replace(/[/ ]+/g, "-");

/** Comparador de marcas: tabela geral (índice de preço, cobertura) e lado a lado de até 3 marcas, medida a medida. */
export default function BrandCompare({ brands }: { brands: BrandSummary[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const sp = useSearchParams();
  useEffect(() => { const q = (sp.get("sel") || "").split(",").filter((x) => brands.some((b) => b.slug === x)).slice(0, 3); if (q.length) setSel(q); }, [sp, brands]);
  const [sort, setSort] = useState<"name" | "items" | "sizes" | "index" | "min">("name");
  const [sizeF, setSizeF] = useState(""); const [minItems, setMinItems] = useState(0);
  const allSizes = useMemo(() => [...new Set(brands.flatMap((b) => b.perSize.map((p) => p.size)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [brands]);
  const picked = brands.filter((b) => sel.includes(b.slug));
  const commonSizes = useMemo(() => {
    if (!picked.length) return [];
    const sets = picked.map((b) => new Set(b.perSize.map((p) => p.size)));
    const union = [...new Set(picked.flatMap((b) => b.perSize.map((p) => p.size)))];
    return union.filter((s) => sets.filter((st) => st.has(s)).length >= Math.min(2, picked.length)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [picked]);
  // Padrão: as marcas conhecidas (premium) primeiro, depois intermediárias, depois entrada; dentro de cada faixa, por nome.
  const rows = brands.filter((b) => b.items >= minItems && (!sizeF || b.perSize.some((p) => p.size === sizeF)))
    .sort((a, b) => sort === "index" ? (a.index ?? 9) - (b.index ?? 9) : sort === "min" ? (sizeF ? (a.perSize.find((p) => p.size === sizeF)?.min ?? 1e9) - (b.perSize.find((p) => p.size === sizeF)?.min ?? 1e9) : a.min - b.min) : sort === "items" ? b.items - a.items : sort === "sizes" ? b.sizes - a.sizes : brandOrder(a, b));

  return (
    <div className="bcmp">
      {picked.length ? (
        <div className="compare">
          <div className="tablewrap">
            <table>
              <thead><tr><th><button type="button" className="lnk" onClick={() => setSel([])}>limpar</button></th>{picked.map((b) => <th key={b.slug}><div className="col"><span className="brand">{b.label}{(() => { const f = brandFlag(b.brand); return f ? <span className="flag" title={f.country}>{f.flag}</span> : null; })()}</span><button type="button" className="lnk" onClick={() => setSel((s) => s.filter((x) => x !== b.slug))}>tirar</button></div></th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">Preço vs. mercado</th>{picked.map((b) => <td key={b.slug}><strong className={b.index != null && b.index === Math.min(...picked.map((x) => x.index ?? 9)) ? "win" : ""}>{pct(b.index)}</strong></td>)}</tr>
                <tr><th scope="row">A partir de</th>{picked.map((b) => <td key={b.slug}>{brl(b.min)}</td>)}</tr>
                <tr><th scope="row">Medidas</th>{picked.map((b) => <td key={b.slug}>{b.sizes}</td>)}</tr>
                <tr><th scope="row">Modelos</th>{picked.map((b) => <td key={b.slug}>{b.models}</td>)}</tr>
                <tr><th scope="row">Frete grátis</th>{picked.map((b) => <td key={b.slug}>{b.freePct}% dos anúncios</td>)}</tr>
                {commonSizes.map((s) => (
                  <tr key={s}><th scope="row"><Link href={`/pneu/${slugOfSize(s)}`}>{s}</Link></th>{picked.map((b) => { const p = b.perSize.find((x) => x.size === s); const best = Math.min(...picked.map((x) => x.perSize.find((y) => y.size === s)?.min ?? Infinity)); return <td key={b.slug}>{p ? <span className={p.min === best ? "best-cell" : ""}>{brl(p.min)}</span> : <span className="muted">não tem</span>}</td>; })}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fine">Menor preço por pneu da marca em cada medida. "Preço vs. mercado" é a mediana, entre as medidas, da relação entre o menor preço da marca e a mediana da medida.</p>
        </div>
      ) : <p className="hint">Toque em <b>+</b> em até 3 marcas para comparar lado a lado, medida a medida.</p>}

      <div className="filters" style={{ alignItems: "center" }}>
        <label><span>Ordenar</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="name">conhecidas primeiro, A–Z</option>
            <option value="items">mais anúncios</option>
            <option value="sizes">mais medidas</option>
            <option value="index">mais barata vs. mercado</option>
            <option value="min">menor preço{sizeF ? ` em ${sizeF}` : " inicial"}</option>
          </select>
        </label>
        <label><span>Medida</span>
          <select value={sizeF} onChange={(e) => setSizeF(e.target.value)}>
            <option value="">todas</option>
            {allSizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label><span>Anúncios</span>
          <select value={minItems} onChange={(e) => setMinItems(Number(e.target.value))}>
            <option value={0}>qualquer</option>
            <option value={5}>5 ou mais</option>
            <option value={20}>20 ou mais</option>
            <option value={50}>50 ou mais</option>
          </select>
        </label>
        <span className="muted" style={{ fontSize: 13 }}>{rows.length} de {brands.length} marcas</span>
      </div>
      <div className="olist groups">
        {rows.map((b) => (
          <div key={b.slug} className="brow">
            <button type="button" className={`cmp${sel.includes(b.slug) ? " on" : ""}`} aria-pressed={sel.includes(b.slug)} onClick={() => setSel((s) => s.includes(b.slug) ? s.filter((x) => x !== b.slug) : s.length >= 3 ? s : [...s, b.slug])}>{sel.includes(b.slug) ? "✓" : "+"}</button>
            {b.thumb ? <img src={b.thumb} alt="" loading="lazy" width={56} height={56} style={{ objectFit: "contain", background: "#fff" }} /> : <span className="noimg" />}
            <Link className="what" href={`/marca/${b.slug}`}>
              <span className="brand">{b.label}{(() => { const f = brandFlag(b.brand); return f ? <span className="flag" title={f.country}>{f.flag}</span> : null; })()}</span>
              <span className="title"><b>{b.items}</b> anúncios · <b>{b.sizes}</b> medidas · {b.models} modelos</span>
              <span className="meta">{b.freePct}% com frete grátis</span>
            </Link>
            <span className="price"><span className="kit">{sizeF ? <>em {sizeF} <b style={{ color: "var(--fg)" }}>{brl(b.perSize.find((p) => p.size === sizeF)?.min ?? b.min)}</b></> : <>desde <b style={{ color: "var(--fg)" }}>{brl(b.min)}</b></>}</span><span className={`idx ${b.index != null && b.index < 0.97 ? "up" : b.index != null && b.index > 1.03 ? "down" : ""}`} style={{ marginTop: 4 }}>{pct(b.index)}</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}
