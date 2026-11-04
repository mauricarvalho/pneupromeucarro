// Normalização de logo NO NAVEGADOR (canvas): recorta bordas de fundo (transparente ou cor do canto), encaixa em
// 600×240 com 20 px de respiro, fundo transparente, PNG. Mesma regra do servidor, sem depender de sharp na Vercel.
export const LOGO_W = 600, LOGO_H = 240, PAD = 20;

export async function normalizeLogoBlob(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("imagem inválida")); i.src = url; });
    // SVG pode vir sem tamanho: rasteriza grande para não perder nitidez
    const scale = Math.min(4, Math.max(1, 1600 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)));
    const w = Math.round((img.naturalWidth || 600) * scale), h = Math.round((img.naturalHeight || 240) * scale);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const bg = [d[0], d[1], d[2], d[3]];
    const isBg = (i: number) => d[i + 3] < 16 || (bg[3] > 200 && Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) < 40);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!isBg(i)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const k = Math.min((LOGO_W - 2 * PAD) / cw, (LOGO_H - 2 * PAD) / ch);
    const dw = Math.round(cw * k), dh = Math.round(ch * k);
    const out = document.createElement("canvas"); out.width = LOGO_W; out.height = LOGO_H;
    const o = out.getContext("2d")!;
    o.imageSmoothingQuality = "high";
    // fundo branco opaco vira transparente: desenha e depois apaga pixels iguais ao fundo detectado
    o.drawImage(c, x0, y0, cw, ch, Math.round((LOGO_W - dw) / 2), Math.round((LOGO_H - dh) / 2), dw, dh);
    if (bg[3] > 200) {
      const od = o.getImageData(0, 0, LOGO_W, LOGO_H);
      for (let i = 0; i < od.data.length; i += 4) if (od.data[i + 3] > 0 && Math.abs(od.data[i] - bg[0]) + Math.abs(od.data[i + 1] - bg[1]) + Math.abs(od.data[i + 2] - bg[2]) < 30) od.data[i + 3] = 0;
      o.putImageData(od, 0, 0);
    }
    return await new Promise<Blob>((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("toBlob falhou"))), "image/png"));
  } finally { URL.revokeObjectURL(url); }
}
