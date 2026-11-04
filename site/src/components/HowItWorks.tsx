"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

/** Passo a passo interativo da home: 3 etapas com ícone, demonstração animada e o que o usuário ganha em cada uma.
 *  Avança sozinho a cada 5 s até o primeiro clique; depois obedece ao clique. */
const STEPS = [
  {
    n: 1, title: "Diga qual é o seu carro", short: "Achamos a medida de fábrica",
    text: "Digite marca, modelo e ano. Mostramos a medida homologada por versão e o grau de confiança — sem precisar deitar no chão para ler o pneu.",
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 018.4 5h7.2a2 2 0 011.9 1.5L19 11m-14 0h14v6H5zm2 6v2m10-2v2M7.5 14h.01M16.5 14h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    demo: <Demo1 />,
  },
  {
    n: 2, title: "Compare pelo preço por pneu", short: "Kit de 4 ou unidade, mesma conta",
    text: "Tudo vira preço por pneu (kit de 4, kit de 2 ou unidade). Marque até três e compare lado a lado: preço de hoje, menor dos últimos 30 dias, tendência e frete.",
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="18" cy="15" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>,
    demo: <Demo2 />,
  },
  {
    n: 3, title: "Compre na loja, sem cadastro", short: "Você fecha no Mercado Livre ou na loja",
    text: "O botão leva direto ao anúncio na loja. Não pedimos e-mail, não intermediamos o pagamento. Ganhamos uma comissão da loja; o seu preço não muda.",
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h2l2 11h10l2-7H7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="9.5" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>,
    demo: <Demo3 />,
  },
];

function Demo1() {
  const full = "Onix 2020";
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x >= full.length + 8 ? 0 : x + 1)), 160); return () => clearInterval(t); }, []);
  const typed = full.slice(0, Math.min(i, full.length));
  const done = i >= full.length + 2;
  return (
    <div className="hw-demo">
      <div className="hw-search"><span className="hw-lupa" />{typed}<span className="hw-caret" /></div>
      <div className={`hw-result ${done ? "on" : ""}`}><span className="hw-car">Chevrolet Onix 2020 · LT, LTZ, Premier</span><span className="hw-size">185/65 R15</span><span className="hw-conf">confiança alta</span></div>
    </div>
  );
}
function Demo2() {
  const cols = [
    { brand: "Pirelli", model: "Cinturato P1", unit: 329, kit: 1316, min30: 319, trend: "+R$ 10", frete: true },
    { brand: "Goodyear", model: "Assurance", unit: 299, kit: 1196, min30: 299, trend: "é hoje", frete: true, best: true },
    { brand: "Xbri", model: "Fastway F1", unit: 309, kit: 1236, min30: 289, trend: "+R$ 20", frete: false },
  ];
  const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
  return (
    <div className="hw-demo hw-cmp">
      <div className="hw-cmp-grid">
        <span />{cols.map((c) => <span key={c.model} className="hw-cmp-head"><b>{c.brand}</b><small>{c.model}</small></span>)}
        <span className="hw-cmp-lbl">por pneu</span>{cols.map((c) => <span key={c.model} className={`hw-cmp-cell${c.best ? " best" : ""}`}><b>{brl(c.unit)}</b></span>)}
        <span className="hw-cmp-lbl">jogo de 4</span>{cols.map((c) => <span key={c.model} className="hw-cmp-cell">{brl(c.kit)}</span>)}
        <span className="hw-cmp-lbl">mín. 30 dias</span>{cols.map((c) => <span key={c.model} className="hw-cmp-cell">{brl(c.min30)} <small>({c.trend})</small></span>)}
        <span className="hw-cmp-lbl">frete</span>{cols.map((c) => <span key={c.model} className="hw-cmp-cell">{c.frete ? "grátis" : "a calcular"}</span>)}
      </div>
      <p className="hw-note">Marque até 3 na lista de ofertas e veja lado a lado. Aqui a <b>Goodyear</b> é a mais barata por pneu e está no menor preço dos últimos 30 dias: bom dia para comprar.</p>
    </div>
  );
}
function Demo3() {
  return (
    <div className="hw-demo hw-buy">
      <div className="hw-offer"><span className="hw-thumb" /><span><b>Pirelli Cinturato P1</b><small>Loja Oficial · frete grátis</small></span><b className="hw-price">R$ 299</b></div>
      <span className="hw-cta">Ver na loja →</span>
      <ul className="hw-checks"><li>sem cadastro</li><li>sem intermediário no pagamento</li><li>preço igual ao da loja</li></ul>
    </div>
  );
}

export default function HowItWorks() {
  const [i, setI] = useState(0);
  const [manual, setManual] = useState(false);
  useEffect(() => { if (manual) return; const t = setInterval(() => setI((x) => (x + 1) % STEPS.length), 5000); return () => clearInterval(t); }, [manual]);
  const s = STEPS[i];
  return (
    <section className="hw" aria-label="Como usar o site">
      <div className="sec-head"><h2>Como funciona, em 3 passos</h2><Link href="/sobre">saiba mais</Link></div>
      <div className="hw-grid">
        <ol className="hw-steps">
          {STEPS.map((st, k) => (
            <li key={st.n} className={k === i ? "on" : ""}>
              <button type="button" onClick={() => { setI(k); setManual(true); }} aria-current={k === i ? "step" : undefined}>
                <span className="hw-ico">{st.icon}</span>
                <span className="hw-txt"><b>{st.n}. {st.title}</b><small>{st.short}</small></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="hw-panel" key={s.n}>
          <p className="hw-desc">{s.text}</p>
          {s.demo}
          <div className="hw-dots">{STEPS.map((_, k) => <button key={k} type="button" className={k === i ? "on" : ""} aria-label={`passo ${k + 1}`} onClick={() => { setI(k); setManual(true); }} />)}</div>
        </div>
      </div>
      <ul className="hw-tools" aria-label="Ferramentas">
        {TOOLS.map((t) => <li key={t.href}><Link href={t.href}><span className="hw-tico">{t.icon}</span><span><b>{t.t}</b><small>{t.d}</small></span></Link></li>)}
      </ul>
    </section>
  );
}

const I = (d: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const TOOLS = [
  { href: "/calculadora", t: "Calculadora de medidas", d: "diâmetro, velocímetro, equivalentes", icon: I("M4 4h16v16H4zM8 8h8M8 12h8M8 16h5") },
  { href: "/trocar-aro/185-65-r15", t: "Trocar de aro", d: "15 → 16 ou 17 sem erro", icon: I("M12 3a9 9 0 110 18 9 9 0 010-18zm0 5a4 4 0 110 8 4 4 0 010-8z") },
  { href: "/idade-do-pneu", t: "Idade do pneu (DOT)", d: "semana e ano de fabricação", icon: I("M12 3a9 9 0 110 18 9 9 0 010-18zm0 4v5l3 2") },
  { href: "/indice-carga-velocidade", t: "Índice de carga", d: "88H = 560 kg · 210 km/h", icon: I("M3 12h3l3-7 4 14 3-7h5") },
  { href: "/pressao-dos-pneus", t: "Pressão certa", d: "etiqueta, carga, psi/bar", icon: I("M4 14a8 8 0 0116 0M12 14l4-4M12 14h.01") },
  { href: "/conversor-polegadas", t: "Polegadas ↔ métrico", d: "31x10.5 R15 = 265/75 R15", icon: I("M3 7h18M3 17h18M7 7v3M12 7v5M17 7v3M7 17v-3M12 17v-5M17 17v-3") },
];
