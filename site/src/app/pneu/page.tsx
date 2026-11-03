import Link from "next/link";
import type { Metadata } from "next";
import { allSizes, vehiclesUsingSize } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Todas as medidas de pneu", description: "Lista de medidas de pneu de carros vendidos no Brasil, por aro, com os veículos que usam cada uma." };

export default function Sizes() {
  const sizes = allSizes();
  const byRim = new Map<number, typeof sizes>();
  for (const s of sizes) byRim.set(s.rim, [...(byRim.get(s.rim) || []), s]);
  return (
    <main><div className="inner">
      <h1 style={{ color: "var(--fg)", marginBottom: 8 }}>Medidas de pneu por aro</h1>
      {[...byRim.entries()].map(([rim, list]) => (
        <section key={rim}>
          <h2>Aro {rim}</h2>
          <div className="chips">{list.map((s) => <Link key={s.slug} className="chip" href={`/pneu/${s.slug}`} title={`${vehiclesUsingSize(s.slug).length} versões`}>{s.canonical}</Link>)}</div>
        </section>
      ))}
    </div></main>
  );
}
