import { test } from "node:test";
import assert from "node:assert/strict";
import { rankOffers, unitPrice } from "../src/core/ranking.js";

const base = { store: "x", title: "t", size: "205/55 R16", url: "u" };
const offers = [
  { ...base, id: "cheap-bad", brand: "A", price: 300, label: { energy: "E", wetGrip: "E", noiseDb: 73 } },
  { ...base, id: "mid-good", brand: "B", price: 380, label: { energy: "B", wetGrip: "A", noiseDb: 68 } },
  { ...base, id: "kit4", brand: "C", price: 1400, quantity: 4, shipping: 0, label: { energy: "C", wetGrip: "B", noiseDb: 70 } },
  { ...base, id: "nolabel", brand: "D", price: 320 },
];

test("preço unitário rateia kit e frete", () => {
  assert.equal(unitPrice({ price: 1400, quantity: 4, shipping: 40 }), 360);
  assert.equal(unitPrice({ price: 300 }), 300);
});

test("perfil economia prefere o mais barato; perfil chuva prefere aderência A", () => {
  const eco = rankOffers(offers, "economia");
  assert.equal(eco[0].offer.id, "cheap-bad");
  const chuva = rankOffers(offers, "chuva");
  assert.notEqual(chuva[0].offer.id, "cheap-bad");
  assert.ok(["A", "B"].includes(chuva[0].offer.label.wetGrip));
  assert.ok(chuva.findIndex((r) => r.offer.id === "cheap-bad") >= 2); // aderência E cai no ranking
});

test("ranking é determinístico e explica razões", () => {
  const a = rankOffers(offers, "cidade").map((r) => r.offer.id);
  const b = rankOffers([...offers].reverse(), "cidade").map((r) => r.offer.id);
  assert.deepEqual(a, b);
  const nolabel = rankOffers(offers, "cidade").find((r) => r.offer.id === "nolabel");
  assert.ok(nolabel.reasons.some((x) => x.includes("sem etiqueta")));
});

test("lista vazia não quebra", () => {
  assert.deepEqual(rankOffers([], "cidade"), []);
});
