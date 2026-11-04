"use client";
import { useState } from "react";
import { LOAD_INDEX, SPEED_SYMBOL, parseService } from "@/lib/tireCodes";

/** Consulta "88H" → kg por pneu e km/h, com a tabela completa abaixo. */
export default function ServiceIndex({ initial = "88H" }: { initial?: string }) {
  const [v, setV] = useState(initial);
  const r = parseService(v);
  return (
    <div className="svc">
      <label className="dot-in"><span>Código depois da medida (ex.: 88H, 91V, 104T)</span><input placeholder="88H" value={v} onChange={(e) => setV(e.target.value)} maxLength={5} /></label>
      {r ? (
        <div className="svc-out">
          <div><b>{r.kg.toLocaleString("pt-BR")} kg</b><span>por pneu · índice de carga {r.load}{r.load >= 60 ? ` · ${(r.kg * 4).toLocaleString("pt-BR")} kg nos 4` : ""}</span></div>
          <div><b>{r.kmh} km/h</b><span>velocidade máxima · símbolo {r.speed}</span></div>
        </div>
      ) : v ? <p className="muted">Formato: 2–3 dígitos + letra (ex.: 88H). Alguns pneus trazem "XL" ou "C" ao lado: XL é reforçado; C é de carga.</p> : null}
      <details className="fold"><summary>Tabela de índice de carga (kg por pneu)</summary>
        <ul className="svc-grid">{Object.entries(LOAD_INDEX).filter(([i]) => +i >= 60 && +i <= 130).map(([i, kg]) => <li key={i}><b>{i}</b><span>{kg.toLocaleString("pt-BR")} kg</span></li>)}</ul>
      </details>
      <details className="fold"><summary>Tabela de símbolos de velocidade</summary>
        <ul className="svc-grid">{Object.entries(SPEED_SYMBOL).filter(([s]) => s.length === 1 || s === "ZR").map(([s, k]) => <li key={s}><b>{s}</b><span>{k} km/h</span></li>)}</ul>
      </details>
    </div>
  );
}
