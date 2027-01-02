/**
 * PWA — catálogo Savane vitrine.
 * Ícone do app (aba / instalar): favicon oficial (girafa em fundo laranja).
 * Abertura / splash: lockup branco em preto (não usar o favicon pequeno).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  SAVANE_BRAND,
  savaneFaviconLgPath,
  savaneFaviconPath,
  savaneLogoWhitePath,
} from './savaneBrand.mjs';

const PWA_DIR = 'pwa';

/** @typedef {{ name: string, shortName: string, description: string }} SavanePwaCopy */

export const SAVANE_VITRINE_SW_SOURCE = `/* Savane vitrine — shell PWA + cache de imagens */
const CACHE_SHELL = 'savane-vitrine-shell-v2';
const CACHE_IMG = 'savane-vitrine-img-v1';

const SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa/icon-32.png',
  './pwa/icon-192.png',
  './pwa/icon-512.png',
  './pwa/icon-512-maskable.png',
  './pwa/splash-portrait.png',
  './sw.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_SHELL);
      await cache.addAll(SHELL_URLS).catch(() => null);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('savane-vitrine-shell-') && k !== CACHE_SHELL)
          .map((k) => caches.delete(k)),
      );
      await Promise.all(
        keys
          .filter((k) => k.startsWith('savane-vitrine-img-') && k !== CACHE_IMG)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

function isNavigationRequest(request) {
  return request.mode === 'navigate' || request.destination === 'document';
}

function isImageGet(request) {
  if (request.method !== 'GET') return false;
  try {
    const p = new URL(request.url).pathname;
    return /\\.(webp|avif|jpe?g|png|gif)$/i.test(p) || p.includes('/thumb-trim/');
  } catch {
    return false;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (isNavigationRequest(request)) {
    event.respondWith(
      (async () => {
        try {
          const net = await fetch(request);
          const cache = await caches.open(CACHE_SHELL);
          cache.put('./index.html', net.clone());
          return net;
        } catch {
          const cache = await caches.open(CACHE_SHELL);
          return (
            (await cache.match('./index.html')) ||
            (await cache.match('./')) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        }
      })(),
    );
    return;
  }

  if (isImageGet(request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_IMG);
        const hit = await cache.match(request);
        if (hit) return hit;
        try {
          const res = await fetch(request);
          if (res && res.ok) cache.put(request, res.clone());
          return res;
        } catch (err) {
          const fallback = await cache.match(request);
          if (fallback) return fallback;
          throw err;
        }
      })(),
    );
  }
});

async function warmOne(cache, url) {
  try {
    const req = new Request(url, { mode: 'no-cors', credentials: 'omit' });
    const hit = await cache.match(req);
    if (hit) return;
    const res = await fetch(req);
    if (res) await cache.put(req, res.clone());
  } catch {
    /* ignore */
  }
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'WARM_URLS' || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_IMG);
      const list = data.urls.slice(0, 160);
      const chunk = 6;
      for (let i = 0; i < list.length; i += chunk) {
        await Promise.all(list.slice(i, i + chunk).map((u) => warmOne(cache, u)));
      }
    })(),
  );
});
`;

function savaneFaviconSourcePath() {
  const lg = savaneFaviconLgPath();
  const sm = savaneFaviconPath();
  if (fs.existsSync(lg)) return lg;
  if (fs.existsSync(sm)) return sm;
  throw new Error('Favicon Savane em falta em scripts/catalogo/assets/');
}

/** Ícone quadrado do app — favicon oficial ampliado. */
async function renderSavanePwaAppIconPng(size, { maskable = false } = {}) {
  const src = savaneFaviconSourcePath();
  const pad = maskable ? Math.round(size * 0.12) : 0;
  const inner = size - pad * 2;
  const resized = await sharp(src).resize(inner, inner, { fit: 'contain' }).png().toBuffer();
  if (!pad) return resized;
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 232, g: 120, b: 48, alpha: 1 },
    },
  })
    .composite([{ input: resized, left: pad, top: pad }])
    .png()
    .toBuffer();
}

/** Splash de abertura — lockup branco em preto (qualidade alta, não o favicon). */
async function renderSavanePwaSplashPortraitPng() {
  const logoPath = savaneLogoWhitePath();
  if (!fs.existsSync(logoPath)) {
    throw new Error(`Logo Savane em falta: ${logoPath}`);
  }
  const W = 1170;
  const H = 2532;
  const meta = await sharp(logoPath).metadata();
  const maxW = Math.round(W * 0.78);
  const maxH = Math.round(H * 0.14);
  const scale = Math.min(maxW / meta.width, maxH / meta.height);
  const w = Math.max(1, Math.round(meta.width * scale));
  const h = Math.max(1, Math.round(meta.height * scale));
  const resized = await sharp(logoPath).resize(w, h, { fit: 'inside' }).png().toBuffer();
  const left = Math.round((W - w) / 2);
  const top = Math.round((H - h) * 0.42);
  return sharp({
    create: {
      width: W,
      height: H,
      channels: 3,
      background: SAVANE_BRAND.siteHeaderBlack,
    },
  })
    .composite([{ input: resized, left, top }])
    .png()
    .toBuffer();
}

export function buildSavaneVitrineManifestJson(copy = {}) {
  /** @type {SavanePwaCopy} */
  const c = {
    name: copy.name || 'Savane Cerâmica — Catálogo B2B',
    shortName: copy.shortName || 'Savane',
    description: copy.description || 'Catálogo B2B Savane Cerâmica — vitrine e pedido.',
  };
  return {
    name: c.name,
    short_name: c.shortName,
    description: c.description,
    id: './',
    scope: './',
    start_url: './',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui', 'browser'],
    background_color: SAVANE_BRAND.siteHeaderBlack,
    theme_color: SAVANE_BRAND.siteHeaderBlack,
    orientation: 'any',
    lang: 'pt-BR',
    icons: [
      {
        src: `${PWA_DIR}/icon-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${PWA_DIR}/icon-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${PWA_DIR}/icon-512-maskable.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

/** Head: favicon PWA + splash iOS com lockup (não o ícone girafa). */
export function buildSavaneVitrinePwaHeadHtml(copy = {}) {
  const shortName = copy.shortName || 'Savane';
  return [
    '<link rel="manifest" href="manifest.webmanifest" />',
    `<meta name="theme-color" content="${SAVANE_BRAND.siteHeaderBlack}" />`,
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    `<meta name="apple-mobile-web-app-title" content="${shortName}" />`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${PWA_DIR}/icon-32.png" />`,
    `<link rel="icon" type="image/png" sizes="192x192" href="${PWA_DIR}/icon-192.png" />`,
    `<link rel="apple-touch-icon" href="${PWA_DIR}/icon-192.png" />`,
    `<link rel="apple-touch-startup-image" href="${PWA_DIR}/splash-portrait.png" media="(orientation: portrait)" />`,
  ].join('\n  ');
}

/**
 * Gera manifest, ícones e sw.js na pasta deploy da vitrine Savane.
 * @param {string} deployDirAbs
 * @param {SavanePwaCopy} [copy]
 */
export async function writeSavaneVitrinePwaDeployFiles(deployDirAbs, copy = {}) {
  const deployDir = path.resolve(deployDirAbs);
  const pwaDir = path.join(deployDir, PWA_DIR);
  fs.mkdirSync(pwaDir, { recursive: true });

  const iconJobs = [
    ['icon-32.png', 32, { maskable: false }],
    ['icon-192.png', 192, { maskable: false }],
    ['icon-512.png', 512, { maskable: false }],
    ['icon-512-maskable.png', 512, { maskable: true }],
  ];
  for (const [file, size, opts] of iconJobs) {
    const buf = await renderSavanePwaAppIconPng(size, opts);
    fs.writeFileSync(path.join(pwaDir, file), buf);
  }

  fs.writeFileSync(path.join(pwaDir, 'splash-portrait.png'), await renderSavanePwaSplashPortraitPng());

  const manifest = buildSavaneVitrineManifestJson(copy);
  fs.writeFileSync(
    path.join(deployDir, 'manifest.webmanifest'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  fs.writeFileSync(path.join(deployDir, 'sw.js'), SAVANE_VITRINE_SW_SOURCE);
}