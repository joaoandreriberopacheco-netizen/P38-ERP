#!/usr/bin/env node
/**
 * Savane vitrine — manifest + ícones PWA (lockup branco, não favicon pixelado).
 */
import fs from 'node:fs';
import path from 'node:path';

const deployDir = path.join(process.cwd(), 'deploy', 'catalogo-savane-vitrine');
const htmlPath = path.join(deployDir, 'index.html');
const manifestPath = path.join(deployDir, 'manifest.webmanifest');
const swPath = path.join(deployDir, 'sw.js');

const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  : null;
const sw = fs.existsSync(swPath) ? fs.readFileSync(swPath, 'utf8') : '';

const icons = [
  'pwa/icon-32.png',
  'pwa/icon-192.png',
  'pwa/icon-512.png',
  'pwa/icon-512-maskable.png',
  'pwa/splash-portrait.png',
];
const iconsExist = icons.every((rel) => fs.existsSync(path.join(deployDir, rel)));

const checks = {
  manifestFile: Boolean(manifest),
  manifestStandalone: manifest?.display === 'standalone',
  manifestIcons192512:
    Array.isArray(manifest?.icons) &&
    manifest.icons.some((i) => i.sizes === '192x192') &&
    manifest.icons.some((i) => i.sizes === '512x512'),
  manifestThemeBlack: manifest?.theme_color === '#1d1d1b',
  htmlManifestLink: html.includes('rel="manifest"') && html.includes('manifest.webmanifest'),
  htmlThemeColor: html.includes('theme-color') && html.includes('#1d1d1b'),
  htmlAppleTouchPwa: html.includes('apple-touch-icon') && html.includes('pwa/icon-192.png'),
  htmlStartupSplash: html.includes('apple-touch-startup-image') && html.includes('splash-portrait.png'),
  htmlLikesEnabled:
    html.includes('savane-vitrine-likes-v1') && html.includes('const LIKES_ENABLED ='),
  noDataUriFaviconOnly:
    !html.includes('sizes="64x64" href="data:image') ||
    html.includes('pwa/icon-32.png'),
  swShellCache: sw.includes('savane-vitrine-shell') && sw.includes('manifest.webmanifest'),
  swRegistered: html.includes("register('sw.js'") || sw.length > 100,
  pwaIconsOnDisk: iconsExist,
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, checks, deployDir }, null, 2));
process.exit(ok ? 0 : 1);