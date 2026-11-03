// Ranking determinístico de ofertas de pneu.
// O LLM NÃO decide a ordem; ele só explica o resultado. Isso mantém o ranking auditável.

/**
 * @typedef {Object} Offer
 * @property {string} id
 * @property {string} store            "mercadolivre" | "amazon" | "pneustore" | ...
 * @property {string} title            título cru da loja
 * @property {string} brand
 * @property {string} [model]
 * @property {string} size             canônica "205/55 R16"
 * @property {number} price            preço unitário em BRL
 * @property {number} [shipping]       frete estimado (0 = grátis)
 * @property {number} [quantity]       1 ou 4 (kit)
 * @property {string} url              link de afiliado
 * @property {{energy?:string, wetGrip?:string, noiseDb?:number}} [label]  etiqueta Inmetro PBE
 * @property {{rating?:number, count?:number}} [reviews]
 */

const GRADE = { A: 1.0, B: 0.85, C: 0.7, D: 0.55, E: 0.4, F: 0.25, G: 0.1 };

export const PROFILES = {
  economia: { price: 0.6, energy: 0.2, wetGrip: 0.1, noise: 0.0, reviews: 0.1 },
  chuva:    { price: 0.3, energy: 0.05, wetGrip: 0.45, noise: 0.05, reviews: 0.15 },
  estrada:  { price: 0.3, energy: 0.15, wetGrip: 0.25, noise: 0.2, reviews: 0.1 },
  cidade:   { price: 0.45, energy: 0.1, wetGrip: 0.25, noise: 0.05, reviews: 0.15 },
};

/** Preço por pneu, já com frete rateado. */
export function unitPrice(offer) {
  const qty = offer.quantity && offer.quantity > 0 ? offer.quantity : 1;
  const shipping = offer.shipping || 0;
  return (offer.price + shipping) / qty;
}

function minMax(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, max, span: max - min || 1 };
}

/**
 * @param {Offer[]} offers
 * @param {keyof typeof PROFILES} profile
 * @returns {{offer:Offer, score:number, unitPrice:number, reasons:string[]}[]}
 */
export function rankOffers(offers, profile = "cidade") {
  if (!offers.length) return [];
  const w = PROFILES[profile] || PROFILES.cidade;
  const prices = offers.map(unitPrice);
  const { min, span } = minMax(prices);

  const scored = offers.map((offer, i) => {
    const reasons = [];
    const priceScore = 1 - (prices[i] - min) / span; // mais barato = 1
    const energy = GRADE[offer.label?.energy] ?? 0.5;
    const wet = GRADE[offer.label?.wetGrip] ?? 0.5;
    // ruído: 66 dB ótimo, 75 dB ruim
    const noise = offer.label?.noiseDb ? Math.max(0, Math.min(1, (75 - offer.label.noiseDb) / 9)) : 0.5;
    // reviews: rating 0-5 com encolhimento bayesiano para contagem baixa
    const r = offer.reviews?.rating ?? 0;
    const n = offer.reviews?.count ?? 0;
    const reviewScore = n > 0 ? ((r / 5) * n + 0.7 * 10) / (n + 10) : 0.7;

    if (!offer.label?.energy) reasons.push("sem etiqueta Inmetro informada (penalizado para neutro)");
    if (prices[i] === min) reasons.push("menor preço por pneu entre as ofertas");
    if (offer.label?.wetGrip === "A" || offer.label?.wetGrip === "B") reasons.push(`aderência no molhado ${offer.label.wetGrip}`);

    const score =
      w.price * priceScore +
      w.energy * energy +
      w.wetGrip * wet +
      w.noise * noise +
      w.reviews * reviewScore;

    return { offer, score: Number(score.toFixed(4)), unitPrice: Number(prices[i].toFixed(2)), reasons };
  });

  return scored.sort((a, b) => b.score - a.score || a.unitPrice - b.unitPrice);
}
