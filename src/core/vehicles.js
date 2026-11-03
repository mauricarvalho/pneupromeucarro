import { readFileSync } from "node:fs";
import { parseTireSize } from "./tireSize.js";

/**
 * Carrega data/vehicles.csv (separador ;) em memória.
 * Colunas: marca;modelo;geracao;versao;anos;medida_original;medida_alternativa;confianca;fonte;observacao
 */
export function loadVehicles(path) {
  const text = readFileSync(path, "utf8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
  const header = lines.shift().split(";").map((h) => h.trim());
  return lines.map((line) => {
    const cols = line.split(";").map((c) => c.trim());
    const row = Object.fromEntries(header.map((h, i) => [h, cols[i] ?? ""]));
    row.sizes = [row.medida_original, row.medida_alternativa]
      .filter(Boolean)
      .map(parseTireSize)
      .filter(Boolean);
    return row;
  });
}

const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** Busca tolerante por marca/modelo (e opcionalmente versão/ano). */
export function findVehicles(vehicles, { marca, modelo, versao, ano }) {
  return vehicles.filter((v) => {
    if (marca && norm(v.marca) !== norm(marca)) return false;
    if (modelo && !norm(v.modelo).includes(norm(modelo))) return false;
    if (versao && !norm(v.versao).includes(norm(versao))) return false;
    if (ano) {
      const [a, b] = v.anos.split("-").map((x) => (x === "atual" ? 9999 : Number(x)));
      if (!(ano >= a && ano <= (b ?? a))) return false;
    }
    return true;
  });
}

/** Medidas distintas para um conjunto de versões (ex.: todas as versões do Onix). */
export function distinctSizes(rows) {
  const seen = new Map();
  for (const r of rows) for (const s of r.sizes) seen.set(s.canonical, s);
  return [...seen.values()];
}
