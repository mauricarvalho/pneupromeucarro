import type { TireSize } from "@/lib/tireSize";

/** A medida exibida como a gravação na lateral do pneu, com a legenda de cada parte. */
export default function Sidewall({ size, load = "88", speed = "H" }: { size: TireSize; load?: string; speed?: string }) {
  const sidewall = ((size.width * size.aspect) / 100).toFixed(0);
  return (
    <div className="sidewall" aria-label={`Medida ${size.canonical}`}>
      <div className="code">
        <span>{size.width}</span><span>/</span><span>{size.aspect}</span><span>R{size.rim}</span><span style={{ opacity: 0.55 }}>{load}{speed}</span>
      </div>
      <div className="legend">
        <div><b>{size.width}</b>largura em mm</div>
        <div><b>{size.aspect}</b>altura do flanco: {size.aspect}% da largura ({sidewall} mm)</div>
        <div><b>R{size.rim}</b>radial, aro de {size.rim} polegadas</div>
        <div><b>{load}{speed}</b>índice de carga e velocidade: use igual ou superior ao do pneu atual</div>
      </div>
    </div>
  );
}
