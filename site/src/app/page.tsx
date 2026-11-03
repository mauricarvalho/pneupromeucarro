import Link from "next/link";
import VehiclePicker from "@/components/VehiclePicker";
import Sidewall from "@/components/Sidewall";
import InmetroLabel from "@/components/InmetroLabel";
import CostCalculator from "@/components/CostCalculator";
import { allSizes, brands, loadVehicles, pickerIndex } from "@/lib/vehicles";
import { parseTireSize } from "@/lib/tireSize";

export default function Home() {
  const index = pickerIndex();
  const sizes = allSizes();
  const popular = ["175-70-r14", "185-65-r15", "185-60-r15", "195-55-r16", "205-55-r16", "205-60-r16", "215-60-r17", "265-65-r17"]
    .map((s) => sizes.find((x) => x.slug === s))
    .filter(Boolean) as typeof sizes;
  const sample = parseTireSize("185/65 R15")!;

  return (
    <>
      <section className="hero">
        <div className="inner">
          <h1>Qual pneu serve no seu carro, e qual compensa comprar</h1>
          <p className="lead">Escolha o carro e receba a medida original de fábrica. Depois compare pneus pelo que importa: frenagem na chuva, consumo de combustível e custo por quilômetro, não só o preço da etiqueta.</p>
          <VehiclePicker index={index} />
          <p className="stat">{brands().length} marcas, {loadVehicles().length} versões, {sizes.length} medidas na base.</p>
        </div>
      </section>
      <main>
        <div className="inner">
          <section className="two">
            <div>
              <h2>Como ler a medida gravada no pneu</h2>
              <p>Está na lateral do pneu que já está no carro. Os quatro blocos dizem tudo o que você precisa para comprar o mesmo tamanho.</p>
              <Sidewall size={sample} />
            </div>
            <div>
              <h2>Medidas mais procuradas</h2>
              <div className="chips">{popular.map((s) => <Link key={s.slug} className="chip" href={`/pneu/${s.slug}`}>{s.canonical}</Link>)}</div>
              <p className="muted" style={{ marginTop: 14 }}><Link href="/pneu">Todas as {sizes.length} medidas, por aro</Link></p>
            </div>
          </section>

          <CostCalculator width={185} rim={15} defaultCons={13} sizeLabel="185/65 R15 (exemplo: Onix, HB20)" />

          <section className="two">
            <div>
              <h2>A etiqueta que as lojas escondem</h2>
              <p>Todo pneu vendido no Brasil traz a etiqueta do Inmetro com três notas. A maioria das lojas mostra só o preço; nós colocamos a etiqueta ao lado dele.</p>
              <div className="guide">
                <InmetroLabel title="Aderência no molhado" active="B" />
                <InmetroLabel title="Resistência ao rolamento" active="C" />
              </div>
              <p className="muted" style={{ marginTop: 12 }}>Molhado: A freia em menos metros na chuva. Rolamento: A gasta menos combustível, a diferença até G chega a ~7%. O ruído externo vem em decibéis: quanto menor, mais silencioso.</p>
            </div>
            <div className="guide">
              <article><h3>1. A medida certa</h3><p>Cruzamos marca, modelo, ano e versão com a medida homologada pelo fabricante e dizemos o grau de confiança de cada linha.</p></article>
              <article><h3>2. A comparação honesta</h3><p>Preço com frete, etiqueta Inmetro e avaliações, com pesos que você escolhe pelo seu uso: cidade, chuva, estrada ou menor preço.</p></article>
              <article><h3>3. O custo por km</h3><p>Durabilidade e combustível entram na conta. Um pneu 30% mais barato pode custar mais ao fim de três anos.</p></article>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
