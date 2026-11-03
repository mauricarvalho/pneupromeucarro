// Parser e normalizador de medidas de pneu de passeio (ISO metric).
// Entrada tolerante: "205/55 R16 91V", "205/55R16", "205 55 16", "P205/55R16 91H XL", "205/55-16".
// Saída canônica: "205/55 R16" (+ índices quando presentes).

const RE = /(?:^|[^\d])P?\s*(\d{3})\s*[\/x\s]\s*(\d{2,3})\s*(?:-|\s)?\s*(Z?R|D|B)?\s*(\d{2})(?:\s*C)?(?:\s*(\d{2,3})\s*([A-Z]{1,2}))?(?:\s*(XL|RF|RFT|ZP|SSR))?/i;

/**
 * @typedef {Object} TireSize
 * @property {number} width   largura em mm (ex.: 205)
 * @property {number} aspect  perfil em % (ex.: 55)
 * @property {number} rim     aro em polegadas (ex.: 16)
 * @property {string} construction  "R" radial (padrão), "D" diagonal, "B"
 * @property {number} [loadIndex]
 * @property {string} [speedIndex]
 * @property {boolean} reinforced  XL/RF
 * @property {string} canonical  "205/55 R16"
 */

/**
 * @param {string} text
 * @returns {TireSize|null}
 */
export function parseTireSize(text) {
  if (!text) return null;
  const m = RE.exec(String(text).toUpperCase());
  if (!m) return null;
  const width = Number(m[1]);
  const aspect = Number(m[2]);
  const rim = Number(m[4]);
  // Faixas plausíveis para passeio/SUV/picape leve; fora disso é falso positivo (ex.: "2024 50 12").
  if (width < 135 || width > 335 || width % 5 !== 0) return null;
  if (aspect < 25 || aspect > 85 || aspect % 5 !== 0) return null;
  if (rim < 12 || rim > 24) return null;
  const constructionRaw = (m[3] || "R").replace("Z", "");
  const loadIndex = m[5] ? Number(m[5]) : undefined;
  const speedIndex = m[6] ? m[6] : undefined;
  const reinforced = /XL|RF/.test(m[7] || "");
  return {
    width,
    aspect,
    rim,
    construction: constructionRaw,
    loadIndex,
    speedIndex,
    reinforced,
    canonical: `${width}/${aspect} ${constructionRaw}${rim}`,
  };
}

/** Diâmetro externo em mm. */
export function overallDiameterMm({ width, aspect, rim }) {
  return rim * 25.4 + 2 * (width * aspect) / 100;
}

/**
 * Compara uma medida alternativa com a original.
 * Regra de mercado: diferença de diâmetro dentro de ±3% para não afetar velocímetro/ABS.
 * ISSO NÃO SUBSTITUI a homologação do fabricante; use só para sinalizar "fisicamente próxima".
 */
export function diameterDeltaPct(original, alternative) {
  const d0 = overallDiameterMm(original);
  const d1 = overallDiameterMm(alternative);
  return ((d1 - d0) / d0) * 100;
}

export function isWithinTolerance(original, alternative, tolerancePct = 3) {
  return Math.abs(diameterDeltaPct(original, alternative)) <= tolerancePct;
}

/** Slug para URL/SEO: "205/55 R16" -> "205-55-r16" */
export function sizeSlug(size) {
  return `${size.width}-${size.aspect}-r${size.rim}`;
}

export function sizeFromSlug(slug) {
  const m = /^(\d{3})-(\d{2,3})-r(\d{2})$/i.exec(slug || "");
  return m ? parseTireSize(`${m[1]}/${m[2]} R${m[3]}`) : null;
}
