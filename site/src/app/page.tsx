import Link from "next/link";
import VehiclePicker from "@/components/VehiclePicker";
import { allSizes, brands, loadVehicles, pickerIndex } from "@/lib/vehicles";

export default function Home() {
  const index = pickerIndex();
  const sizes = allSizes();
  const popular = ["175-70-r14", "185-65-r15", "185-60-r15", "195-55-r16", "205-55-r16", "205-60-r16", "215-60-r17", "265-65-r17"]
    .map((s) => sizes.find((x) => x.slug === s))
    .filter(Boolean) as typeof sizes;
  const nVeic = loadVehicles().length;

  return (
    <>
      <section className="hero band">
        <div className="inner">
          <h1>Qual pneu serve no seu carro, e qual compensa comprar</h1>
          <p className="lead">Informe o carro e receba a medida original de fábrica. Em seguida, compare preços entre lojas levando em conta a etiqueta Inmetro (consumo e frenagem na chuva) e o custo real por quilômetro.</p>
          <VehiclePicker index={index} />
          <p className="muted" style={{ color: "var(--ink-muted)" }}>{brands().length} marcas · {nVeic} versões · {sizes.length} medidas cadastradas</p>
        </div>
      </section>
      <main>
        <div className="inner">
          <section>
            <h2>Medidas mais procuradas</h2>
            <div className="chips">{popular.map((s) => <Link key={s.slug} className="chip" href={`/pneu/${s.slug}`}>{s.canonical}</Link>)}</div>
            <p className="muted" style={{ marginTop: 12 }}><Link href="/pneu">Ver todas as {sizes.length} medidas</Link></p>
          </section>
          <section className="grid3">
            <div className="card"><h3>1. A medida certa</h3><p>Cruzamos marca, modelo, ano e versão com a medida homologada pelo fabricante. Mostramos o grau de confiança de cada linha e pedimos que você confira na lateral do pneu atual.</p></div>
            <div className="card"><h3>2. A etiqueta Inmetro</h3><p>Todo pneu vendido no Brasil tem nota de A a G para resistência ao rolamento (consumo) e aderência no molhado (frenagem), além do ruído em dB. Poucas lojas mostram isso ao lado do preço. Nós mostramos.</p></div>
            <div className="card"><h3>3. O custo por km</h3><p>Preço de etiqueta engana. Um pneu barato com rolamento E pode custar centenas de reais a mais por ano em combustível. Calculamos o custo real para a sua quilometragem.</p></div>
          </section>
          <section className="soon">
            <h3>Comparação de preços em lojas parceiras: em breve</h3>
            <p className="muted" style={{ margin: 0 }}>Estamos integrando os catálogos de lojas como Mercado Livre e PneuStore. Enquanto isso, as páginas de medida e de veículo já ajudam a escolher.</p>
          </section>
        </div>
      </main>
    </>
  );
}
