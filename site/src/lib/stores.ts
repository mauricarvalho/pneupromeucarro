import { getSettings } from "./db";

export type PartnerStore = { name: string; url: string; note?: string };

/** Lojas parceiras com link de afiliado de loja (ex.: lmdee.link do Lomadee). Configurado em Admin → Afiliados → Lojas parceiras,
 *  uma por linha: "Nome | https://lmdee.link/xxxx | observação opcional". A URL precisa ser https. */
export async function partnerStores(): Promise<PartnerStore[]> {
  const s = await getSettings(["aff_store_links"]).catch(() => ({} as Record<string, string>));
  return parseStores(s.aff_store_links || "");
}
export function parseStores(text: string): PartnerStore[] {
  return text.split(/\r?\n/).map((l) => l.split("|").map((x) => x.trim())).filter((p) => p.length >= 2 && p[0] && /^https:\/\//.test(p[1]))
    .map(([name, url, note]) => ({ name: name.slice(0, 40), url: url.slice(0, 300), note: note && !/comiss[ãa]o/i.test(note) ? note.slice(0, 80) : undefined })); // "comissão X%" é anotação interna, não sai no site
}
