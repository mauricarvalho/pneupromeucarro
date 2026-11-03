// Amazon Associados BR — PA-API foi descontinuada em 15/05/2026; use a Creators API.
// Este adaptador encapsula a assinatura/chamada atrás de um cliente injetável, para que a troca
// de API não vaze para o resto do sistema. Link de afiliado = URL do produto + ?tag=SEU_TAG-20.

import { StoreAdapter, normalizeTitle } from "./base.js";

export class AmazonAdapter extends StoreAdapter {
  /**
   * @param {{tag:string, client:{searchItems:(q:string)=>Promise<any[]>}}} opts
   *  client.searchItems deve devolver itens com { asin, title, price, url, rating, ratingCount }
   */
  constructor({ tag, client }) {
    super({ name: "amazon", affiliateTag: tag });
    this.client = client;
  }

  async searchBySize(size) {
    const items = await this.client.searchItems(`pneu ${size.width}/${size.aspect} r${size.rim}`);
    return items
      .map((it) => {
        const n = normalizeTitle(it.title);
        if (!n.size || n.size.canonical !== size.canonical || n.isMoto) return null;
        return {
          id: `amz:${it.asin}`,
          store: this.name,
          title: it.title,
          brand: n.brand || "",
          size: n.size.canonical,
          price: Number(it.price),
          shipping: it.freeShipping ? 0 : undefined,
          quantity: n.quantity,
          url: this.buildAffiliateUrl(it.url),
          reviews: it.rating ? { rating: it.rating, count: it.ratingCount } : undefined,
        };
      })
      .filter(Boolean);
  }

  buildAffiliateUrl(productUrl) {
    const u = new URL(productUrl);
    u.searchParams.set("tag", this.affiliateTag);
    return u.toString();
  }
}
