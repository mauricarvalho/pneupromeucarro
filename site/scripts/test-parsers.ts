// Regressão dos parsers de anúncio (medida, quantidade, modelo) com títulos no formato real do Mercado Livre.
// Cada caso que já errou em produção entra aqui. Roda antes do build: falhou, não publica.
import { parseTireSize, kitQuantity } from "../src/lib/tireSize";
import { canonicalModel } from "../src/lib/models";

type Case = [title: string, size: string, qty: number, brand?: string, model?: string];
const CASES: Case[] = [
  // --- unidade ---
  ["Pneu 185/65r15 Pirelli Cinturato P1 88h", "185/65 R15", 1, "PIRELLI", "Cinturato P1"],
  ["Pneu Aro 15 185/65 R15 Goodyear Assurance Maxlife 88t", "185/65 R15", 1, "GOODYEAR", "Assurance MaxLife"],
  ["Pneu 175/70r14 84t Bridgestone Ecopia Ep150", "175/70 R14", 1, "BRIDGESTONE", "Ecopia EP150"],
  ["Pneu 205/55 R16 91v Continental Powercontact 2 Original", "205/55 R16", 1, "CONTINENTAL", "PowerContact 2"],
  ["Pneu Michelin Primacy 4 195/55 R16 87v - Original Vw Polo", "195/55 R16", 1, "MICHELIN", "Primacy 4"],
  ["Pneu 215/65r16 98h Hankook Dynapro Hp2 Ra33 Suv", "215/65 R16", 1, "HANKOOK", "Dynapro HP2"],
  ["Pneu Pirelli Scorpion Atr 265/65r17 112t Hilux Sw4 Ranger", "265/65 R17", 1, "PIRELLI", "Scorpion ATR"],
  ["Pneu 175/65 R14 82t Xbri Fastway F1 Promoção", "175/65 R14", 1, "XBRI"],
  ["Pneu 185/60r15 88h Westlake Zupereco Z-107 Xl", "185/60 R15", 1, "WESTLAKE"],
  ["Pneu Remold 175/70 R13 Gw Original Inmetro", "175/70 R13", 1],
  ["Pneu 225/45 R17 94w Xl Dunlop Sp Sport Maxx 050+", "225/45 R17", 1, "DUNLOP"],
  ["Pneu P205/60r16 Firestone F-600 92h", "205/60 R16", 1, "FIRESTONE"],
  ["Pneu 205/60 R 16 92H Goodyear EfficientGrip Performance", "205/60 R16", 1, "GOODYEAR", "EfficientGrip Performance"],
  ["Pneu 175/70R14 88T XL Kelly Edge Touring Goodyear", "175/70 R14", 1],
  ["Pneu Lt 245/70 R16 Bfgoodrich All Terrain T/a Ko2 113/110s", "245/70 R16", 1, "BFGOODRICH"],
  ["Pneu 195/65r15 91h Itaro It201 ( Unidade )", "195/65 R15", 1, "ITARO"],
  ["Pneu 185/65 R15 Bridgestone Ecopia EP150 88H 1 Unidade", "185/65 R15", 1, "BRIDGESTONE", "Ecopia EP150"],
  // --- kits ---
  ["Kit 4 Pneus 175/70r14 Goodyear Assurance Maxlife 84t", "175/70 R14", 4, "GOODYEAR"],
  ["Kit 2 Pneus 185/65 R15 88h Pirelli P1 Cinturato", "185/65 R15", 2, "PIRELLI", "Cinturato P1"],
  ["Jogo 4 Pneus 205/55r16 91v Continental Contipowercontact 2", "205/55 R16", 4, "CONTINENTAL", "PowerContact 2"],
  ["4 Pneus 175/65 R14 82t Bridgestone Ecopia Ep150 Kit", "175/65 R14", 4, "BRIDGESTONE"],
  ["Combo De 4 Pneus 195/55 R15 85h Firestone F-700", "195/55 R15", 4, "FIRESTONE"],
  ["Pneu 185/60r15 88h Xbri Fastway F1 - Par", "185/60 R15", 2, "XBRI"],
  ["Kit C/ 2 Pneus 165/70 R13 79t Westlake Rp18", "165/70 R13", 2, "WESTLAKE"],
  ["Jg 4 Pneus Aro 16 205/60r16 92h Hankook Kinergy Eco2 K435", "205/60 R16", 4, "HANKOOK"],
  ["Pneu 215/55r17 94v Michelin Primacy 4 Kit 4 Unidades", "215/55 R17", 4, "MICHELIN", "Primacy 4"],
  ["Pneu 175/70 R14 84t Itaro It201 X4", "175/70 R14", 4, "ITARO"],
  ["Jogo De Pneus 185/70 R14 88t Goodyear Direction Touring", "185/70 R14", 4, "GOODYEAR"],
  ["Kit 4 Pneus 225/65r17 102h Pirelli Scorpion Verde All Season", "225/65 R17", 4, "PIRELLI", "Scorpion Verde All Season"],
  ["2 Unidades Pneu 195/60 R16 89h Dunlop Sp Touring R1", "195/60 R16", 2, "DUNLOP"],
  ["Pneu 205/65 R16 95h Toyo Proxes Cf2 Suv Kit 4 Pcs", "205/65 R16", 4, "TOYO"],
  // --- armadilhas: números que não são quantidade ---
  ["Pneu 175/65 R14 82t Pirelli P4 Cinturato 2 Ou 4 Parcelas Sem Juros", "175/65 R14", 1, "PIRELLI"],
  ["Pneu 185/65r15 88h Goodyear Kelly Edge Touring Kit Nao", "185/65 R15", 1, "GOODYEAR"],
  ["Pneu 205/55 R16 Continental Powercontact 2 91v Para Civic 2019", "205/55 R16", 1, "CONTINENTAL"],
  ["Pneu 195/55 R16 87v Pirelli P7 Cinturato Hb20 2020", "195/55 R16", 1, "PIRELLI"],
  ["Pneu 175/70r13 82t Xbri Premium F1 Palio Uno Gol 2 Portas", "175/70 R13", 1, "XBRI"],
  // --- medidas estranhas ---
  ["Pneu 31x10.5 R15 Bfgoodrich Mud Terrain Km3", "", 1], // polegadas: fora do escopo, não pode casar errado
  ["Pneu 165/80 R13 83t Goodyear Direction Touring", "165/80 R13", 1, "GOODYEAR"],
  ["Pneu 275/40 R20 106y Xl Pirelli P Zero", "275/40 R20", 1, "PIRELLI"],
  ["Pneu 225/50R17 98V XL Continental ContiSportContact 5 Run Flat", "225/50 R17", 1, "CONTINENTAL"],
];

let fail = 0;
for (const [title, size, qty, brand, model] of CASES) {
  const s = parseTireSize(title);
  if ((s?.canonical || "") !== size) { fail++; console.log(`SIZE  ${JSON.stringify(title)} → ${s?.canonical || "null"} (esperado ${size || "null"})`); }
  const q = kitQuantity(title);
  if (q !== qty) { fail++; console.log(`QTY   ${JSON.stringify(title)} → ${q} (esperado ${qty})`); }
  if (model) {
    const m = canonicalModel(brand, title);
    if (m.model !== model || !m.known) { fail++; console.log(`MODEL ${JSON.stringify(title)} → ${m.model}${m.known ? "" : " (não reconhecido)"} (esperado ${model})`); }
  }
}
if (fail) { console.log(`FALHAS: ${fail} em ${CASES.length} títulos`); process.exit(1); }
console.log(`ok: parsers (${CASES.length} títulos: medida, quantidade, modelo)`);
