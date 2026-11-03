#!/usr/bin/env node
// Demo offline: carro -> medidas -> ofertas (fixture) -> ranking por perfil.
// Uso: node src/cli.js --marca Chevrolet --modelo Onix --ano 2022 --perfil chuva
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFileSync } from "node:fs";
import { loadVehicles, findVehicles, distinctSizes } from "./core/vehicles.js";
import { rankOffers } from "./core/ranking.js";
import { DatafeedAdapter } from "./adapters/awinFeed.js";

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map((a, i, arr) => (a.startsWith("--") ? [a.slice(2), arr[i + 1]] : null)).filter(Boolean),
);

const vehicles = loadVehicles(join(here, "..", "data", "vehicles.csv"));
const rows = findVehicles(vehicles, { marca: args.marca, modelo: args.modelo, ano: args.ano ? Number(args.ano) : undefined });
if (!rows.length) { console.error("Veículo não encontrado na base."); process.exit(1); }

console.log(`Versões encontradas: ${rows.length}`);
for (const r of rows) console.log(`  ${r.marca} ${r.modelo} ${r.versao} (${r.anos}) -> ${r.medida_original}${r.medida_alternativa ? " | alt " + r.medida_alternativa : ""} [${r.confianca}]`);

const feed = new DatafeedAdapter({ name: "fixture", columns: { title: "product_name", price: "search_price", link: "aw_deep_link", shipping: "delivery_cost" } });
feed.ingest(readFileSync(join(here, "..", "test", "fixtures", "feed_sample.csv"), "utf8"));

for (const size of distinctSizes(rows)) {
  const offers = await feed.searchBySize(size);
  console.log(`\n== ${size.canonical}: ${offers.length} ofertas (perfil ${args.perfil || "cidade"})`);
  for (const r of rankOffers(offers, args.perfil || "cidade").slice(0, 5)) {
    console.log(`  ${r.score.toFixed(3)}  R$ ${r.unitPrice.toFixed(2)}/pneu  ${r.offer.brand.padEnd(12)} ${r.offer.title}`);
    if (r.reasons.length) console.log(`         ${r.reasons.join("; ")}`);
  }
}
