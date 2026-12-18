#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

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
const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, htmlPath, checks }, null, 2));
process.exit(ok ? 0 : 1);