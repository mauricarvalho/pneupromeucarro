"use client";
import { useState } from "react";

// Três perfis de pneu de EXEMPLO para a mesma medida, só para mostrar o raciocínio.
// Preços são estimados a partir da medida; treadwear e classes de rolamento representam faixas típicas.
const TIERS = [
  { name: "Econômico importado", energy: "E", treadwear: 280, factor: 0.72 },
  { name: "Linha média nacional", energy: "B", treadwear: 440, factor: 1.0 },
  { name: "Premium", energy: "A", treadwear: 500, factor: 1.3 },
] as const;
const FUEL_PENALTY: Record<string, number> = { A: 0, B: 0.012, C: 0.024, D: 0.036, E: 0.048, F: 0.06, G: 0.07 };
const KM_PER_TREADWEAR = 115;
const YEARS = 3;

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brlKm = (v: number) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export default function CostCalculator({ width, rim, defaultCons = 12, sizeLabel, basePrice }: { width: number; rim: number; defaultCons?: number; sizeLabel: string; basePrice?: number }) {
  const [km, setKm] = useState(15000);
  const [cons, setCons] = useState(defaultCons);
  const [comb, setComb] = useState(6);
  // Com anúncios reais, o "econômico" parte do menor preço por pneu encontrado; sem eles, estimativa pela medida.
  const basePerTire = basePrice ? basePrice / 0.72 : 180 + width * 0.9 + rim * 22;

  const rows = TIERS.map((t) => {
    const kit = Math.round(basePerTire * t.factor * 4);
    const life = t.treadwear * KM_PER_TREADWEAR;
    const fuelYear = (km / cons) * comb;
    const extraYear = fuelYear * FUEL_PENALTY[t.energy];
    const perKm = kit / life + extraYear / km;
    const total = perKm * km * YEARS;
    const trocas = Math.max(1, Math.ceil((km * YEARS) / life));
    return { ...t, kit, life, extraYear, perKm, total, trocas };
  });
  const best = rows.reduce((a, b) => (b.total < a.total ? b : a));
  const cheap = rows[0];
  const diff = cheap.total - best.total;

  return (
    <div className="calc">
      <p className="muted">Três faixas de pneu {sizeLabel}{basePrice ? ", partindo do menor preço encontrado hoje" : ""}. Durabilidade e combustível entram na conta; ajuste para o seu uso.</p>
      <div className="controls">
        <label className="ctrl"><span className="row"><span>Quanto você roda por ano</span><output>{km.toLocaleString("pt-BR")} km</output></span><input type="range" min={5000} max={40000} step={1000} value={km} onChange={(e) => setKm(+e.target.value)} /></label>
        <label className="ctrl"><span className="row"><span>Consumo do carro</span><output>{cons.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} km/l</output></span><input type="range" min={6} max={18} step={0.5} value={cons} onChange={(e) => setCons(+e.target.value)} /></label>
        <label className="ctrl"><span className="row"><span>Combustível</span><output>{comb.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/l</output></span><input type="range" min={4} max={8} step={0.1} value={comb} onChange={(e) => setComb(+e.target.value)} /></label>
      </div>
      <div className="tablewrap">
        <table className="cost-table">
          <thead><tr><th>Pneu (exemplo)</th><th className="num">Kit de 4</th><th className="num">Dura ~</th><th>Rolamento</th><th className="num">Combustível extra/ano</th><th className="num">Por km</th><th className="num">Em {YEARS} anos</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.name} className={r === best ? "win" : ""}>
              <td>{r.name}<div className="example">treadwear {r.treadwear}{r.trocas > 1 ? ` · ${r.trocas} trocas no período` : ""}</div></td>
              <td className="num">{brl(r.kit)}</td><td className="num">{r.life.toLocaleString("pt-BR")} km</td>
              <td><span className="m" style={{ color: `var(--g-${r.energy.toLowerCase()})` }}>{r.energy}</span></td>
              <td className="num">{r.extraYear > 0 ? "+" + brl(r.extraYear) : "—"}</td><td className="num">{brlKm(r.perKm)}</td><td className="num">{brl(r.total)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="verdict">
        <p>{cheap === best ? "Com esse uso, o mais barato também é o que compensa." : <>O mais barato de comprar custa <b>{brl(diff)} a mais</b> em {YEARS} anos que o {best.name.toLowerCase()}, somando desgaste e combustível. {best.name === "Premium" ? "Com sua quilometragem, o premium se paga." : "O premium ainda não se paga com essa quilometragem."}</>}</p>
      </div>
      <p className="example">Estimativa: vida útil = treadwear × {KM_PER_TREADWEAR} km (UTQG: 100 ≈ 11.500 km no teste padrão; índice do fabricante, não padronizado entre marcas). O custo em {YEARS} anos é proporcional ao desgaste (um kit meio gasto conta metade), não ao número de trocas. Combustível extra pela classe de rolamento da etiqueta Inmetro, ~1,2% por classe (até ~7% entre A e G).</p>
    </div>
  );
}
