/**
 * Recorta fundo uniforme da foto e gera PNG/WebP com alpha para drop-shadow seguir a peça.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export function firstCatalogImageUrl(item) {
  const imgs = (item?.imagens || []).filter((img) => img?.url);
  const principal = imgs.find((i) => String(i.tipo || '').toLowerCase() === 'principal');
  const url = principal?.url || item?.imagem_url || imgs[0]?.url || '';
  return String(url || '').trim();
}

function urlFileKey(url) {
  return crypto.createHash('sha256').update(String(url)).digest('hex').slice(0, 18);
}

export async function fetchCatalogImageBuffer(url, { timeoutMs = 20000 } = {}) {
  const u = String(url || '').trim();
  if (!u) return null;
  if (u.startsWith('data:')) {
    const b64 = u.split(',')[1];
    return b64 ? Buffer.from(b64, 'base64') : null;
  }
  try {
    const res = await fetch(u, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/** Recorta bordas de cor parecida e devolve WebP com transparência + margem. */
export async function trimThumbForCardShadow(buf) {
  if (!buf?.length) return null;
  try {
    const metaIn = await sharp(buf).metadata();
    let trimmed = null;
    for (const threshold of [32, 24, 16]) {
      try {
        const candidate = await sharp(buf).rotate().trim({ threshold }).png().toBuffer();
        const m = await sharp(candidate).metadata();
        if (!m.width || !m.height) continue;
        if (m.width === metaIn.width && m.height === metaIn.height) continue;
        if (m.width < metaIn.width * 0.92 || m.height < metaIn.height * 0.92) {
          trimmed = candidate;
          break;
        }
        trimmed = candidate;
        break;
      } catch {
        /* try next threshold */
      }
    }
    if (!trimmed) return null;
    const metaOut = await sharp(trimmed).metadata();
    if (!metaOut.width || !metaOut.height || metaOut.width < 12) return null;
    return sharp(trimmed)
      .resize(360, 360, { fit: 'inside', withoutEnlargement: true })
      .extend({
        top: 6,
        bottom: 6,
        left: 6,
        right: 6,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 88, alphaQuality: 100 })
      .toBuffer();
  } catch {
    return null;
  }
}

/**
 * Gera ficheiros em `deployDir/thumb-trim/` e devolve mapa url → caminho relativo (ex. thumb-trim/abc.webp).
 */
export async function buildThumbTrimFileMap(urls, deployDir, { onProgress } = {}) {
  const list = [...new Set((urls || []).filter(Boolean))];
  const trimDir = path.join(deployDir, 'thumb-trim');
  fs.mkdirSync(trimDir, { recursive: true });
  const map = {};
  let idx = 0;
  const workers = Math.min(8, list.length || 1);

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const url = list[i];
      const key = urlFileKey(url);
      const rel = `thumb-trim/${key}.webp`;
      const abs = path.join(trimDir, `${key}.webp`);
      if (fs.existsSync(abs) && fs.statSync(abs).size > 200) {
        map[url] = rel;
        if (onProgress) onProgress(i + 1, list.length);
        continue;
      }
      const buf = await fetchCatalogImageBuffer(url);
      const out = buf ? await trimThumbForCardShadow(buf) : null;
      if (out) {
        fs.writeFileSync(abs, out);
        map[url] = rel;
      }
      if (onProgress) onProgress(i + 1, list.length);
    }
  }

  await Promise.all(Array.from({ length: workers }, worker));
  return map;
}

export function applyThumbTrimToItens(itens, trimMap) {
  return (itens || []).map((item) => {
    const url = firstCatalogImageUrl(item);
    const rel = url ? trimMap[url] : '';
    return rel ? { ...item, thumb_card_src: rel } : item;
  });
}