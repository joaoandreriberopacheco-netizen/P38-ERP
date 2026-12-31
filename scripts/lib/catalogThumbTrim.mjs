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

function rgbMaxChannelDist(r, g, b, br, bg, bb) {
  return Math.max(Math.abs(r - br), Math.abs(g - bg), Math.abs(b - bb));
}

/** Cerâmica muito clara/lisa: flood agressivo come a peça — só remove branco quase puro nas bordas. */
export function vitrineImageLooksPaleSmoothRgba(data, width, height, channels) {
  if (!data?.length || channels < 3) return false;
  let n = 0;
  let pale = 0;
  let chromaSum = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      if (channels > 3 && data[i + 3] < 48) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      n += 1;
      if (min >= 230) pale += 1;
      chromaSum += max - min;
    }
  }
  if (n < 80) return false;
  const paleRatio = pale / n;
  const meanChroma = chromaSum / n;
  return paleRatio >= 0.48 && meanChroma < 17;
}

function sampleEdgeBackgroundRgb(data, width, height, channels) {
  const rs = [];
  const gs = [];
  const bs = [];
  const push = (x, y) => {
    const i = (y * width + x) * channels;
    rs.push(data[i]);
    gs.push(data[i + 1]);
    bs.push(data[i + 2]);
  };
  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    push(0, y);
    push(width - 1, y);
  }
  const med = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)] ?? 255;
  };
  return [med(rs), med(gs), med(bs)];
}

function colorDistRgb(r, g, b, br, bg, bb) {
  return Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
}

/** Recoloca pixels da cerâmica que o flood tirou por estarem claros junto ao fundo. */
export function knockOutRestoreProductBleedRgba(data, width, height, channels, bg, { margin = 26 } = {}) {
  if (channels < 4) return;
  const w = width;
  const h = height;
  const alphaAt = (pi) => data[pi * channels + 3];
  const idx = (x, y) => y * w + x;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const pi = idx(x, y);
        if (alphaAt(pi) > 48) continue;
        const i = pi * channels;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const toBg = colorDistRgb(r, g, b, bg[0], bg[1], bg[2]);
        let restore = false;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = idx(nx, ny) * channels;
          if (data[ni + 3] < 200) continue;
          const nr = data[ni];
          const ng = data[ni + 1];
          const nb = data[ni + 2];
          const toN = colorDistRgb(r, g, b, nr, ng, nb);
          const nToBg = colorDistRgb(nr, ng, nb, bg[0], bg[1], bg[2]);
          if (toN + 6 < toBg && nToBg > margin) {
            restore = true;
            break;
          }
        }
        if (restore) data[i + 3] = 255;
      }
    }
  }
}

/** Flood a partir das bordas: só pixels da cor do fundo (amostra na moldura) → alpha 0. */
export function knockOutConnectedBackgroundRgba(data, width, height, channels, { tolerance = 18, conservative = false } = {}) {
  if (channels < 4 || !width || !height) return false;
  const bg = sampleEdgeBackgroundRgb(data, width, height, channels);
  const tol = conservative ? Math.min(10, tolerance) : tolerance;

  const isBackgroundPixel = (i) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    const dist = rgbMaxChannelDist(r, g, b, bg[0], bg[1], bg[2]);
    if (conservative) {
      return dist <= tol && min >= 244 && max - min <= 10;
    }
    return dist <= tol;
  };

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let qHead = 0;
  let qTail = 0;

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const pi = y * width + x;
    if (visited[pi]) return;
    const i = pi * channels;
    if (!isBackgroundPixel(i)) return;
    visited[pi] = 1;
    queue[qTail++] = pi;
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (qHead < qTail) {
    const pi = queue[qHead++];
    const i = pi * channels;
    data[i + 3] = 0;
    const x = pi % width;
    const y = (pi - x) / width;
    tryPush(x - 1, y);
    tryPush(x + 1, y);
    tryPush(x, y - 1);
    tryPush(x, y + 1);
  }

  return qTail > 0;
}

export function catalogFormatoAspectRatioFromRaw(fmtRaw) {
  const m = String(fmtRaw || '')
    .toLowerCase()
    .match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return 0;
  const w = parseFloat(m[1].replace(',', '.'));
  const h = parseFloat(m[2].replace(',', '.'));
  if (!w || !h) return 0;
  return Math.max(w, h) / Math.min(w, h);
}

/** Flood só em placas longas; retângulos “baixos” (33×59, 34×60) só cortam a moldura. */
export function catalogFormatoAllowsVitrineFloodKnockout(fmtRaw) {
  const ratio = catalogFormatoAspectRatioFromRaw(fmtRaw);
  if (ratio <= 1.12) return false;
  const m = String(fmtRaw || '')
    .toLowerCase()
    .match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return ratio >= 2.08;
  const w = parseFloat(m[1].replace(',', '.'));
  const h = parseFloat(m[2].replace(',', '.'));
  const major = Math.max(w, h);
  return ratio >= 2.08 || (major >= 70 && ratio > 3);
}

/** Mármore/desenhos: variação de cor no centro — não fazer flood (come o branco da peça). */
export function vitrineImageHasRichSurfaceTextureRgba(data, width, height, channels) {
  if (!data?.length || channels < 3) return false;
  const x0 = Math.floor(width * 0.2);
  const x1 = Math.ceil(width * 0.8);
  const y0 = Math.floor(height * 0.15);
  const y1 = Math.ceil(height * 0.85);
  const chromas = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * channels;
      if (channels > 3 && data[i + 3] < 48) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      chromas.push(Math.max(r, g, b) - Math.min(r, g, b));
    }
  }
  if (chromas.length < 60) return false;
  const mean = chromas.reduce((a, c) => a + c, 0) / chromas.length;
  let varSum = 0;
  for (const c of chromas) varSum += (c - mean) ** 2;
  const std = Math.sqrt(varSum / chromas.length);
  return std >= 17 || mean >= 11.5;
}

export function vitrineKnockoutInnerHoleRatioRgba(data, width, height, channels) {
  if (channels < 4) return 0;
  let xMin = width;
  let yMin = height;
  let xMax = 0;
  let yMax = 0;
  let hits = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      if (data[i + 3] < 72) continue;
      hits += 1;
      if (x < xMin) xMin = x;
      if (y < yMin) yMin = y;
      if (x > xMax) xMax = x;
      if (y > yMax) yMax = y;
    }
  }
  if (hits < 40) return 0;
  let holes = 0;
  const area = (xMax - xMin + 1) * (yMax - yMin + 1);
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const i = (y * width + x) * channels;
      if (data[i + 3] < 72) holes += 1;
    }
  }
  return holes / Math.max(1, area);
}

function vitrineOpaqueFillRgba(data, width, height, channels) {
  if (channels < 4) return;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      data[i + 3] = 255;
    }
  }
}

async function vitrineExportTrimWebp(pngBuf) {
  const metaOut = await sharp(pngBuf).metadata();
  if (!metaOut.width || !metaOut.height || metaOut.width < 8) return null;
  return sharp(pngBuf)
    .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .extend({
      top: 8,
      bottom: 8,
      left: 8,
      right: 8,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer();
}

async function sharpBorderTrimPng(buf) {
  const metaIn = await sharp(buf).metadata();
  for (const threshold of [36, 28, 20, 14]) {
    try {
      const candidate = await sharp(buf).rotate().trim({ threshold }).png().toBuffer();
      const m = await sharp(candidate).metadata();
      if (!m.width || !m.height) continue;
      if (m.width === metaIn.width && m.height === metaIn.height && threshold <= 20) continue;
      if (m.width < metaIn.width * 0.985 && m.height < metaIn.height * 0.985) return candidate;
      if (threshold <= 20) return candidate;
    } catch {
      /* next */
    }
  }
  return sharp(buf).rotate().png().toBuffer();
}

/** Vitrine Formigres: moldura + flood opcional (só placas longas / sem desenho). */
export async function trimThumbForVitrineKnockout(buf, { formato } = {}) {
  if (!buf?.length) return null;
  try {
    let pipe = await sharpBorderTrimPng(buf);
    const rawBuf = await sharp(pipe)
      .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { data, info } = rawBuf;
    const { width, height, channels } = info;
    const beforeFlood = new Uint8Array(data);
    const bg = sampleEdgeBackgroundRgb(data, width, height, channels);
    const paleSmooth = vitrineImageLooksPaleSmoothRgba(data, width, height, channels);
    const richTexture = vitrineImageHasRichSurfaceTextureRgba(data, width, height, channels);
    const allowFlood = catalogFormatoAllowsVitrineFloodKnockout(formato);
    const tryFlood = allowFlood && !richTexture;

    if (tryFlood) {
      knockOutConnectedBackgroundRgba(data, width, height, channels, {
        tolerance: paleSmooth ? 12 : 16,
        conservative: paleSmooth,
      });
      knockOutRestoreProductBleedRgba(data, width, height, channels, bg, {
        margin: paleSmooth ? 18 : 24,
      });
      const holeRatio = vitrineKnockoutInnerHoleRatioRgba(data, width, height, channels);
      if (holeRatio > 0.028) {
        data.set(beforeFlood);
        vitrineOpaqueFillRgba(data, width, height, channels);
      }
    } else {
      vitrineOpaqueFillRgba(data, width, height, channels);
    }

    let knocked = await sharp(data, { raw: { width, height, channels } }).png().toBuffer();
    knocked = await sharp(knocked).trim().png().toBuffer();
    return vitrineExportTrimWebp(knocked);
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
export async function buildThumbTrimFileMap(
  urls,
  deployDir,
  { onProgress, trimFn, cacheKeySuffix = '', urlMeta = null } = {},
) {
  const list = [...new Set((urls || []).filter(Boolean))];
  const processTrim = trimFn || trimThumbForCardShadow;
  const trimDir = path.join(deployDir, 'thumb-trim');
  fs.mkdirSync(trimDir, { recursive: true });
  const map = {};
  let idx = 0;
  const workers = Math.min(8, list.length || 1);

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      const url = list[i];
      const key = urlFileKey(String(url) + String(cacheKeySuffix || ''));
      const rel = `thumb-trim/${key}.webp`;
      const abs = path.join(trimDir, `${key}.webp`);
      if (fs.existsSync(abs) && fs.statSync(abs).size > 200) {
        map[url] = rel;
        if (onProgress) onProgress(i + 1, list.length);
        continue;
      }
      const buf = await fetchCatalogImageBuffer(url);
      const meta = urlMeta && typeof urlMeta === 'object' ? urlMeta[url] : undefined;
      const out = buf ? await processTrim(buf, meta) : null;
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