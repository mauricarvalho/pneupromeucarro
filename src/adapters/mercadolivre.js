// Mercado Livre — busca pública por termo. A geração de link de afiliado do ML é feita no
// painel "Mercado Afiliados" (links curtos /sec/...). Não há API pública documentada para gerar
// o link; estratégia do MVP: guardar o link curto por SKU em data/affiliate_links.json quando gerado
// manualmente, e cair no link direto + parâmetro de rastreio quando não houver.
// NOTA: /sites/MLB/search passou a exigir token em alguns casos (2024+). Use MELI_ACCESS_TOKEN se tiver.

import { StoreAdapter, normalizeTitle } from "./base.js";

export class MercadoLivreAdapter extends StoreAdapter {
  constructor({ accessToken, affiliateLinks = {}, fetchImpl = fetch } = {}) {
    super({ name: "mercadolivre" });
    this.accessToken = accessToken;
    this.affiliateLinks = affiliateLinks; // { [itemId]: "https://mercadolivre.com.br/sec/XXXX" }
    this.fetchImpl = fetchImpl;
  }

  async searchBySize(size, { limit = 50 } = {}) {
    const q = encodeURIComponent(`pneu ${size.width}/${size.aspect} r${size.rim}`);
    const url = `https://api.mercadolibre.com/sites/MLB/search?q=${q}&category=MLB1747&limit=${limit}`;
    const headers = this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {};
    const res = await this.fetchImpl(url, { headers });
    if (!res.ok) throw new Error(`ML search ${res.status}`);
    const json = await res.json();
    return this.mapResults(json.results || [], size);
  }

  mapResults(results, size) {
    const out = [];
    for (const r of results) {
      const n = normalizeTitle(r.title);
      if (!n.size || n.size.canonical !== size.canonical) continue; // descarta medida errada
      if (n.isMoto) continue;
      out.push({
        id: `ml:${r.id}`,
        store: this.name,
        title: r.title,
        brand: n.brand || "",
        size: n.size.canonical,
        price: Number(r.price),
        shipping: r.shipping?.free_shipping ? 0 : undefined,
        quantity: n.quantity,
        url: this.buildAffiliateUrl(r.permalink, r.id),
        reviews: undefined, // reviews exigem chamada por item: /reviews/item/{id}
        raw: { seller: r.seller?.nickname, condition: r.condition, sold: r.sold_quantity },
      });
    }
    return out;
  }

  buildAffiliateUrl(productUrl, itemId) {
    return this.affiliateLinks[itemId] || productUrl;
  }
}
