import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTireSize, overallDiameterMm, diameterDeltaPct, isWithinTolerance, sizeSlug, sizeFromSlug } from "../src/core/tireSize.js";

test("parse formatos comuns de loja", () => {
  const cases = {
    "Pneu 205/55 R16 91V Pirelli Cinturato P7": "205/55 R16",
    "PNEU 205/55R16 91H GOODYEAR": "205/55 R16",
    "pneu 205 55 16 kit 4": "205/55 R16",
    "P205/55R16 91H XL": "205/55 R16",
    "Pneu 175/70-14 84T Firestone": "175/70 R14",
    "Pneu Aro 17 215/60R17 96H": "215/60 R17",
    "Pneu 265/65 R17 112T Bridgestone Dueler": "265/65 R17",
    "265/60ZR18": "265/60 R18",
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.equal(parseTireSize(input)?.canonical, expected, input);
  }
});

test("captura índices de carga/velocidade e XL", () => {
  const s = parseTireSize("205/55 R16 91V XL");
  assert.equal(s.loadIndex, 91);
  assert.equal(s.speedIndex, "V");
  assert.equal(s.reinforced, true);
});

test("rejeita falsos positivos", () => {
  assert.equal(parseTireSize("Smart TV 50 polegadas 2024 60hz"), null);
  assert.equal(parseTireSize("Pneu moto 90/90-18"), null); // largura < 135
  assert.equal(parseTireSize("Kit 4 rodas aro 15"), null);
  assert.equal(parseTireSize("Pneu 999/55 R16"), null);
});

test("diâmetro e tolerância ±3%", () => {
  const o = parseTireSize("185/65 R15");
  const a = parseTireSize("195/60 R15");
  const b = parseTireSize("205/55 R16");
  assert.ok(Math.abs(overallDiameterMm(o) - 621.5) < 0.1);
  assert.ok(isWithinTolerance(o, a));
  assert.ok(Math.abs(diameterDeltaPct(o, a)) < 1.5); // 195/60 R15 ≈ -1.05%
  assert.ok(!isWithinTolerance(o, b, 1)); // 205/55 R16 ≈ +1.4%
});

test("slug ida e volta", () => {
  const s = parseTireSize("205/55 R16");
  assert.equal(sizeSlug(s), "205-55-r16");
  assert.equal(sizeFromSlug("205-55-r16").canonical, "205/55 R16");
});
