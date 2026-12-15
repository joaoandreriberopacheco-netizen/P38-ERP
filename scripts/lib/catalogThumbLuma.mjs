/**
 * Deteta miniaturas muito claras (ex.: brancos Alaska) para sombra na foto, sem moldura.
 */
import sharp from 'sharp';

/** Média de luminância 0–255; acima disto aplica sombra na imagem. */
export const THUMB_HIGH_KEY_LUMA_THRESHOLD = 226;

export function isHighKeyMeanLuma(mean) {
  const m = Number(mean);
  return Number.isFinite(m) && m >= THUMB_HIGH_KEY_LUMA_THRESHOLD;
}

export async function meanLumaFromImageBuffer(buf) {
  if (!buf?.length) return null;
  const { data, info } = await sharp(buf)
    .rotate()
    .resize(20, 20, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ch = info.channels || 3;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += ch) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    sum += 0.299 * r + 0.587 * g + 0.114 * b;
    n += 1;
  }
  return n ? sum / n : null;
}

export async function meanLumaFromImageUrl(url, { timeoutMs = 20000 } = {}) {
  const u = String(url || '').trim();
  if (!u || u.startsWith('data:')) {
    if (u.startsWith('data:')) {
      const b64 = u.split(',')[1];
      if (!b64) return null;
      return meanLumaFromImageBuffer(Buffer.from(b64, 'base64'));
    }
    return null;
  }
  try {
    const res = await fetch(u, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return meanLumaFromImageBuffer(buf);
  } catch {
    return null;
  }
}

export function firstCatalogImageUrl(item) {
  const imgs = (item?.imagens || []).filter((img) => img?.url);
  const url = imgs[0]?.url || item?.imagem_url || '';
  return String(url || '').trim();
}

/** Mapa url → luminância média. */
export async function buildThumbLumaMap(itens, { onProgress } = {}) {
  const urls = new Set();
  for (const item of itens || []) {
    const url = firstCatalogImageUrl(item);
    if (url) urls.add(url);
  }
  const list = [...urls];
  const map = {};
  let idx = 0;
  const workers = Math.min(10, list.length || 1);

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const url = list[i];
      map[url] = await meanLumaFromImageUrl(url);
      if (onProgress) onProgress(i + 1, list.length);
    }
  }

  await Promise.all(Array.from({ length: workers }, worker));
  return map;
}

export function applyThumbHighKeyFromLumaMap(itens, lumaMap) {
  return (itens || []).map((item) => {
    const url = firstCatalogImageUrl(item);
    const mean = url ? lumaMap[url] : null;
    const thumb_high_key = isHighKeyMeanLuma(mean);
    return thumb_high_key ? { ...item, thumb_high_key: true } : item;
  });
}