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
const GIRAFA_URL = `${SAVANE_BASE}/public/images/favicons/apple-icon-180x180.png`;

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
  const girafaOut = path.join(ASSETS, SAVANE_BRAND.girafaFile);
  let girafaBytes = 0;
  try {
    girafaBytes = await download(GIRAFA_URL, girafaOut);
  } catch {
    /* opcional */
  }
  if (fs.existsSync(path.dirname(DEPLOY_ASSETS))) {
    fs.mkdirSync(DEPLOY_ASSETS, { recursive: true });
    fs.copyFileSync(lockupOut, path.join(DEPLOY_ASSETS, SAVANE_BRAND.logoFile));
    if (fs.existsSync(girafaOut)) fs.copyFileSync(girafaOut, path.join(DEPLOY_ASSETS, path.basename(girafaOut)));
  }
  console.log(JSON.stringify({
    ok: true,
    lockupOut,
    lockupBytes: fs.statSync(lockupOut).size,
    girafaOut: girafaBytes ? girafaOut : null,
    girafaBytes,
  }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});