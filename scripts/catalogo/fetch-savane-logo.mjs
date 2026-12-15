#!/usr/bin/env node
/**
 * Assets Savane (brandbook) — logotipo horizontal preferencial + ícone girafa.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SAVANE_BASE } from '../lib/savaneCatalog.mjs';
import { SAVANE_BRAND } from '../lib/savaneBrand.mjs';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'scripts', 'catalogo', 'assets');
const DEPLOY_ASSETS = path.join(ROOT, 'deploy', 'catalogo-savane', 'assets');
const TEXT_LOGO_URL = `${SAVANE_BASE}/public/images/logo-footer.png`;
const LOGO_BRANCO_URL = `${SAVANE_BASE}/public/images/logo-branco.png`;
const GIRAFA_URL = `${SAVANE_BASE}/public/images/favicons/apple-icon-180x180.png`;
const FAVICON_32_URL = `${SAVANE_BASE}/public/images/favicons/favicon-32x32.png`;
const FAVICON_16_URL = `${SAVANE_BASE}/public/images/favicons/favicon-16x16.png`;

async function download(url, out) {
  const res = await fetch(url, { headers: { 'User-Agent': 'P38-ERP-catalogo/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(out, buf);
  return buf.length;
}

async function main() {
  fs.mkdirSync(ASSETS, { recursive: true });
  const lockupSrc = path.join(ASSETS, 'savane-logo-horizontal.jpg');
  const lockupOut = path.join(ASSETS, SAVANE_BRAND.logoFile);
  if (!fs.existsSync(lockupSrc)) {
    throw new Error(
      'Coloque savane-logo-horizontal.jpg em scripts/catalogo/assets (versão preferencial do brandbook).',
    );
  }
  await sharp(lockupSrc).png({ compressionLevel: 9 }).toFile(lockupOut);
  const textLogoOut = path.join(ASSETS, 'savane-logo.png');
  const logoBrancoOut = path.join(ASSETS, SAVANE_BRAND.logoWhiteFile);
  await download(TEXT_LOGO_URL, textLogoOut);
  await download(LOGO_BRANCO_URL, logoBrancoOut);
  const girafaSrc = path.join(ASSETS, SAVANE_BRAND.girafaFile);
  if (!fs.existsSync(girafaSrc)) {
    try {
      await download(GIRAFA_URL, girafaSrc);
    } catch {
      /* brandbook JPG preferível */
    }
  }
  const iconOut = path.join(ASSETS, SAVANE_BRAND.girafaIconFile);
  const favOut = path.join(ASSETS, SAVANE_BRAND.faviconFile);
  const favLgOut = path.join(ASSETS, SAVANE_BRAND.faviconLgFile);
  try {
    await download(FAVICON_32_URL, favOut);
    await sharp(favOut).resize(64, 64, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toFile(favLgOut);
  } catch {
    if (fs.existsSync(girafaSrc)) {
      await sharp(girafaSrc).resize(192, 192, { fit: 'cover', position: 'centre' }).png().toFile(iconOut);
      await sharp(iconOut).resize(32, 32).toFile(favOut);
    }
  }
  if (fs.existsSync(girafaSrc) && !fs.existsSync(iconOut)) {
    await sharp(girafaSrc).resize(192, 192, { fit: 'cover', position: 'centre' }).png().toFile(iconOut);
  }
  try {
    const fav16 = path.join(ASSETS, 'savane-favicon-16.png');
    await download(FAVICON_16_URL, fav16);
  } catch { /* opcional */ }
  if (fs.existsSync(path.dirname(DEPLOY_ASSETS))) {
    fs.mkdirSync(DEPLOY_ASSETS, { recursive: true });
    fs.copyFileSync(lockupOut, path.join(DEPLOY_ASSETS, SAVANE_BRAND.logoFile));
    if (fs.existsSync(textLogoOut)) fs.copyFileSync(textLogoOut, path.join(DEPLOY_ASSETS, 'savane-logo.png'));
    if (fs.existsSync(logoBrancoOut)) fs.copyFileSync(logoBrancoOut, path.join(DEPLOY_ASSETS, SAVANE_BRAND.logoWhiteFile));
    for (const f of [SAVANE_BRAND.girafaFile, SAVANE_BRAND.girafaIconFile, SAVANE_BRAND.faviconFile, SAVANE_BRAND.faviconLgFile]) {
      const p = path.join(ASSETS, f);
      if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DEPLOY_ASSETS, f));
    }
  }
  console.log(JSON.stringify({
    ok: true,
    lockupOut,
    lockupBytes: fs.statSync(lockupOut).size,
    iconOut: fs.existsSync(iconOut) ? iconOut : null,
    favOut: fs.existsSync(favOut) ? favOut : null,
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});