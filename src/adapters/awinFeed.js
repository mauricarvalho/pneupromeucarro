// Awin / Lomadee / Rakuten — lojas como Casas Bahia (Awin, ~3%), PneuStore (Lomadee, até 3%, exige
// cupom PNEUSTORE para validar), Connect Parts (Rakuten) publicam "product datafeeds" (CSV/TSV).
// Estratégia: baixar o feed por cron (1x/dia), filtrar linhas que parseiam como pneu, indexar por medida.
// O link de afiliado já vem pronto na coluna aw_deep_link / tracking_link do feed.

import { StoreAdapter, normalizeTitle } from "./base.js";

export class DatafeedAdapter extends StoreAdapter {
  /**
   * @param {{name:string, columns:{title:string, price:string, link:string, shipping?:string, brand?:string}}} opts
   */
  constructor({ name, columns }) {
    super({ name });
    this.columns = columns;
    this.index = new Map(); // canonical size -> Offer[]
  }

  /** Recebe o conteúdo do feed já baixado (string CSV/TSV com cabeçalho). */
  ingest(text, delimiter = ",") {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const header = splitRow(lines.shift(), delimiter);
    const idx = (k) => header.indexOf(this.columns[k]);
    const iTitle = idx("title"), iPrice = idx("price"), iLink = idx("link");
    const iShip = this.columns.shipping ? idx("shipping") : -1;
    const iBrand = this.columns.brand ? idx("brand") : -1;
    let count = 0;
    for (const line of lines) {
      const c = splitRow(line, delimiter);
      const n = normalizeTitle(c[iTitle]);
      if (!n.size || n.isMoto) continue;
      const offer = {
        id: `${this.name}:${count++}`,
        store: this.name,
        title: c[iTitle],
        brand: n.brand || (iBrand >= 0 ? c[iBrand] : ""),
        size: n.size.canonical,
        price: Number(String(c[iPrice]).replace(",", ".")),
        shipping: iShip >= 0 && c[iShip] !== "" ? Number(String(c[iShip]).replace(",", ".")) : undefined,
        quantity: n.quantity,
        url: c[iLink],
      };
      if (!Number.isFinite(offer.price) || offer.price <= 0) continue;
      const list = this.index.get(offer.size) || [];
      list.push(offer);
      this.index.set(offer.size, list);
    }
    return count;
  }

  async searchBySize(size) {
    return this.index.get(size.canonical) || [];
  }
}

function splitRow(line, delimiter) {
  // CSV simples com aspas; suficiente para feeds Awin/Lomadee.
  const out = [];
  let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ;
    } else if (ch === delimiter && !inQ) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
