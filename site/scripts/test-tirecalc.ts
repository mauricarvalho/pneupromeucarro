// Testes da geometria de pneu contra valores de referência (tabelas ETRTO e calculadoras consagradas). `npm test`.
import { geometry, rimWidths, diameterDelta, realSpeed, alternatives } from "../src/lib/tireCalc";
const near = (a: number, b: number, tol = 0.6) => Math.abs(a - b) <= tol;
let fail = 0;
const g = (w: number, a: number, r: number) => geometry({ width: w, aspect: a, rim: r });
for (const [w, a, r, d, rev] of [[185,65,15,621.5,512],[205,55,16,631.9,504],[175,70,14,600.6,530],[195,55,16,620.9,513],[225,45,17,634.3,502],[265,70,16,777.4,409]] as const) {
  const x = g(w, a, r); if (!near(x.diameter, d) || !near(x.revsPerKm, rev, 1.5)) { fail++; console.log("GEOM", w, a, r, x.diameter.toFixed(1), x.revsPerKm.toFixed(0)); }
}
for (const [w, a, ideal] of [[155,70,4.5],[165,70,5],[175,70,5],[175,65,5],[185,65,5.5],[195,65,6],[205,60,6],[215,65,6.5],[185,55,6],[195,55,6],[205,55,6.5],[215,55,7],[225,50,7],[205,45,7],[215,45,7],[225,45,7.5],[235,45,8],[245,45,8],[225,40,8],[245,40,8.5],[255,35,9],[265,35,9.5],[275,35,9.5]] as const) {
  const t = rimWidths({ width: w, aspect: a, rim: 16 }); if (t.ideal !== ideal) { fail++; console.log("RIM", w, a, "got", t.ideal, "want", ideal); }
}
const A = { width: 185, aspect: 65, rim: 15 }, B = { width: 195, aspect: 55, rim: 16 };
if (!near(realSpeed(A, B, 100), 99.9, 0.1)) { fail++; console.log("SPEED", realSpeed(A, B, 100)); }
if (!near(diameterDelta(A, B), -0.1, 0.05)) { fail++; console.log("DELTA", diameterDelta(A, B)); }
const alts = alternatives(A).map((x) => `${x.dim.width}/${x.dim.aspect}R${x.dim.rim}`);
if (!alts.includes("195/55R16") || alts.includes("265/55R13")) { fail++; console.log("ALTS", alts.slice(0, 8)); }
if (fail) { console.log(`FALHAS: ${fail}`); process.exit(1); }
console.log("ok: geometria (6), tala ETRTO (23), velocímetro, equivalentes");
