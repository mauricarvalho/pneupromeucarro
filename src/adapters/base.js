// Interface comum dos adaptadores. Cada loja implementa searchBySize(size) -> Offer[]
// e buildAffiliateUrl(productUrl). O normalizador de título é compartilhado.

import { parseTireSize } from "../core/tireSize.js";

const BRANDS = [
  "PIRELLI","GOODYEAR","BRIDGESTONE","FIRESTONE","CONTINENTAL","MICHELIN","DUNLOP","HANKOOK",
  "KUMHO","YOKOHAMA","TOYO","NEXEN","MAXXIS","GENERAL","BFGOODRICH","COOPER","FALKEN","WESTLAKE",
  "LINGLONG","TRIANGLE","SUNFULL","APLUS","DURABLE","XBRI","ITARO","ROADSTONE","SAILUN","GITI",
  "LANDSAIL","DOUBLESTAR","GOODRIDE","HIFLY","KENDA","NANKANG","FORMULA","SEIBERLING","BARUM",
  "SPEEDMAX","CACHLAND","JOYROAD","ROYAL BLACK","ANSU","HAIDA","AUSTONE","DELINTE","ATLAS","MINNELL",
];

/** Extrai marca, medida, quantidade e índices a partir do título cru da loja. */
export function normalizeTitle(title) {
  const up = String(title || "").toUpperCase();
  const size = parseTireSize(up);
  const brand = BRANDS.find((b) => up.includes(b)) || null;
  const kit = /KIT\s*(\d)|(\d)\s*(?:PNEUS|UNID)/.exec(up);
  const quantity = kit ? Number(kit[1] || kit[2]) : 1;
  const isMoto = /MOTO|DIANTEIRO|TRASEIRO|\b(80|90|100|110|120|130|140|150|160|170|180|190)\/\d{2}-?\d{2}\b/.test(up) && !size;
  return { size, brand, quantity, isMoto };
}

/**
 * @typedef {import("../core/ranking.js").Offer} Offer
 */

export class StoreAdapter {
  /** @param {{name:string, affiliateTag?:string}} opts */
  constructor(opts) {
    this.name = opts.name;
    this.affiliateTag = opts.affiliateTag;
  }
  /** @returns {Promise<Offer[]>} */
  async searchBySize(/* size */) {
    throw new Error("not implemented");
  }
  buildAffiliateUrl(productUrl) {
    return productUrl;
  }
}
