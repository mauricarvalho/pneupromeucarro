import Ops from "./Ops";
export const dynamic = "force-dynamic";
export default function Operacoes() {
  return (
    <>
      <h1>Atualizar dados</h1>
      <p className="muted" style={{ marginTop: -6 }}>O site se atualiza sozinho duas vezes por dia. Esta página é para quando você não quer esperar.</p>
      <Ops />
    </>
  );
}
