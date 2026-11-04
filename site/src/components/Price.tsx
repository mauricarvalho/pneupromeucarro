/** Preço no estilo etiqueta de mercado: R$ pequeno, reais grandes, centavos sobrescritos. Sempre com centavos. */
export default function Price({ v, size = "md", accent = false }: { v: number; size?: "sm" | "md" | "lg" | "xl"; accent?: boolean }) {
  const cents = Math.round(v * 100);
  const int = Math.floor(cents / 100), c = cents % 100;
  return (
    <span className={`tag-price ${size}${accent ? " accent" : ""}`} aria-label={v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}>
      <span className="cur">R$</span><span className="int">{int.toLocaleString("pt-BR")}</span><span className="cents">,{String(c).padStart(2, "0")}</span>
    </span>
  );
}
