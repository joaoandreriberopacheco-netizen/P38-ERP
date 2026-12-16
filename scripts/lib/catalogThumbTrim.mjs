/**
 * Recorta fundo uniforme da foto e gera PNG/WebP com alpha para drop-shadow seguir a peça.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export function firstCatalogImageUrl(item) {
  const imgs = (item?.imagens || []).filter((img) => img?.url);
  const url = imgs[0]?.url || item?.imagem_url || '';
  return String(url || '').trim();
}

/** Proporção largura/altura a partir do formato (ex. 90x90 → 1). */
export function formatoAspectRatioFromItem(item) {
  const raw = String(item?.formato || item?.dimensao || '').trim();
  const m = raw.match(/(\d+(?:[.,]\d+)?)\s*[x×X]\s*(\d+(?:[.,]\d+)?)/i);
  if (!m) return 1;
  const w = parseFloat(m[1].replace(',', '.'));
  const h = parseFloat(m[2].replace(',', '.'));
  if (!w || !h) return 1;
  return w / h;
}

function aspectMismatch(actual, target, tolerance = 0.38) {
  if (!actual || !target) return false;
  return Math.abs(actual - target) / Math.max(target, 0.05) > tolerance;
}

async function thumbShadowFromBuffer(buf, targetAspect = 1) {
  const aspect = Math.max(0.25, Math.min(4, targetAspect || 1));
  const maxSide = 360;
  let w;
  let h;
  if (aspect >= 1) {
    w = maxSide;
    h = Math.max(12, Math.round(maxSide / aspect));
  } else {
    h = maxSide;
    w = Math.max(12, Math.round(maxSide * aspect));
  }
  return sharp(buf)
    .rotate()
    .resize(w, h, { fit: 'contain', withoutEnlargement: true, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({
      top: 6,
      bottom: 6,
      left: 6,
      right: 6,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer();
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
export async function trimThumbForCardShadow(buf, { targetAspect = 1 } = {}) {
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
    const aspectTarget = typeof targetAspect === 'number' && targetAspect > 0 ? targetAspect : 1;
    if (!trimmed) {
      return thumbShadowFromBuffer(buf, aspectTarget);
    }
    const metaOut = await sharp(trimmed).metadata();
    if (!metaOut.width || !metaOut.height || metaOut.width < 12) {
      return thumbShadowFromBuffer(buf, aspectTarget);
    }
    const trimAspect = metaOut.width / metaOut.height;
    if (aspectMismatch(trimAspect, aspectTarget)) {
      return thumbShadowFromBuffer(buf, aspectTarget);
    }
    return thumbShadowFromBuffer(trimmed, aspectTarget);
  } catch {
    return null;
  }
}

/**
 * Gera ficheiros em `deployDir/thumb-trim/` e devolve mapa url → caminho relativo (ex. thumb-trim/abc.webp).
 */
export async function buildThumbTrimFileMap(urls, deployDir, { onProgress, aspectByUrl = null } = {}) {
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
      const rel = `thumb-trim/v3-${key}.webp`;
      const abs = path.join(trimDir, `v3-${key}.webp`);
      if (fs.existsSync(abs) && fs.statSync(abs).size > 200) {
        map[url] = rel;
        if (onProgress) onProgress(i + 1, list.length);
        continue;
      }
      const buf = await fetchCatalogImageBuffer(url);
      const targetAspect = aspectByUrl?.get?.(url) ?? 1;
      const out = buf ? await trimThumbForCardShadow(buf, { targetAspect }) : null;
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

function mapImagensThumbTrim(imagens, trimMap) {
  if (!Array.isArray(imagens) || !imagens.length) return imagens;
  let touched = false;
  const out = imagens.map((img) => {
    const u = String(img?.url || '').trim();
    const rel = u ? trimMap[u] : '';
    if (!rel) return img;
    touched = true;
    return { ...img, thumb_card_src: rel };
  });
  return touched ? out : imagens;
}

export function applyThumbTrimToItens(itens, trimMap) {
  return (itens || []).map((item) => {
    const url = firstCatalogImageUrl(item);
    const rel = url ? trimMap[url] : '';
    const imagens = mapImagensThumbTrim(item.imagens, trimMap);
    const hasImagensPatch = imagens !== item.imagens;
    if (!rel && !hasImagensPatch) return item;
    return {
      ...item,
      ...(rel ? { thumb_card_src: rel } : {}),
      ...(hasImagensPatch ? { imagens } : {}),
    };
  });
}