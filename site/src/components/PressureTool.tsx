"use client";
import { useState } from "react";

const f = (v: number, d = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });

/** Converte psi/bar/kPa, e estima o ajuste por carga e por temperatura (regra prática: ~1 psi a cada 6 °C). */
export default function PressureTool() {
  const [psi, setPsi] = useState(32);
  const [load, setLoad] = useState<"normal" | "cheio">("normal");
  const [tAmb, setTAmb] = useState(25);
  const bar = psi / 14.504, kpa = psi * 6.895;
  const adj = load === "cheio" ? 3 : 0;
  const hot = psi + adj + 4; // pneu quente após 20–30 min rodando: +3 a +5 psi
  const cold10 = psi + adj - (tAmb - 10) / 6; // leitura numa manhã a 10 °C: ~1 psi a cada 6 °C de diferença
  return (
    <div className="pt">
      <div className="conv-row">
        <label><span>Pressão da etiqueta (psi)</span><input type="number" min={20} max={60} value={psi} onChange={(e) => setPsi(+e.target.value)} /></label>
        <label><span>Carga</span><select value={load} onChange={(e) => setLoad(e.target.value as "normal" | "cheio")}><option value="normal">normal (1–3 pessoas)</option><option value="cheio">cheio / porta-malas lotado / viagem</option></select></label>
        <label><span>Temperatura ao calibrar (°C)</span><input type="number" min={0} max={45} value={tAmb} onChange={(e) => setTAmb(+e.target.value)} /></label>
      </div>
      <div className="svc-out">
        <div><b>{psi + adj} psi</b><span>calibre com o pneu frio{adj ? " (etiqueta + 3 psi para carga cheia; use o valor da própria etiqueta se ela tiver coluna de carga)" : ""}</span></div>
        <div><b>{f(bar, 2)} bar · {f(kpa, 0)} kPa</b><span>mesma pressão em outras unidades (1 bar ≈ 14,5 psi; 100 kPa = 1 bar)</span></div>
        <div><b>~{hot} psi</b><span>é normal ler isso com o pneu quente (20–30 min rodando). Não esvazie para "corrigir".</span></div>
        <div><b>~{f(cold10)} psi</b><span>{tAmb > 10 ? `leitura numa manhã a 10 °C se você calibrou a ${tAmb} °C: cai ~1 psi a cada 6 °C.` : `a 10 °C fica praticamente igual (calibrado a ${tAmb} °C).`} Recalibre no frio, não some.</span></div>
      </div>
    </div>
  );
}
