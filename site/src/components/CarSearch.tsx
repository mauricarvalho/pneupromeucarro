"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type CarEntry = { marca: string; modelo: string; marcaSlug: string; modeloSlug: string; anoIni: number; anoFim: number };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Um campo só: "onix 2020" → /carro/chevrolet/onix/2020. Sem ano na busca, vai para o ano mais novo. */
export default function CarSearch({ cars }: { cars: CarEntry[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const year = Number((/\b(19|20)\d{2}\b/.exec(q) || [])[0]) || 0;
  const words = norm(q.replace(/\b(19|20)\d{2}\b/, "")).split(/\s+/).filter(Boolean);
  const hits = useMemo(() => {
    if (!words.length) return [];
    return cars.filter((c) => { const t = norm(`${c.marca} ${c.modelo}`); return words.every((w) => t.includes(w)); })
      .filter((c) => !year || (year >= c.anoIni && year <= c.anoFim)).slice(0, 8);
  }, [cars, words.join(" "), year]);
  const go = (c: CarEntry) => router.push(`/carro/${c.marcaSlug}/${c.modeloSlug}/${year && year >= c.anoIni && year <= c.anoFim ? year : c.anoFim}`);
  return (
    <form className="carsearch" onSubmit={(e) => { e.preventDefault(); if (hits[sel]) go(hits[sel]); }}>
      <span>Qual é o seu carro?</span>
      <span className="box">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={q} placeholder="Onix 2020, HB20 2023, Hilux…" aria-label="Modelo e ano do carro" autoComplete="off"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setSel(0); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); } }} />
      </span>
      {open && hits.length ? (
        <ul role="listbox">
          {hits.map((c, i) => (
            <li key={`${c.marcaSlug}/${c.modeloSlug}`} role="option" aria-selected={i === sel}>
              <a href={`/carro/${c.marcaSlug}/${c.modeloSlug}/${year && year >= c.anoIni && year <= c.anoFim ? year : c.anoFim}`} aria-selected={i === sel} onMouseDown={(e) => { e.preventDefault(); go(c); }}>
                {c.marca} {c.modelo}<span>{c.anoIni} a {c.anoFim}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
