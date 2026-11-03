import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeTitle } from "../src/adapters/base.js";
import { DatafeedAdapter } from "../src/adapters/awinFeed.js";
import { MercadoLivreAdapter } from "../src/adapters/mercadolivre.js";
import { AmazonAdapter } from "../src/adapters/amazon.js";
import { parseTireSize } from "../src/core/tireSize.js";
import { loadVehicles, findVehicles, distinctSizes } from "../src/core/vehicles.js";

test("normalizeTitle extrai marca, medida e kit", () => {
  const n = normalizeTitle("Kit 4 Pneus Goodyear 185/65R15 88H Assurance");
  assert.equal(n.brand, "GOODYEAR");
  assert.equal(n.size.canonical, "185/65 R15");
  assert.equal(n.quantity, 4);
  assert.equal(normalizeTitle("Pneu Moto Dianteiro 90/90-18 Pirelli").isMoto, true);
});

test("DatafeedAdapter indexa feed por medida e ignora lixo", async () => {
  const feed = new DatafeedAdapter({ name: "cb", columns: { title: "product_name", price: "search_price", link: "aw_deep_link", shipping: "delivery_cost" } });
  const n = feed.ingest(readFileSync(new URL("./fixtures/feed_sample.csv", import.meta.url), "utf8"));
  assert.ok(n >= 5);
  const offers = await feed.searchBySize(parseTireSize("185/65 R15"));
  assert.ok(offers.length >= 2);
  assert.ok(offers.every((o) => o.size === "185/65 R15" && o.price > 0 && o.url.startsWith("http")));
  assert.equal((await feed.searchBySize(parseTireSize("999/55 R16") || { canonical: "x" })).length, 0);
});

test("MercadoLivreAdapter mapeia resultados e descarta medida divergente", async () => {
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({
      results: [
        { id: "MLB1", title: "Pneu 185/65 R15 88H Firestone F-600", price: 349.9, permalink: "https://p/1", shipping: { free_shipping: true } },
        { id: "MLB2", title: "Pneu 175/70 R14 84T Firestone", price: 299.9, permalink: "https://p/2", shipping: {} },
        { id: "MLB3", title: "Pneu Moto Dianteiro 90/90-18", price: 99, permalink: "https://p/3", shipping: {} },
      ],
    }),
  });
  const ml = new MercadoLivreAdapter({ fetchImpl: fakeFetch, affiliateLinks: { MLB1: "https://mercadolivre.com.br/sec/ABC" } });
  const offers = await ml.searchBySize(parseTireSize("185/65 R15"));
  assert.equal(offers.length, 1);
  assert.equal(offers[0].url, "https://mercadolivre.com.br/sec/ABC");
  assert.equal(offers[0].shipping, 0);
});

test("AmazonAdapter injeta tag de afiliado", async () => {
  const amz = new AmazonAdapter({ tag: "meusite-20", client: { searchItems: async () => [{ asin: "B1", title: "Pneu 185/65R15 Pirelli P1", price: 400, url: "https://www.amazon.com.br/dp/B1", rating: 4.6, ratingCount: 120 }] } });
  const [o] = await amz.searchBySize(parseTireSize("185/65 R15"));
  assert.ok(o.url.includes("tag=meusite-20"));
  assert.equal(o.reviews.count, 120);
});

test("base de veículos carrega e resolve Onix 2022", () => {
  const v = loadVehicles(new URL("../data/vehicles.csv", import.meta.url).pathname);
  assert.ok(v.length >= 150, `linhas: ${v.length}`);
  for (const row of v) assert.ok(row.sizes.length >= 1, `medida inválida em ${row.marca} ${row.modelo} ${row.versao}: ${row.medida_original}`);
  const onix = findVehicles(v, { marca: "chevrolet", modelo: "onix", ano: 2022 });
  const sizes = distinctSizes(onix).map((s) => s.canonical);
  assert.ok(sizes.includes("185/65 R15") && sizes.includes("195/55 R16"));
  assert.ok(!sizes.includes("175/70 R14") || onix.some((r) => r.versao.includes("Joy")));
});
