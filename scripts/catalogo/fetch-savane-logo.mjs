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
const URL = `${SAVANE_BASE}/public/images/logo-footer.png`;

async function main() {
  const res = await fetch(URL, { headers: { 'User-Agent': 'P38-ERP-catalogo/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${URL}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(ASSETS, { recursive: true });
  const out = path.join(ASSETS, 'savane-logo.png');
  fs.writeFileSync(out, buf);
  if (fs.existsSync(path.dirname(DEPLOY_ASSETS))) {
    fs.mkdirSync(DEPLOY_ASSETS, { recursive: true });
    fs.copyFileSync(out, path.join(DEPLOY_ASSETS, 'savane-logo.png'));
  }
  console.log(JSON.stringify({ ok: true, out, bytes: buf.length }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});