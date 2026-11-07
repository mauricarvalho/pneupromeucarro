/** Indicador de carregamento. `label` aparece ao lado; `page` centraliza num bloco alto (usado pelos loading.tsx). */
export default function Spinner({ label = "carregando…", page }: { label?: string; page?: boolean }) {
  return (
    <div className={page ? "spin-page" : "spin-inline"} role="status" aria-live="polite">
      <span className="spin" aria-hidden="true" /><span>{label}</span>
    </div>
  );
}
