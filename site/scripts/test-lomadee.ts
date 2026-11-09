// Garante que opção sem estoque do Lomadee e preço lido de parcela/desconto não viram preço no site. `npm test`.
// Os cards da PneuStore abaixo são SINTÉTICOS (escritos a partir do que o parser já assumia do HTML da loja), não cópias da loja.
import { sellable, MIN_UNIT_PRICE, type LmProduct } from "../src/lib/lomadee";
import { pneustoreCard } from "../src/lib/storeCrawl";
let fail = 0;
const bad = (m: string) => { fail++; console.log("LOMADEE", m); };
const P = (over: Partial<LmProduct>): LmProduct => ({ id: "1", name: "Pneu 185/65 R15", available: true, options: [], ...over });
const opt = (available: boolean | undefined, price: number) => ({ available, seller: "Loja", pricing: [{ price }] });

// 1) sem opção disponível com preço: nada (antes caía na primeira opção, sem estoque, com o último preço)
if (sellable(P({ options: [opt(false, 289.9)] }), 1)) bad("opção indisponível não pode virar oferta");
if (sellable(P({ available: false, options: [opt(true, 289.9)] }), 1)) bad("produto indisponível não pode virar oferta");
if (sellable(P({ options: [] }), 1)) bad("sem opções não pode virar oferta");
if (sellable(P({ options: [opt(true, 0)] }), 1)) bad("preço zero não pode virar oferta");
// 2) escolhe a opção disponível mesmo que não seja a primeira
const o = sellable(P({ options: [opt(false, 100), opt(true, 289.9)] }), 1); if (!o || o.price !== 289.9) bad(`devia pegar a opção disponível: ${JSON.stringify(o)}`);
// 3) disponível não informado (undefined) conta como disponível
if (!sellable(P({ options: [opt(undefined, 289.9)] }), 1)) bad("available ausente deve valer como disponível");
// 4) centavos vs reais
const c = sellable(P({ options: [opt(true, 28990)] }), 1); if (!c || Math.abs(c.price - 289.9) > 0.001) bad(`28990 de 1 pneu devia ser R$ 289,90: ${c?.price}`);
const k = sellable(P({ options: [opt(true, 2400)] }), 4); if (!k || k.price !== 2400) bad(`kit de 4 de R$ 2400 (inteiro em reais) não pode virar R$ 24: ${k?.price}`);

// PneuStore: card em estoque, com parcela
const inStock = `/pneu-pirelli-cinturato-185-65-r15-12345" class="x"><img src="https://img/x.jpg"><h3>Pneu Pirelli 185/65 R15 Cinturato</h3><span>R$ 689,90</span><span>R$ 649,90</span><span>à vista</span><small>10x de R$ 68,99</small><span>Frete grátis</span><button>Comprar</button>`;
const a = pneustoreCard(inStock, true); if ("skip" in a || a.price !== 649.9 || !a.free) bad(`card em estoque: ${JSON.stringify(a)}`);
// sem estoque, texto explícito
const out1 = `/pneu-x-185-65-r15-222" class="x"><h3>Pneu X 185/65 R15</h3><span>Indisponível</span><small>10x de R$ 62,90</small>`;
const b = pneustoreCard(out1, true); if (!("skip" in b) || b.skip !== "indisponivel") bad(`indisponível por texto: ${JSON.stringify(b)}`);
// sem estoque sem texto: só parcela e "frete grátis acima de", sem botão
const out2 = `/pneu-x-185-65-r15-333" class="x"><h3>Pneu X 185/65 R15</h3><small>em 10x de R$ 62,90</small><small>Frete grátis acima de R$ 299,00</small>`;
const d = pneustoreCard(out2, true); if (!("skip" in d)) bad(`sem botão e só parcela devia descartar: ${JSON.stringify(d)}`);
// página sem botões em geral (layout novo): não derruba tudo, e parcela não vira preço
const noBtn = `/pneu-y-185-65-r15-444" class="x"><h3>Pneu Y 185/65 R15</h3><span>R$ 459,00</span><small>10x de R$ 45,90</small>`;
const e = pneustoreCard(noBtn, false); if ("skip" in e || e.price !== 459) bad(`layout sem botão: ${JSON.stringify(e)}`);
// só parcela e nada mais, mesmo com pageHasBuy=false: sem preço
const onlyInst = `/pneu-z-185-65-r15-555" class="x"><h3>Pneu Z 185/65 R15</h3><small>10x de R$ 62,90</small>`;
const f = pneustoreCard(onlyInst, false); if (!("skip" in f) || f.skip !== "sem-preco") bad(`só parcela devia ser sem-preco: ${JSON.stringify(f)}`);
// Card REAL da PneuStore (item 16000482 sem estoque, colado do /api/admin/store-probe em 09/11/2026): sem preço, texto "Poxa, o produto está sem estoque :(", sem Comprar.
const real = `/pneu-cooper-by-goodyear-aro-18-discoverer-stt-pro-275-70r18-125-122p-16000482"><div class="w-full h-full"><div class="flex gap-[14px] flex-col justify-center w-[50%]"><h3 class="text-[18px] leading-[140%]">Pneu Cooper by Goodyear Aro 18 Discoverer STT Pro 275/70R18 125/122P</h3><p class="!mr-3 text-[12px]">ID: <!-- -->16000482</p><div class="!text-neutralTextSecondary">Poxa, o produto está sem estoque :(</div></div></div>`;
const r = pneustoreCard(real, true); if (!("skip" in r) || r.skip !== "indisponivel") bad(`card real sem estoque: ${JSON.stringify(r)}`);
if (MIN_UNIT_PRICE !== 90) bad("piso de preço mudou; revisar purgeStaleItems (usa 90 em SQL)");
if (fail) { console.log(`FALHAS: ${fail}`); process.exit(1); }
console.log("ok: Lomadee (opção sem estoque, centavos x reais) e cards da PneuStore (indisponível, parcela, desconto)");
