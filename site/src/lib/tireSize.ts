// Parser/normalizador de medida de pneu (porta tipada de /src/core/tireSize.js)
const RE =
  /(?:^|[^\d])P?\s*(\d{3})\s*[\/x\s]\s*(\d{2,3})\s*(?:-|\s)?\s*(Z?R|D|B)?\s*(\d{2})(?:\s*C)?(?:\s*(\d{2,3})\s*([A-Z]{1,2}))?(?:\s*(XL|RF|RFT|ZP|SSR))?/i;

export type TireSize = {
  width: number;
  aspect: number;
  rim: number;
  construction: string;
  loadIndex?: number;
  speedIndex?: string;
  reinforced: boolean;
  canonical: string; // "205/55 R16"
  slug: string; // "205-55-r16"
};

export function parseTireSize(text: string | null | undefined): TireSize | null {
  if (!text) return null;
  const m = RE.exec(String(text).toUpperCase());
  if (!m) return null;
  const width = Number(m[1]);
  const aspect = Number(m[2]);
  const rim = Number(m[4]);
  if (width < 135 || width > 335 || width % 5 !== 0) return null;
  if (aspect < 25 || aspect > 85 || aspect % 5 !== 0) return null;
  if (rim < 12 || rim > 24) return null;
  const construction = (m[3] || "R").replace("Z", "");
  return {
    width,
    aspect,
    rim,
    construction,
    loadIndex: m[5] ? Number(m[5]) : undefined,
    speedIndex: m[6] || undefined,
    reinforced: /XL|RF/.test(m[7] || ""),
    canonical: `${width}/${aspect} ${construction}${rim}`,
    slug: `${width}-${aspect}-r${rim}`,
  };
}

export function sizeFromSlug(slug: string): TireSize | null {
  const m = /^(\d{3})-(\d{2,3})-r(\d{2})$/i.exec(slug || "");
  return m ? parseTireSize(`${m[1]}/${m[2]} R${m[3]}`) : null;
}

export function overallDiameterMm(s: TireSize) {
  return s.rim * 25.4 + (2 * (s.width * s.aspect)) / 100;
}

/** Quantidade de pneus no anúncio, pelo título: "Kit 4 Pneus", "Jogo c/ 2", "4 Unidades", "x4", "Par"… Sem indicação: 1.
 *  "Kit" sem número vale 4 só quando o título também diz "jogo"; senão fica 1 e a checagem por preço decide. */
export function kitQuantity(title: string | null | undefined): number {
  const t = String(title || "").toUpperCase().replace(/[()\[\]]/g, " ");
  const pats = [
    /\b(?:KIT|JOGO|COMBO|CONJUNTO)\b[^0-9]{0,14}?\b([1-8])\b/,     // Kit 4, Jogo c/ 2, Combo de 4
    /\b([1-8])\s*(?:PNEUS?|UNID(?:ADES?)?|UN|PCS?|P[CÇ]S|PE[CÇ]AS)\b/, // 4 Pneus, 2 Unid, 4 Un
    /\bX\s*([1-8])\b/,                                               // x4
  ];
  for (const re of pats) { const m = re.exec(t); if (m) return Number(m[1]); }
  if (/\bPAR\b/.test(t)) return 2;
  if (/\b(?:KIT|JOGO)\b/.test(t) && /\bJOGO\b/.test(t)) return 4;
  return 1;
}
