/**
 * Paleta de vitrine (build) — cores dominantes de face + ambiente via sharp (sem CORS no browser).
 */
import sharp from 'sharp';
import { firstCatalogImageUrl } from './catalogThumbLuma.mjs';

function rgbHex(r, g, b) {
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function colorDist(a, b) {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}

function pickSpreadColors(candidates, limit) {
  const sorted = [...candidates].sort((a, b) => b.w - a.w);
  const picked = [];
  const tryMin = (d) => {
    for (const c of sorted) {
      if (picked.length >= limit) break;
      if (picked.some((p) => colorDist(p, c) < d)) continue;
      picked.push(c);
    }
  };
  tryMin(28);
  if (picked.length < limit) tryMin(14);
  for (const c of sorted) {
    if (picked.length >= limit) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked.slice(0, limit).map((c) => rgbHex(c.r, c.g, c.b));
}

function pixelsToCandidates(data, channels, sampleStep = 1) {
  const bins = new Map();
  const ch = channels || 3;
  for (let i = 0; i < data.length; i += ch * sampleStep) {
    const a = ch === 4 ? data[i + 3] : 255;
    if (a < 160) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (min > 242 && max > 250) continue;
    if (max < 10) continue;
    const key = (r >> 3) + ',' + (g >> 3) + ',' + (b >> 3);
    const chroma = max - min;
    const weight = 1 + chroma * 0.9 + Math.min(40, chroma * 0.15);
    const prev = bins.get(key);
    if (prev) prev.w += weight;
    else bins.set(key, { r, g, b, w: weight });
  }
  return [...bins.values()];
}

async function fetchImageBuffer(url) {
  const u = String(url || '').trim();
  if (!u) return null;
  if (u.startsWith('data:')) {
    const b64 = u.split(',')[1];
    return b64 ? Buffer.from(b64, 'base64') : null;
  }
  try {
    const res = await fetch(u, { signal: AbortSignal.timeout(25000) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/** Amostra centro da imagem (evita bordas brancas do contain). */
export async function vitrinePaletteFromImageUrl(url, { size = 56, margin = 0.14 } = {}) {
  const buf = await fetchImageBuffer(url);
  if (!buf?.length) return [];
  try {
    const meta = await sharp(buf).rotate().metadata();
    const w = meta.width || 0;
    const h = meta.height || 0;
    if (!w || !h) return [];
    const cropMargin = margin;
    const left = Math.floor(w * cropMargin);
    const top = Math.floor(h * cropMargin);
    const width = Math.max(1, Math.floor(w * (1 - cropMargin * 2)));
    const height = Math.max(1, Math.floor(h * (1 - cropMargin * 2)));
    const { data, info } = await sharp(buf)
      .rotate()
      .extract({ left, top, width, height })
      .resize(size, size, { fit: 'fill' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return pickSpreadColors(pixelsToCandidates(data, info.channels, 1), 4);
  } catch {
    return [];
  }
}

export function vitrineAmbienteImageUrl(item) {
  const gal = (item?.imagens || []).filter((im) => im?.url);
  const amb = gal.find(
    (im) =>
      im.tipo === 'ambiente' ||
      /ambiente|room|amb/i.test(String(im.url || '')) ||
      /ambiente/i.test(String(im.tipo || '')),
  );
  return amb ? String(amb.url).trim() : '';
}

export async function vitrinePaletteForCatalogItem(item) {
  const ambUrl = vitrineAmbienteImageUrl(item);
  if (ambUrl) {
    const amb = await vitrinePaletteFromImageUrl(ambUrl, { size: 64, margin: 0.06 });
    if (amb.length >= 2) return amb.slice(0, 4);
  }
  const faceUrl = firstCatalogImageUrl(item);
  if (faceUrl) {
    const face = await vitrinePaletteFromImageUrl(faceUrl);
    return face.slice(0, 4);
  }
  return [];
}

export async function enrichItensVitrinePalettes(itens, { onProgress } = {}) {
  const list = itens || [];
  const out = new Array(list.length);
  let idx = 0;
  const workers = Math.min(8, list.length || 1);

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const item = list[i];
      try {
        const vitrine_palette = await vitrinePaletteForCatalogItem(item);
        out[i] = vitrine_palette.length ? { ...item, vitrine_palette } : item;
      } catch {
        out[i] = item;
      }
      if (onProgress) onProgress(i + 1, list.length);
    }
  }

  await Promise.all(Array.from({ length: workers }, worker));
  return out;
}