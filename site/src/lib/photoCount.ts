import { decode } from "jpeg-js";

/** Conta pneus na foto do anúncio: projeta os pixels escuros nos eixos e conta blocos separados por fundo claro.
 *  1 pneu → 1×1; 2 lado a lado → 2×1; 4 em fila → 4×1; 4 em 2×2 → 2×2. Devolve 0 quando não dá para afirmar
 *  (fundo escuro, foto de roda, imagem com texto). Heurística: só serve como desempate. */
export async function countTiresInPhoto(url: string): Promise<number> {
  try {
    const big = url.replace(/-[A-Z]\.(jpe?g|webp|png)$/i, "-O.jpg"); // -O = 500px; -I é a miniatura
    const res = await fetch(big, { cache: "no-store" });
    if (!res.ok || !/jpe?g/i.test(res.headers.get("content-type") || "")) return 0;
    return countTiresInBuffer(Buffer.from(await res.arrayBuffer()));
  } catch {
    return 0;
  }
}

export function countTiresInBuffer(buf: Buffer): number {
  try {
    const img = decode(buf, { useTArray: true, maxMemoryUsageInMB: 64 });
    const { width: w, height: h, data } = img;
    const dark = new Uint8Array(w * h);
    let darkTotal = 0;
    for (let i = 0; i < w * h; i++) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      if ((r + g + b) / 3 < 110) { dark[i] = 1; darkTotal++; }
    }
    const frac = darkTotal / (w * h);
    if (frac < 0.03 || frac > 0.7) return 0; // quase nada escuro (não é pneu) ou fundo escuro (não dá para separar)
    const segs = (len: number, other: number, at: (a: number, b: number) => number) => {
      const prof = new Array<number>(len).fill(0);
      for (let a = 0; a < len; a++) for (let b = 0; b < other; b++) prof[a] += dark[at(a, b)];
      const thr = other * 0.06; // coluna/linha "ocupada" se > 6% escura
      let n = 0, inside = false, run = 0;
      for (let a = 0; a < len; a++) {
        const on = prof[a] > thr;
        if (on && !inside) { inside = true; run = 0; }
        if (on) run++;
        if (!on && inside) { if (run > len * 0.08) n++; inside = false; }
      }
      if (inside && run > len * 0.08) n++;
      return n;
    };
    const cols = segs(w, h, (x, y) => y * w + x);
    const rows = segs(h, w, (y, x) => y * w + x);
    const n = cols * rows;
    return n === 1 || n === 2 || n === 4 ? n : n === 3 ? 0 : n > 4 ? 4 : 0;
  } catch {
    return 0;
  }
}
