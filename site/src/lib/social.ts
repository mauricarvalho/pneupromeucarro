// Fila de posts para redes sociais (X, Instagram). Fase 1: o site gera texto e imagem; a publicação é manual.
// Decisão: o texto de "preço" NÃO é guardado, é calculado na hora de abrir a página com o preço atual. Assim nunca
// copiamos um preço velho, e a imagem (que também lê o preço atual) sempre bate com a legenda.

export type Tip = { id: number; title: string; pts: string[]; x: string };

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Dicas fixas, escritas uma vez. Só afirmações estáveis (nada que dependa de preço ou de data). */
export const TIPS: Tip[] = [
  { id: 0, title: "Como ler a medida do pneu", pts: ["185 = largura em mm", "65 = altura do perfil, em % da largura", "R15 = diâmetro do aro em polegadas"], x: "Como ler a medida 185/65 R15: 185 é a largura em mm, 65 é a altura do perfil (% da largura) e R15 é o diâmetro do aro em polegadas." },
  { id: 1, title: "Data de fabricação do pneu", pts: ["Procure o código DOT no costado", "Os 4 últimos números são a data", "2523 = semana 25 de 2023"], x: "A data do pneu está no código DOT, no costado. Os 4 últimos números são semana e ano: 2523 quer dizer semana 25 de 2023. Pneu parado muito tempo no estoque envelhece." },
  { id: 2, title: "Calibragem: confira a frio", pts: ["Com o pneu frio, antes de rodar", "A pressão certa está na etiqueta da porta", "Confira pelo menos 1 vez por mês"], x: "Calibre o pneu com ele frio, antes de rodar. A pressão certa está na etiqueta da coluna da porta ou no manual. Confira pelo menos 1 vez por mês, e o estepe também." },
  { id: 3, title: "Sulco mínimo do pneu", pts: ["No Brasil o mínimo legal é 1,6 mm", "Procure o TWI, a marca nos sulcos", "Sulco baixo aumenta o risco na chuva"], x: "O sulco mínimo legal no Brasil é 1,6 mm. Procure o indicador TWI nos sulcos: quando a banda de rodagem chega nele, é hora de trocar. Sulco baixo piora muito a frenagem na chuva." },
  { id: 4, title: "Índice de carga", pts: ["É o número depois do aro: 88, 91, 94", "88 suporta 560 kg por pneu", "Nunca escolha um índice menor que o do manual"], x: "O índice de carga vem depois do aro. 88 suporta 560 kg por pneu, 91 suporta 615 kg e 94 suporta 670 kg. Nunca escolha um índice menor que o indicado no manual do carro." },
  { id: 5, title: "Índice de velocidade", pts: ["T = até 190 km/h", "H = até 210 km/h", "V = até 240 km/h"], x: "A letra no fim da medida é o índice de velocidade: T aguenta até 190 km/h, H até 210 km/h e V até 240 km/h. Mantenha pelo menos o índice que o fabricante do carro indica." },
  { id: 6, title: "Kit de 4: compare por pneu", pts: ["Muitos anúncios vendem o kit com 4", "Divida o preço total pelo número de pneus", "Só assim a comparação é justa"], x: "Muito anúncio vende kit com 4 pneus. Para comparar de verdade, divida o preço total pelo número de pneus: só o preço por pneu mostra qual oferta é mais barata." },
  { id: 7, title: "Alinhamento e balanceamento", pts: ["Volante vibrando em alta velocidade", "Carro puxando para um lado", "Pneu gastando mais de um lado só"], x: "Volante vibrando em velocidade, carro puxando para um lado ou desgaste maior em um lado só são sinais de que o pneu pede alinhamento ou balanceamento. Vale revisar sempre que trocar os pneus." },
  { id: 8, title: "Rodízio dos pneus", pts: ["Distribui o desgaste entre os 4 pneus", "Costuma ser feito a cada 10 mil km", "Confira o intervalo no manual do carro"], x: "O rodízio distribui o desgaste entre os 4 pneus e prolonga a vida do jogo. O intervalo costuma ser de cerca de 10 mil km, mas confira o que o manual do seu carro recomenda." },
  { id: 9, title: "Pneu novo ou remoldado?", pts: ["Remoldado e recauchutado não são novos", "O anúncio precisa dizer que o pneu é novo", "Desconfie de preço muito abaixo do normal"], x: "Pneu remoldado ou recauchutado não é pneu novo, e o preço baixo costuma vir daí. Antes de comprar, confirme no anúncio que o pneu é novo, e desconfie de preço muito abaixo do normal." },
  { id: 10, title: "Quando trocar por idade", pts: ["Pneu envelhece mesmo sem rodar", "Inspecione com 5 anos de uso", "Muitos fabricantes indicam 10 anos no máximo"], x: "Pneu envelhece mesmo sem rodar, porque a borracha resseca. Vale inspecionar a partir de 5 anos, e muitos fabricantes recomendam trocar com no máximo 10 anos, qualquer que seja o sulco." },
  { id: 11, title: "Dois pneus novos: onde colocar", pts: ["Trocou só 2? Os novos vão atrás", "Mantém a aderência do eixo traseiro", "É a recomendação comum dos fabricantes"], x: "Trocou só 2 pneus? A recomendação comum dos fabricantes é montar os novos no eixo traseiro, para manter a aderência atrás e evitar que o carro derrape de traseira em piso molhado." },
];

export const HASHTAGS = "#pneu #pneus #carro #manutencaoautomotiva #dicasautomotivas";

export type SocialRow = { id: number; kind: "preco" | "dica"; ref: string; status: string; created_at: string };
export type Built = {
  id: number; kind: "preco" | "dica"; status: string; created_at: string; title: string;
  /** Texto para o X (até 280 caracteres, sem link: link custa 13x mais na API e em post manual o perfil já leva ao site). */
  x: string; xWithLink: string; ig: string;
  /** Rotas do próprio site que geram a imagem. */
  square: string; story: string;
  /** Preço usado, para avisar quando o anúncio some ou muda. */
  price?: number; offers?: number; missing?: boolean;
};

export const slugOf = (size: string) => size.replace(/[\/ ]+/g, "-").toLowerCase();

/** Monta o texto de um rascunho com os dados de hoje. `prices` vem de minPriceBySize(). */
export function buildPost(row: SocialRow, prices: Record<string, { price: number; n: number }>, site: string): Built {
  const base = { id: row.id, kind: row.kind, status: row.status, created_at: row.created_at };
  if (row.kind === "dica") {
    const tip = TIPS[Number(row.ref)] || TIPS[0];
    return { ...base, title: tip.title, x: tip.x, xWithLink: `${tip.x} ${site}`, ig: `${tip.title}\n\n${tip.pts.map((p) => `• ${p}`).join("\n")}\n\nSalve para consultar na hora de comprar. Link na bio.\n\n${HASHTAGS}`, square: `/api/admin/creative?kind=tip&slug=${tip.id}`, story: `/api/admin/creative?kind=tip&slug=${tip.id}&format=story` };
  }
  const size = row.ref; const p = prices[size]; const slug = slugOf(size);
  const imgs = { square: `/api/admin/creative?kind=size&slug=${slug}`, story: `/api/admin/creative?kind=size&slug=${slug}&format=story` };
  if (!p || !p.price) return { ...base, title: `Preço do pneu ${size}`, x: "", xWithLink: "", ig: "", ...imgs, missing: true };
  const x = `Menor preço que encontramos hoje para pneu ${size}: ${brl(p.price)} por pneu, comparando ${p.n} ofertas. O preço muda todo dia, confira antes de comprar. Link no perfil.`;
  const ig = `Pneu ${size}: a partir de ${brl(p.price)} por pneu hoje.\n\nComparamos ${p.n} ofertas das maiores lojas. O preço muda todo dia, então confira antes de comprar.\n\nLink na bio.\n\n${HASHTAGS}`;
  return { ...base, title: `Preço do pneu ${size}`, x, xWithLink: `${x.replace(" Link no perfil.", "")} ${site}/pneu/${slug}`, ig, ...imgs, price: p.price, offers: p.n };
}

/** Escolhe o que gerar a seguir: alterna preço e dica; no preço, a medida com mais ofertas que não saiu nos últimos 30 dias. */
export function pickNext(last: { kind: string; ref: string }[], prices: Record<string, { price: number; n: number }>): { kind: "preco" | "dica"; ref: string } {
  const lastKind = last[0]?.kind;
  const wantPrice = lastKind !== "preco";
  if (wantPrice) {
    const used = new Set(last.filter((r) => r.kind === "preco").map((r) => r.ref));
    const size = Object.entries(prices).filter(([s, v]) => v.price > 0 && v.n >= 3 && !used.has(s)).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))[0]?.[0];
    if (size) return { kind: "preco", ref: size };
  }
  const usedTips = last.filter((r) => r.kind === "dica").map((r) => Number(r.ref));
  const recent = new Set(usedTips.slice(0, TIPS.length - 1));
  const tip = TIPS.find((t) => !recent.has(t.id)) || TIPS[0];
  return { kind: "dica", ref: String(tip.id) };
}
