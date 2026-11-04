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
    text: "Anúncio de kit, anúncio de 1, frete grátis ou não: convertemos tudo para preço por pneu e mostramos o histórico, para você saber se hoje está bom.",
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
  const rows = [{ l: "Kit 4 pneus", p: 1196, q: 4 }, { l: "1 pneu", p: 329, q: 1 }, { l: "Kit 2 pneus", p: 698, q: 2 }];
  const units = rows.map((r) => r.p / r.q);
  const min = Math.min(...units), max = Math.max(...units);
  return (
    <div className="hw-demo hw-bars">
      <div className="hw-bar" style={{ fontSize: 11, opacity: 0.7 }}><span>anúncio</span><span>preço por pneu (barra menor = mais barato)</span><span style={{ textAlign: "right" }}>por pneu</span></div>
      {rows.map((r, k) => (
        <div key={r.l} className={`hw-bar ${units[k] === min ? "best" : ""}`}>
          <span className="hw-lbl">{r.l} <small>R$ {r.p.toLocaleString("pt-BR")}</small></span>
          <span className="hw-track"><span className="hw-fill" style={{ width: `${(units[k] / max) * 100}%` }} /></span>
          <b>R$ {Math.round(units[k])}<small>{units[k] === min ? " menor" : ""}</small></b>
        </div>
      ))}
      <p className="hw-note">O kit de 4 por R$ 1.196 sai mais barato por pneu que a unidade de R$ 329.</p>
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
    </section>
  );
}
