#!/usr/bin/env node
/**
 * Baixa logo Savane para scripts/catalogo/assets e deploy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { SAVANE_BASE } from '../lib/savaneCatalog.mjs';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'scripts', 'catalogo', 'assets');
const DEPLOY_ASSETS = path.join(ROOT, 'deploy', 'catalogo-savane', 'assets');
const LOGO_URL = `${SAVANE_BASE}/public/images/logo-footer.png`;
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
  const logoOut = path.join(ASSETS, 'savane-logo.png');
  const girafaOut = path.join(ASSETS, 'savane-girafa.png');
  const logoBytes = await download(LOGO_URL, logoOut);
  const girafaBytes = await download(GIRAFA_URL, girafaOut);
  if (fs.existsSync(path.dirname(DEPLOY_ASSETS))) {
    fs.mkdirSync(DEPLOY_ASSETS, { recursive: true });
    fs.copyFileSync(logoOut, path.join(DEPLOY_ASSETS, 'savane-logo.png'));
    fs.copyFileSync(girafaOut, path.join(DEPLOY_ASSETS, 'savane-girafa.png'));
  }
  console.log(JSON.stringify({ ok: true, logoOut, logoBytes, girafaOut, girafaBytes }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});