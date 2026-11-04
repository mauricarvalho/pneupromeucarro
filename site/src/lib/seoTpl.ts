// Preenchimento de templates de SEO. Puro (sem banco), usado no servidor e no cliente.
export function fill(tpl: string, vars: Record<string, string | number | undefined>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null || vars[k] === "" ? "" : String(vars[k]))).replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ").replace(/ a partir de\s*por pneu/g, "").trim();
}
