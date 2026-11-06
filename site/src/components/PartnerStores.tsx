import type { PartnerStore } from "@/lib/stores";

/** Faixa "procure também em": links de loja (afiliado) para quem quer comparar fora do que já listamos. */
export default function PartnerStores({ stores, size, compact = false }: { stores: PartnerStore[]; size?: string; compact?: boolean }) {
  if (!stores.length) return null;
  return (
    <section className={`pstores${compact ? " compact" : ""}`} aria-label="Lojas parceiras">
      <div className="sec-head"><h2>{size ? `Procure ${size} também em` : "Lojas parceiras"}</h2><span className="hint">abre a loja; ganhamos comissão, o preço é o mesmo</span></div>
      <ul>
        {stores.map((s) => (
          <li key={s.url}><a href={s.url} target="_blank" rel="sponsored nofollow noopener"><b>{s.name}</b>{s.note ? <small>{s.note}</small> : null}<span aria-hidden="true">→</span></a></li>
        ))}
      </ul>
    </section>
  );
}
