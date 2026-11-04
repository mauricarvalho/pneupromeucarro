"use client";
import { useState } from "react";
import LogoUpload from "./LogoUpload";
import { KNOWN } from "@/lib/brandTier";

type B = { slug: string; label: string; brand: string; thumb: string | null; items: number; sizes: number; hasLogo: boolean };

/** Lista de marcas com filtro, revisão visual dos logos enviados e ocultar/mostrar marca no site. */
export default function BrandList({ brands, hiddenInit }: { brands: B[]; hiddenInit: string[] }) {
  const [filter, setFilter] = useState<"todas" | "semlogo" | "comlogo" | "conhecidas" | "ocultas">("todas");
  const [hidden, setHidden] = useState(new Set(hiddenInit));
  const [v, setV] = useState(() => Date.now());
  const [msg, setMsg] = useState("");
  const known = new Set(KNOWN);
  async function toggleHide(slug: string) {
    const next = new Set(hidden); next.has(slug) ? next.delete(slug) : next.add(slug);
    setHidden(next);
    const r = await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries: { site_hidden_brands: [...next].join(",") } }) });
    setMsg(r.ok ? `${next.has(slug) ? "Ocultada" : "Visível"}: ${slug}. Vale na home, /marcas e nos tiles após regenerar.` : `Erro ${r.status}`);
  }
  const list = brands.filter((b) => filter === "todas" ? !hidden.has(b.slug) : filter === "semlogo" ? !b.hasLogo && !hidden.has(b.slug) : filter === "comlogo" ? b.hasLogo : filter === "conhecidas" ? known.has(b.brand) : hidden.has(b.slug));
  const withLogo = brands.filter((b) => b.hasLogo);
  return (
    <>
      {withLogo.length ? (
        <details className="fold" style={{ marginBottom: 12 }}>
          <summary>Revisar os {withLogo.length} logos enviados (como aparecem no site)</summary>
          <p className="muted">Olhe rápido: logo errado, de outra marca ou com fundo? Clique em <b>remover</b> e busque de novo na lista abaixo.</p>
          <ul className="logo-review">
            {withLogo.map((b) => (
              <li key={b.slug}>
                <span className="bimg"><img src={`/logos/${b.slug}?v=${v}`} alt={b.label} /></span>
                <b>{b.label}</b>
                <button type="button" className="lnk" onClick={async () => { if (!confirm(`Remover o logo de ${b.label}?`)) return; const r = await fetch(`/api/admin/logo?slug=${b.slug}`, { method: "DELETE" }); if (r.ok) { setV(Date.now()); location.reload(); } }}>remover</button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <div className="filters" style={{ position: "static", border: 0, padding: 0, marginBottom: 8 }}>
        <label><span>Mostrar</span><select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="todas">todas as visíveis ({brands.filter((b) => !hidden.has(b.slug)).length})</option>
          <option value="semlogo">sem logo ({brands.filter((b) => !b.hasLogo && !hidden.has(b.slug)).length})</option>
          <option value="comlogo">com logo ({withLogo.length})</option>
          <option value="conhecidas">só marcas conhecidas ({brands.filter((b) => known.has(b.brand)).length})</option>
          <option value="ocultas">ocultas do site ({hidden.size})</option>
        </select></label>
        <span className="muted" style={{ alignSelf: "end", fontSize: 13 }}>{msg || "Marcas pequenas ou desconhecidas (sem logo público, poucos anúncios) podem ser ocultadas: saem da home, de /marcas e dos tiles; as ofertas continuam nas páginas de medida."}</span>
      </div>
      <div className="olist groups">
        {list.map((b) => <LogoUpload key={b.slug} slug={b.slug} label={b.label} thumb={b.thumb} hasLogo={b.hasLogo} items={b.items} sizes={b.sizes} hidden={hidden.has(b.slug)} known={known.has(b.brand)} onToggleHide={() => toggleHide(b.slug)} />)}
        {!list.length ? <p className="muted" style={{ padding: 14 }}>Nada neste filtro.</p> : null}
      </div>
    </>
  );
}
