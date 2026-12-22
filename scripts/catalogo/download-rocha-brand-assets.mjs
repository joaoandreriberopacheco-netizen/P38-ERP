#!/usr/bin/env node
/**
 * Baixa logotipos e favicon oficiais do portal Grupo Rocha.
 * npm run catalogo:rocha-brand-assets
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  ROCHA_BRAND,
  rochaFaviconLgPath,
  rochaFaviconPath,
  rochaLogoMastheadPath,
  rochaLogoPath,
} from '../lib/rochaBrand.mjs';

const BASE = 'https://www.portalgruporocha.com.br';
const ASSETS = path.dirname(rochaLogoPath());

const FILES = [
  [rochaLogoPath(), 'img/logos/logo-vermelho.svg'],
  [rochaLogoMastheadPath(), 'img/logos/logo.svg'],
  [path.join(ASSETS, ROCHA_BRAND.logoCeramicaFile), 'img/logos/logo-ceramica.png'],
  [path.join(ASSETS, ROCHA_BRAND.logoPorcelanatoFile), 'img/logos/logo-porcelanato.png'],
  [rochaFaviconPath(), 'favicon-32x32.png?v=7'],
  [rochaFaviconLgPath(), 'apple-touch-icon.png?v=7'],
];

async function main() {
  fs.mkdirSync(ASSETS, { recursive: true });
  for (const [out, rel] of FILES) {
    const url = `${BASE}/${rel}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'P38-ERP-catalogo/1.0' } });
    if (!res.ok) {
      console.error(`FAIL ${res.status} ${url}`);
      process.exitCode = 1;
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(out, buf);
    console.log(`OK ${path.basename(out)} (${buf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});