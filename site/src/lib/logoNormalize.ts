// Normaliza um logo para o padrão do site: recorta bordas (branco/transparente), encaixa em 600×240 (2,5:1,
// o mesmo espaço do tile em 2×) com 20 px de respiro, fundo transparente, PNG. SVG é rasterizado em alta densidade.
import sharp from "sharp";

export const LOGO_W = 600, LOGO_H = 240, PAD = 20;

export async function normalizeLogo(input: Buffer, mime: string): Promise<{ buf: Buffer; mime: string; width: number; height: number }> {
  try { return await normalizeInner(input, mime); } catch { return { buf: input, mime, width: 0, height: 0 }; } // sem sharp (Vercel), grava como veio
}
async function normalizeInner(input: Buffer, mime: string) {
  let img = sharp(input, { density: /svg/.test(mime) ? 300 : undefined, limitInputPixels: 50e6 }).ensureAlpha();
  // trim usa a cor do canto como fundo: funciona para branco e para transparente. threshold tolera JPEG.
  try { img = sharp(await img.trim({ threshold: 12 }).toBuffer()).ensureAlpha(); } catch { /* imagem uniforme: segue sem recorte */ }
  const inner = await img.resize(LOGO_W - 2 * PAD, LOGO_H - 2 * PAD, { fit: "inside", withoutEnlargement: false, kernel: "lanczos3" }).png().toBuffer();
  const m = await sharp(inner).metadata();
  const w = m.width || LOGO_W - 2 * PAD, h = m.height || LOGO_H - 2 * PAD;
  const buf = await sharp({ create: { width: LOGO_W, height: LOGO_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: inner, left: Math.round((LOGO_W - w) / 2), top: Math.round((LOGO_H - h) / 2) }])
    .png({ compressionLevel: 9, palette: false }).toBuffer();
  return { buf, mime: "image/png", width: w, height: h };
}
