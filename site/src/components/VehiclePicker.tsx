"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Index = Record<string, Record<string, { nome: string; anos: [number, number] }>>;

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function VehiclePicker({ index, initial, compact }: { index: Index; initial?: { marca?: string; modelo?: string; ano?: string }; compact?: boolean }) {
  const router = useRouter();
  const marcas = Object.keys(index);
  // Sem carro inicial, começa vazio: o usuário escolhe a marca em vez de ganhar "Chevrolet" por padrão.
  const [marca, setMarca] = useState(initial?.marca && index[initial.marca] ? initial.marca : "");
  const modelos = useMemo(() => Object.entries(index[marca] || {}), [index, marca]);
  const [modelo, setModelo] = useState(initial?.modelo && index[marca]?.[initial.modelo] ? initial.modelo : "");
  const anos = useMemo(() => {
    const e = index[marca]?.[modelo];
    if (!e) return [] as number[];
    const out: number[] = [];
    for (let y = e.anos[1]; y >= e.anos[0]; y--) out.push(y);
    return out;
  }, [index, marca, modelo]);
  const [ano, setAno] = useState<number | "">(initial?.ano ? Number(initial.ano) : "");

  function onMarca(m: string) {
    setMarca(m);
    setModelo("");
    setAno("");
  }
  function onModelo(mo: string) {
    setModelo(mo);
    setAno(index[marca][mo].anos[1]);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!marca || !modelo || !ano) return;
    router.push(`/carro/${slugify(marca)}/${modelo}/${ano}`);
  }

  return (
    <form className={compact ? "picker compact" : "picker"} onSubmit={submit}>
      <div className="field"><label htmlFor="marca">Marca</label>
        <select id="marca" value={marca} onChange={(e) => onMarca(e.target.value)} required><option value="" disabled>Marca</option>{marcas.map((m) => <option key={m}>{m}</option>)}</select></div>
      <div className="field"><label htmlFor="modelo">Modelo</label>
        <select id="modelo" value={modelo} onChange={(e) => onModelo(e.target.value)} required disabled={!marca}><option value="" disabled>Modelo</option>{modelos.map(([slug, e]) => <option key={slug} value={slug}>{e.nome}</option>)}</select></div>
      <div className="field"><label htmlFor="ano">Ano</label>
        <select id="ano" value={ano} onChange={(e) => setAno(Number(e.target.value))} required disabled={!modelo}><option value="" disabled>Ano</option>{anos.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
      <button className="go" type="submit">{compact ? "Trocar carro" : "Ver pneus e preços"}</button>
    </form>
  );
}
