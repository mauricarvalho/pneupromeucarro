import { useId } from "react";

/** Flanco de pneu desenhado, com a medida em destaque: mostra onde a pessoa confere no próprio carro. Ilustração própria. */
export default function SidewallPhoto({ size = "185/65 R15" }: { size?: string }) {
  // Ids únicos: a home renderiza duas cópias (desktop e celular); com ids repetidos o gradiente da cópia oculta "vence" e o pneu some.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rub = `rub${uid}`, arc = `arc${uid}`, arc2 = `arc2${uid}`;
  return (
    <figure className="sidephoto">
      <svg viewBox="0 0 320 200" role="img" aria-label={`Lateral do pneu com a medida ${size} em destaque`}>
        <defs>
          <radialGradient id={rub} cx="50%" cy="100%" r="100%"><stop offset="0" stopColor="#3a3d41" /><stop offset="0.6" stopColor="#1c1f22" /><stop offset="1" stopColor="#0d0e10" /></radialGradient>
          <path id={arc} d="M 40 200 A 120 120 0 0 1 280 200" />
          <path id={arc2} d="M 70 200 A 90 90 0 0 1 250 200" />
        </defs>
        <circle cx="160" cy="200" r="200" fill={`url(#${rub})`} />
        <circle cx="160" cy="200" r="150" fill="none" stroke="#2b2e32" strokeWidth="3" />
        <circle cx="160" cy="200" r="72" fill="#d9d9d4" />
        <circle cx="160" cy="200" r="60" fill="#b9b9b3" />
        {Array.from({ length: 24 }).map((_, i) => <rect key={i} x="158" y="2" width="4" height="12" fill="#2e3135" transform={`rotate(${i * 15 - 180} 160 200)`} />)}
        <path d="M 40 200 A 120 120 0 0 1 280 200" fill="none" stroke="#f2c400" strokeWidth="34" opacity="0.16" />
        <text fontFamily="Azeret Mono, ui-monospace, monospace" fontWeight="700" fontSize="22" fill="#e8e6df" letterSpacing="2">
          <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">{size} 88H</textPath>
        </text>
        <text fontFamily="Public Sans, sans-serif" fontSize="9" fill="#8d9299" letterSpacing="1.5">
          <textPath href={`#${arc2}`} startOffset="50%" textAnchor="middle">TREADWEAR 400  TRACTION A  TEMPERATURE A</textPath>
        </text>
        <path d="M 22 200 A 138 138 0 0 1 298 200" fill="none" stroke="#f2c400" strokeWidth="2.5" strokeDasharray="7 5" />
      </svg>
      <figcaption>A medida fica gravada no flanco, perto da borda. Confira a do seu pneu atual: é a mais segura.</figcaption>
    </figure>
  );
}
