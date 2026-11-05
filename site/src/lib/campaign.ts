// Gerador de campanhas pagas a partir dos dados do site. Puro: recebe o alvo já resolvido e devolve textos, palavras-chave e URLs.
export type Target =
  | { kind: "size"; size: string; slug: string; min: number; offers: number; brands: string[]; cars: string[] }
  | { kind: "car"; marca: string; modelo: string; ano: number; slug: string; size: string; min: number; offers: number }
  | { kind: "brand"; brand: string; slug: string; min: number; sizes: number; models: number; index: number | null }
  | { kind: "site"; slug: "geral" | "medida" | "ferramentas"; min: number; offers: number; sizes: number; brands: number };

/** Campanhas do site inteiro (não de uma medida/carro/marca): três grupos com intenção diferente e página de destino própria. */
export const SITE_GROUPS = {
  geral: { label: "Site · preço de pneu (geral)", name: "Pneus: compare preços", path: "/", core: "preço de pneu", desc: "Quem busca 'pneu barato', 'preço de pneu', 'comprar pneu'. Destino: home." },
  medida: { label: "Site · qual pneu do meu carro", name: "Qual pneu do meu carro", path: "/", core: "qual pneu do meu carro", desc: "Dúvida de medida por carro; CPC baixo, volume alto. Destino: assistente na home." },
  ferramentas: { label: "Site · calculadora e ferramentas", name: "Calculadora de pneus", path: "/calculadora", core: "calculadora de pneu", desc: "Trocar aro, medida equivalente, DOT. Destino: /calculadora." },
} as const;

const brl = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");
const cap = (s: string) => s.split(" ").map((w) => (w ? w.charAt(0) + w.slice(1).toLowerCase() : w)).join(" ");
const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, ""));
const uniq = <T,>(xs: T[]) => [...new Set(xs)];

export function utmUrl(base: string, path: string, source: string, campaign: string, content?: string) {
  const u = new URL(path, base);
  u.searchParams.set("utm_source", source);
  u.searchParams.set("utm_medium", source === "google" ? "cpc" : "paid_social");
  u.searchParams.set("utm_campaign", campaign);
  if (content) u.searchParams.set("utm_content", content);
  return u.toString();
}

/** Temas de campanha: mudam ângulo dos textos, mix de palavras-chave e lance sugerido. */
export const THEMES = {
  preco: { label: "Preço (padrão)", desc: "Menor preço por pneu; palavras de preço/promoção; CPC conservador.", cpc: 1.2 },
  medida: { label: "Medida certa", desc: "Dúvida 'qual pneu do meu carro'; palavras informacionais; CPC baixo, volume alto.", cpc: 0.8 },
  marca: { label: "Marca premium", desc: "Quem já decidiu a marca (Pirelli, Michelin…); palavras com marca; CPC maior, conversão maior.", cpc: 1.8 },
  troca: { label: "Troca urgente", desc: "Pneu careca/furado, frete grátis e entrega rápida; CPC médio.", cpc: 1.4 },
} as const;
export type Theme = keyof typeof THEMES;

export function buildCampaign(t: Target, siteUrl: string, theme: Theme = "preco") {
  const name = t.kind === "size" ? `Pneu ${t.size}` : t.kind === "car" ? `Pneu ${t.marca} ${t.modelo} ${t.ano}` : t.kind === "brand" ? `Pneus ${cap(t.brand)}` : SITE_GROUPS[t.slug].name;
  const slugName = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = t.kind === "size" ? `/pneu/${t.slug}` : t.kind === "car" ? `/carro/${t.slug}` : t.kind === "brand" ? `/marca/${t.slug}` : SITE_GROUPS[t.slug].path;
  const hasPrice = t.min > 0;
  const price = hasPrice ? brl(t.min) : "";
  const core = t.kind === "size" ? `pneu ${t.size.toLowerCase()}` : t.kind === "car" ? `pneu ${t.modelo.toLowerCase()} ${t.ano}` : t.kind === "brand" ? `pneu ${t.brand.toLowerCase()}` : SITE_GROUPS[t.slug].core;
  const sizeLoose = t.kind === "size" ? t.size.toLowerCase().replace(/[/ ]/g, " ").replace(/\s+/g, " ") : "";

  // ---- Google Ads (pesquisa) ----
  const keywords: { text: string; match: "Exact" | "Phrase" }[] = [];
  const push = (text: string, match: "Exact" | "Phrase") => keywords.push({ text: text.trim(), match });
  if (t.kind === "size") {
    for (const v of uniq([t.size.toLowerCase(), sizeLoose, t.size.toLowerCase().replace(" r", "r"), t.size.toLowerCase().replace("/", " ").replace(" r", " ")])) {
      push(`pneu ${v}`, "Exact"); push(`pneu ${v} preço`, "Exact"); push(`pneu ${v} promoção`, "Phrase"); push(`pneu ${v} mais barato`, "Phrase"); push(`${v}`, "Phrase");
    }
    for (const b of t.brands.slice(0, 4)) push(`pneu ${t.size.toLowerCase()} ${b.toLowerCase()}`, "Phrase");
    for (const c of t.cars.slice(0, 3)) push(`pneu ${c.toLowerCase()}`, "Phrase");
  } else if (t.kind === "car") {
    const m = `${t.modelo.toLowerCase()}`;
    push(`pneu ${m} ${t.ano}`, "Exact"); push(`pneu do ${m} ${t.ano}`, "Exact"); push(`medida pneu ${m} ${t.ano}`, "Exact"); push(`pneu ${m}`, "Phrase"); push(`qual pneu do ${m}`, "Phrase");
    push(`pneu ${t.marca.toLowerCase()} ${m}`, "Phrase"); push(`pneu ${t.size.toLowerCase()}`, "Phrase"); push(`preço pneu ${m}`, "Phrase");
  } else if (t.kind === "brand") {
    const b = t.brand.toLowerCase();
    push(`pneu ${b}`, "Exact"); push(`pneus ${b}`, "Exact"); push(`pneu ${b} preço`, "Exact"); push(`pneu ${b} promoção`, "Phrase"); push(`pneu ${b} mais barato`, "Phrase"); push(`${b} pneus`, "Phrase");
  } else if (t.slug === "geral") {
    for (const k of ["preço de pneu", "preço pneu", "pneu barato", "pneu mais barato", "comprar pneu", "comprar pneu online", "pneus online", "pneu para carro", "pneu de carro preço", "promoção de pneu", "pneu em promoção", "comparar preço de pneu", "comparador de pneus", "pneu aro 15 preço", "pneu aro 16 preço", "pneu aro 14 preço", "pneu aro 17 preço", "kit 4 pneus", "jogo de pneus preço"]) push(k, k.split(" ").length <= 3 ? "Exact" : "Phrase");
    for (const k of ["pneu preço", "pneus preço", "pneu promoção", "melhor preço pneu", "pneu custo benefício", "onde comprar pneu barato"]) push(k, "Phrase");
  } else if (t.slug === "medida") {
    for (const k of ["qual pneu do meu carro", "qual a medida do pneu do meu carro", "medida de pneu por carro", "medida do pneu", "tabela de medidas de pneus", "medida pneu original", "pneu original do carro", "qual pneu usar", "pneu de fábrica", "tamanho do pneu do meu carro", "numeração do pneu", "como saber a medida do pneu"]) push(k, "Phrase");
    for (const k of ["medida de pneu", "medidas de pneus", "qual pneu do meu carro"]) push(k, "Exact");
  } else {
    for (const k of ["calculadora de pneus", "calculadora pneu", "calculadora de medida de pneu", "pneu equivalente", "medida equivalente de pneu", "trocar aro do pneu", "trocar pneu aro 15 por 16", "pneu maior que o original", "diferença de diâmetro pneu", "conversor de pneu polegadas", "tabela de equivalência de pneus", "idade do pneu dot", "índice de carga pneu", "índice de velocidade pneu", "pressão dos pneus tabela"]) push(k, k.split(" ").length <= 3 ? "Exact" : "Phrase");
  }
  // Tema: ajusta palavras-chave
  if (theme === "medida") { for (const v of [core, sizeLoose].filter(Boolean)) { push(`qual ${v}`, "Phrase"); push(`medida ${v}`, "Phrase"); push(`${v} serve`, "Phrase"); } push("qual pneu do meu carro", "Phrase"); push("medida de pneu do carro", "Phrase"); }
  if (theme === "marca" && t.kind === "site") for (const b of ["pirelli", "michelin", "goodyear", "bridgestone", "continental", "dunlop"]) { push(`pneu ${b} preço`, "Phrase"); push(`pneu ${b} mais barato`, "Phrase"); }
  if (theme === "marca" && t.kind === "size") for (const b of t.brands.slice(0, 6)) { push(`pneu ${b.toLowerCase()} ${t.size.toLowerCase()}`, "Exact"); push(`${b.toLowerCase()} ${sizeLoose}`, "Phrase"); }
  if (theme === "troca") { push(`${core} frete gratis`, "Phrase"); push(`${core} entrega rapida`, "Phrase"); push(`trocar ${core}`, "Phrase"); push(`comprar ${core}`, "Phrase"); }
  const negatives = ["moto", "bicicleta", "caminhão", "trator", "usado", "recapagem", "remold", "montagem", "borracharia", "grátis", "vaga", "emprego", "curso", "fabrica", "atacado", "cnpj", "revenda"];

  const themed = theme === "medida" ? ["Qual pneu serve no seu carro", "Medida de fábrica por versão", "Confira antes de comprar"] : theme === "marca" ? [t.kind === "size" && t.brands[0] ? cut(`${cap(t.brands[0])} ${t.size}`, 30) : "Marcas premium", "Pirelli, Michelin, Goodyear", "Loja oficial, garantia"] : theme === "troca" ? ["Frete grátis em muitas lojas", "Entrega rápida", "Pneu careca? Troque hoje"] : [];
  const headlines = uniq([
    ...themed,
    cut(name, 30),
    hasPrice ? cut(`A partir de ${price} o pneu`, 30) : "Menor preço por pneu",
    "Compare preços por pneu",
    t.kind === "size" ? cut(`${t.offers} ofertas de ${t.size}`, 30) : t.kind === "car" ? cut(`Medida certa: ${t.size}`, 30) : t.kind === "brand" ? cut(`${t.models} modelos ${cap(t.brand)}`, 30) : cut(`${t.offers} ofertas em ${t.sizes} medidas`, 30),
    ...(t.kind === "site" ? (t.slug === "medida" ? ["Qual pneu do meu carro?", "Marca, modelo e ano: pronto", "Medida de fábrica por versão"] : t.slug === "ferramentas" ? ["Calculadora de pneus grátis", "Trocar aro sem erro", "Medida equivalente em segundos"] : ["Preço de pneu comparado", "Todas as marcas, todas as lojas", cut(`${t.brands} marcas comparadas`, 30)]) : []),
    "Preço de hoje, atualizado",
    "Frete grátis em muitas lojas",
    "Kit de 4 ou unidade",
    t.kind === "size" && t.brands[0] ? cut(`${cap(t.brands[0])}, ${cap(t.brands[1] || "e mais")}`, 30) : "Pirelli, Goodyear e mais",
    "Veja antes de comprar",
    "Custo por km, não só preço",
    "Compare e economize",
    t.kind === "car" ? cut(`${t.modelo} ${t.ano}: qual pneu`, 30) : "Qual pneu serve no carro",
    "Sem cadastro, sem pegadinha",
    hasPrice ? cut(`${price} por pneu hoje`, 30) : "Ofertas de hoje",
    "Pneu pro Meu Carro",
  ]).filter((h) => h.length <= 30).slice(0, 15);
  const descriptions = uniq([
    cut(t.kind === "site" ? (t.slug === "medida" ? "Escolha marca, modelo e ano e veja a medida de fábrica e o pneu mais barato de hoje." : t.slug === "ferramentas" ? "Compare duas medidas: diâmetro, velocímetro, tala e equivalentes dentro de ±3%. Grátis." : `Preço por pneu de ${t.offers} anúncios em ${t.sizes} medidas e ${t.brands} marcas, atualizado todo dia.`) : hasPrice ? `${name} a partir de ${price} por pneu. ${t.kind === "brand" ? "Todas as medidas" : `${t.offers} anúncios`} comparados hoje.` : `${name}: compare preços por pneu entre vendedores e marcas, atualizado todo dia.`, 90),
    cut("Preço por pneu, kit de 4, frete e histórico. Decida com números, não com propaganda.", 90),
    cut(t.kind === "car" ? `Medida original ${t.size} por versão, e as ofertas mais baratas para ela.` : "Compare marcas lado a lado e veja quanto cada uma custa em relação ao mercado.", 90),
    cut("Vendido por lojas parceiras. Você compra na loja; nós só comparamos.", 90),
  ]).filter((d) => d.length <= 90);
  const finalUrl = utmUrl(siteUrl, path, "google", slugName);
  const sitelinks = [
    { text: "Ofertas de hoje", url: utmUrl(siteUrl, "/", "google", slugName, "sitelink-home") },
    { text: "Comparar marcas", url: utmUrl(siteUrl, "/marcas", "google", slugName, "sitelink-marcas") },
    { text: "Todas as medidas", url: utmUrl(siteUrl, "/pneu", "google", slugName, "sitelink-medidas") },
    { text: "Como funciona", url: utmUrl(siteUrl, "/sobre", "google", slugName, "sitelink-sobre") },
  ];

  // CSV no formato do Google Ads Editor (uma linha por palavra-chave + uma linha por anúncio responsivo)
  const campaign = `PMC ${THEMES[theme].label.split(" ")[0]} - ${name}`;
  const adGroup = name;
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const header = ["Campaign", "Ad Group", "Keyword", "Match Type", "Final URL", ...headlines.map((_, i) => `Headline ${i + 1}`), ...descriptions.map((_, i) => `Description ${i + 1}`)];
  const kwRows = keywords.map((k) => [campaign, adGroup, k.text, k.match, "", ...headlines.map(() => ""), ...descriptions.map(() => "")]);
  const adRow = [campaign, adGroup, "", "", finalUrl, ...headlines, ...descriptions];
  const negRows = negatives.map((n) => [campaign, "", n, "Campaign Negative Broad", "", ...headlines.map(() => ""), ...descriptions.map(() => "")]);
  const csv = [header, ...kwRows, adRow, ...negRows].map((r) => r.map(esc).join(",")).join("\n");

  // Planilhas para "Ferramentas → Ações em massa → Uploads" do Google Ads (web). O upload web exige um
  // arquivo por entidade, com os cabeçalhos dos relatórios em inglês (aceitos em qualquer idioma de interface).
  // Campanha nasce pausada; local/idioma não entram aqui (confira nas configurações antes de ativar).
  const table = (rows: string[][]) => rows.map((r) => r.map(esc).join(",")).join("\n");
  const negList = "PMC negativas";
  const bulk = {
    campaigns: table([["Campaign", "Campaign state", "Campaign type", "Networks", "Budget", "Budget type", "Bid Strategy Type", "EU political ads"], [campaign, "Paused", "Search", "Google search", "10", "Daily", "Maximize clicks", "No"]]),
    adgroups: table([["Campaign", "Ad group", "Ad group state", "Max CPC", "Ad group type"], [campaign, adGroup, "Enabled", "1.50", "Standard"]]),
    keywords: table([["Campaign", "Ad group", "Keyword", "Match type", "Status"], ...keywords.map((k) => [campaign, adGroup, k.text, k.match, "Enabled"])]),
    negatives: table([["Negative keyword list", "Keyword", "Match type"], ...negatives.map((n) => [negList, n, "Broad"])]),
    negativesAssoc: table([["Campaign", "Negative keyword list"], [campaign, negList]]),
    ads: table([["Campaign", "Ad group", "Ad type", "Final URL", ...headlines.map((_, i) => `Headline ${i + 1}`), ...descriptions.map((_, i) => `Description ${i + 1}`), "Path 1", "Status"], [campaign, adGroup, "Responsive search ad", finalUrl, ...headlines, ...descriptions, t.kind === "size" ? "pneu" : t.kind === "car" ? "carro" : t.kind === "brand" ? "marca" : "precos", "Enabled"]]),
  };

  // ---- Meta (Instagram / Facebook) ----
  const metaUrl = utmUrl(siteUrl, path, "meta", slugName);
  const primary = [
    hasPrice ? `${name} a partir de ${price} por pneu. Comparamos ${t.kind === "brand" ? "centenas de" : t.offers} anúncios e mostramos o mais barato, com frete e histórico de preço. Sem cadastro.` : `${name}: veja o menor preço por pneu entre vendedores e marcas, atualizado todo dia. Sem cadastro.`,
    t.kind === "car" ? `Vai trocar o pneu do ${t.modelo} ${t.ano}? A medida original é ${t.size}. Veja quem vende mais barato hoje${hasPrice ? ` (a partir de ${price})` : ""}.` : `Preço de pneu muda toda semana. A gente acompanha e mostra se o de hoje está bom ou se vale esperar.`,
    `Kit de 4 ou unidade, a conta é a mesma: preço por pneu. Compare ${t.kind === "brand" ? cap(t.brand) + " com outras marcas" : "marcas lado a lado"} e decida com números.`,
  ];
  const meta = {
    url: metaUrl,
    primary,
    headline: uniq([cut(hasPrice ? `${name} a partir de ${price}` : name, 40), cut("Compare preços por pneu", 40), cut("Menor preço de hoje", 40)]),
    description: uniq([cut("Atualizado todo dia", 30), cut("Preço por pneu e frete", 30)]),
    cta: "Saiba mais",
    audiences: [
      t.kind === "car" ? `Interesses: ${t.marca} ${t.modelo}; donos de ${t.modelo} (interesse em "${t.marca}"), 25–55, Brasil` : "Interesses: pneus, manutenção automotiva, 25–55, Brasil",
      "Comportamento: compradores engajados; dispositivos Android (público do ML no celular)",
      "Remarketing: visitantes do site nos últimos 30 dias (instalar o Pixel do Meta primeiro)",
      "Lookalike 1% dos que clicaram em uma oferta (quando houver 100+ eventos)",
    ],
    creatives: [
      { label: "Feed 1080×1080", url: `/api/admin/creative?kind=${t.kind === "site" ? "size" : t.kind}&slug=${encodeURIComponent(t.kind === "site" ? "" : t.slug)}&format=square` },
      { label: "Stories/Reels 1080×1920", url: `/api/admin/creative?kind=${t.kind === "site" ? "size" : t.kind}&slug=${encodeURIComponent(t.kind === "site" ? "" : t.slug)}&format=story` },
    ],
  };

  const budget = {
    theme: THEMES[theme],
    google: `Tema "${THEMES[theme].label}": comece com R$ 15–25/dia, CPC máx. R$ ${THEMES[theme].cpc.toFixed(2).replace(".", ",")}, só Rede de Pesquisa (desligue Parceiros e Display). Meta de CTR > 5% em palavras exatas; pause palavras com 30+ cliques e 0 cliques em oferta.`,
    meta: `R$ 10–20/dia, objetivo Tráfego (link clicks) até ter 50 conversões/semana; depois Conversões com evento "clique em oferta". Troque o criativo a cada 7 dias.`,
    note: `Comissão média do ML em pneus ~3–5% sobre ~${hasPrice ? brl(t.min * 4) : "R$ 1.500"} por jogo = ~${hasPrice ? brl(t.min * 4 * 0.04) : "R$ 60"} por venda. Com conversão de 2% dos cliques, o CPC máximo que empata é ~${hasPrice ? brl(t.min * 4 * 0.04 * 0.02) : "R$ 1,20"}. Acima disso é prejuízo: trate como teste, não como escala.`,
  };

  return { name, campaign, adGroup, google: { keywords, negatives, headlines, descriptions, finalUrl, sitelinks, csv, bulk }, meta, budget };
}
