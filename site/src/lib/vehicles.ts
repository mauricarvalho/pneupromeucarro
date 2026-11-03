import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTireSize, type TireSize } from "./tireSize";

export type Vehicle = {
  marca: string;
  modelo: string;
  geracao: string;
  versao: string;
  anos: string;
  anoIni: number;
  anoFim: number;
  medida_original: string;
  medida_alternativa: string;
  confianca: "alta" | "media" | "baixa";
  fonte: string;
  observacao: string;
  sizes: TireSize[];
  marcaSlug: string;
  modeloSlug: string;
};

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

let cache: Vehicle[] | null = null;

export function loadVehicles(): Vehicle[] {
  if (cache) return cache;
  const text = readFileSync(join(process.cwd(), "data", "vehicles.csv"), "utf8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
  const header = lines.shift()!.split(";").map((h) => h.trim());
  cache = lines.map((line) => {
    const cols = line.split(";").map((c) => c.trim());
    const r = Object.fromEntries(header.map((h, i) => [h, cols[i] ?? ""])) as Record<string, string>;
    const [a, b] = r.anos.split("-");
    return {
      marca: r.marca,
      modelo: r.modelo,
      geracao: r.geracao,
      versao: r.versao,
      anos: r.anos,
      anoIni: Number(a),
      anoFim: b === "atual" ? new Date().getFullYear() : Number(b),
      medida_original: r.medida_original,
      medida_alternativa: r.medida_alternativa,
      confianca: r.confianca as Vehicle["confianca"],
      fonte: r.fonte,
      observacao: r.observacao,
      sizes: [r.medida_original, r.medida_alternativa].filter(Boolean).map(parseTireSize).filter(Boolean) as TireSize[],
      marcaSlug: slugify(r.marca),
      modeloSlug: slugify(r.modelo),
    };
  });
  return cache;
}

export function brands() {
  return [...new Set(loadVehicles().map((v) => v.marca))];
}

export function modelsOf(marcaSlug: string) {
  const seen = new Map<string, Vehicle>();
  for (const v of loadVehicles()) if (v.marcaSlug === marcaSlug && !seen.has(v.modeloSlug)) seen.set(v.modeloSlug, v);
  return [...seen.values()];
}

export function yearsOf(marcaSlug: string, modeloSlug: string) {
  const ys = new Set<number>();
  for (const v of loadVehicles())
    if (v.marcaSlug === marcaSlug && v.modeloSlug === modeloSlug) for (let y = v.anoFim; y >= v.anoIni; y--) ys.add(y);
  return [...ys].sort((a, b) => b - a);
}

export function versionsFor(marcaSlug: string, modeloSlug: string, ano: number) {
  return loadVehicles().filter((v) => v.marcaSlug === marcaSlug && v.modeloSlug === modeloSlug && ano >= v.anoIni && ano <= v.anoFim);
}

export function distinctSizes(rows: Vehicle[]) {
  const m = new Map<string, TireSize>();
  for (const r of rows) for (const s of r.sizes) m.set(s.canonical, s);
  return [...m.values()];
}

export function allSizes() {
  return distinctSizes(loadVehicles()).sort((a, b) => a.rim - b.rim || a.width - b.width || a.aspect - b.aspect);
}

export function vehiclesUsingSize(slug: string) {
  return loadVehicles().filter((v) => v.sizes.some((s) => s.slug === slug));
}

/** Índice compacto para o seletor (client): marca -> modelo -> [anoIni, anoFim] */
export function pickerIndex() {
  const idx: Record<string, Record<string, { nome: string; anos: [number, number] }>> = {};
  for (const v of loadVehicles()) {
    const m = (idx[v.marca] ||= {});
    const e = (m[v.modeloSlug] ||= { nome: v.modelo, anos: [v.anoIni, v.anoFim] });
    e.anos = [Math.min(e.anos[0], v.anoIni), Math.max(e.anos[1], v.anoFim)];
  }
  return idx;
}

/** Todas as combinações marca/modelo/ano para páginas estáticas. */
export function allVehiclePages() {
  const out: { marca: string; modelo: string; ano: string }[] = [];
  const seen = new Set<string>();
  for (const v of loadVehicles())
    for (let y = v.anoFim; y >= v.anoIni; y--) {
      const k = `${v.marcaSlug}/${v.modeloSlug}/${y}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ marca: v.marcaSlug, modelo: v.modeloSlug, ano: String(y) });
      }
    }
  return out;
}
