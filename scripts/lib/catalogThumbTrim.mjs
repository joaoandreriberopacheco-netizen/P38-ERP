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

function backdropChannelDist(r, g, b, bg, tol) {
  return rgbMaxChannelDist(r, g, b, bg[0], bg[1], bg[2]) <= tol;
}

/**
 * Flood a partir das bordas: só pixels que parecem o fundo do estúdio (cor das quinas + JPEG na moldura).
 * Não usa regra genérica “qualquer cinza claro” — isso comia o tom original de réguas/peças claras.
 */
export function knockOutConnectedBackgroundRgba(
  data,
  width,
  height,
  channels,
  { tolerance = 18, edgeTolerance = 28 } = {},
) {
  if (channels < 4 || !width || !height) return false;
  const corners = [
    0,
    (width - 1) * channels,
    (height - 1) * width * channels,
    ((height - 1) * width + (width - 1)) * channels,
  ];
  const bg = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    let sum = 0;
    for (const o of corners) sum += data[o + c];
    bg[c] = Math.round(sum / corners.length);
  }

  const isBackgroundPixel = (i, onFrame) => {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const tol = onFrame ? edgeTolerance : tolerance;
    if (backdropChannelDist(r, g, b, bg, tol)) return true;
    if (!onFrame) return false;
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    if (min >= 238 && max - min <= 10 && backdropChannelDist(r, g, b, bg, edgeTolerance + 8)) return true;
    return false;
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
    const onFrame = x === 0 || y === 0 || x === width - 1 || y === height - 1;
    if (!isBackgroundPixel(i, onFrame)) return;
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

/** Caixa da peça (alpha) com margem para o corte não roer bordas nem sombra de estúdio. */
export function alphaBoundingCropBox(data, width, height, channels, marginPx) {
  const thr = 10;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * channels + 3];
      if (a > thr) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const m = Math.max(0, marginPx | 0);
  const left = Math.max(0, minX - m);
  const top = Math.max(0, minY - m);
  const right = Math.min(width - 1, maxX + m);
  const bottom = Math.min(height - 1, maxY + m);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function vitrineTrimSafetyMarginPx(width, height) {
  const longSide = Math.max(width, height);
  return Math.max(20, Math.min(48, Math.round(longSide * 0.032)));
}

async function cropKnockedPngWithSafetyMargin(pngBuf, width, height, channels, data) {
  const margin = vitrineTrimSafetyMarginPx(width, height);
  const box = alphaBoundingCropBox(data, width, height, channels, margin);
  if (!box || box.width < 8 || box.height < 8) {
    return sharp(pngBuf).png().toBuffer();
  }
  return sharp(pngBuf).extract(box).png().toBuffer();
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

/** Vitrine Formigres/Cejatel: tira moldura branca e fundo ligado; mantém sombra de estúdio na peça. */
export async function trimThumbForVitrineKnockout(buf) {
  if (!buf?.length) return null;
  try {
    let pipe = await sharpBorderTrimPng(buf);
    pipe = await sharp(pipe)
      .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const { data, info } = pipe;
    const { width, height, channels } = info;
    knockOutConnectedBackgroundRgba(data, width, height, channels, { tolerance: 18, edgeTolerance: 28 });

    const knockedPng = await sharp(data, { raw: { width, height, channels } })
      .png()
      .toBuffer();
    const knocked = await cropKnockedPngWithSafetyMargin(knockedPng, width, height, channels, data);
    const metaOut = await sharp(knocked).metadata();
    if (!metaOut.width || !metaOut.height || metaOut.width < 8) return null;

    const pad = 14;
    return sharp(knocked)
      .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
      .extend({
        top: pad,
        bottom: pad,
        left: pad,
        right: pad,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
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
    const pad = 12;
    return sharp(trimmed)
      .resize(360, 360, { fit: 'inside', withoutEnlargement: true })
      .extend({
        top: pad,
        bottom: pad,
        left: pad,
        right: pad,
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
export async function buildThumbTrimFileMap(urls, deployDir, { onProgress, trimFn, cacheKeySuffix = '' } = {}) {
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
      const out = buf ? await processTrim(buf) : null;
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