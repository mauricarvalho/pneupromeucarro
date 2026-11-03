import { Fragment } from "react";

const GRADES = ["A", "B", "C", "D", "E", "F", "G"] as const;

/** Escala da etiqueta Inmetro (A–G) desenhada como na etiqueta real: barras crescentes, verde → vermelho. */
export default function InmetroLabel({ title, active }: { title: string; active?: string }) {
  return (
    <div>
      <h3>{title}</h3>
      <div className="label" role="img" aria-label={`Escala ${title} de A (melhor) a G (pior)${active ? `, este pneu: ${active}` : ""}`}>
        {GRADES.map((g, i) => (
          <Fragment key={g}>
            <span className="k" style={{ opacity: active && active !== g ? 0.35 : 1 }}>{g}</span>
            <span className="bar" style={{ width: `${28 + i * 11}%`, background: `var(--g-${g.toLowerCase()})`, opacity: active && active !== g ? 0.35 : 1, outline: active === g ? "2px solid var(--fg)" : "none", outlineOffset: 2 }} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
