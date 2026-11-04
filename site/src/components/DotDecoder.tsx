"use client";
import { useState } from "react";
import { parseDot } from "@/lib/tireCodes";

/** Decodifica os 4 últimos dígitos do DOT (semana + ano) e diz a idade do pneu com o veredito usual. */
export default function DotDecoder({ initial = "" }: { initial?: string }) {
  const [v, setV] = useState(initial);
  const r = v.replace(/\D/g, "").length >= 4 ? parseDot(v) : null;
  const months = r ? Math.round(r.ageYears * 12) : 0;
  const verdict = !r ? null : r.ageYears < 5 ? { cls: "ok", t: "Dentro da vida útil típica. Avalie pelo desgaste (TWI) e por trincas, não pela idade." }
    : r.ageYears < 8 ? { cls: "warn", t: "Entre 5 e 8 anos: ainda pode rodar, mas inspeção anual é recomendada. Para pneu novo na loja, evite acima de 2–3 anos de fabricação." }
    : { cls: "bad", t: "Acima de 8 anos: a borracha endurece e trinca por dentro mesmo com sulco. A maioria dos fabricantes recomenda substituir, independentemente do desgaste." };
  return (
    <div className="dot">
      <label className="dot-in"><span>Últimos 4 dígitos do DOT (ex.: 2324)</span><input inputMode="numeric" placeholder="2324" value={v} onChange={(e) => setV(e.target.value)} maxLength={14} /></label>
      {v && !r ? <p className="muted">Digite os 4 últimos dígitos: semana (01–53) e ano (2 dígitos). Pneus de antes de 2000 têm 3 dígitos; esses já deveriam estar fora de uso.</p> : null}
      {r ? (
        <div className={`dot-out ${verdict!.cls}`}>
          <strong>Fabricado na semana {String(r.week).padStart(2, "0")} de {r.year}</strong>
          <span>{r.date.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })} · {Math.floor(months / 12)} ano{Math.floor(months / 12) !== 1 ? "s" : ""} e {months % 12} {months % 12 === 1 ? "mês" : "meses"}</span>
          <p>{verdict!.t}</p>
        </div>
      ) : null}
    </div>
  );
}
