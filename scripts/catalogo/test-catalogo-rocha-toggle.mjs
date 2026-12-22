#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROCHA_RAIL_ICON_FILES, ROCHA_RAIL_ICON_MD5 } from '../lib/rochaRailIcons.mjs';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-rocha', 'index.html');
if (!fs.existsSync(htmlPath)) {
  console.error('HTML em falta — rode npm run catalogo:html-rocha');
  process.exit(1);
}
const html = fs.readFileSync(htmlPath, 'utf8');
const checks = {
  skinRocha: html.includes('data-skin="rocha"'),
  noMaterialToggle: !html.includes('id="rocha-material-toggle"'),
  noToggleJs: !html.includes('initRochaMaterialToggle'),
  formatoGuide: html.includes('Referência de tamanhos') && html.includes('B2B_FORMATO_GUIDE_SRC'),
  linhaFacet: html.includes('data-savane-linha') && /Mármore|marmore/.test(html),
  galeriaAmbiente: /"tipo":"ambiente"|tipo: 'ambiente'/.test(html),
  cardUsaPeca: /loft-cinza-ext-f1/.test(html),
  singleCatalogSection: html.includes('linha-catalogo') || html.includes('acc-linha'),
  railIcons:
    html.includes('savane-filter-rail-ico-img') && html.includes('data-savane-filter-group="formato"'),
  usoQuadrado: html.includes('pedido-meta-uso-sq'),
  refAspen: /aspen:61x116|Aspen|820861/.test(html) && html.includes('820861'),
};

const assetsDir = path.join(process.cwd(), 'scripts', 'catalogo', 'assets', 'rocha-rail');
for (const [group, file] of Object.entries(ROCHA_RAIL_ICON_FILES)) {
  const p = path.join(assetsDir, file);
  const want = ROCHA_RAIL_ICON_MD5[group];
  const md5 = crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
  checks[`railIcon_${group}`] = !want || md5 === want;
}
const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, htmlPath, checks }, null, 2));
process.exit(ok ? 0 : 1);