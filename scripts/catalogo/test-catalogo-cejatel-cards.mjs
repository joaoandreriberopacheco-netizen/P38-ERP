#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const htmlPath = path.join(ROOT, 'deploy', 'catalogo-cejatel', 'catalogo.html');

if (!fs.existsSync(htmlPath)) {
  console.error('HTML em falta — rode npm run catalogo:publicar-cejatel');
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf8');

const checks = {
  b2bFacetCardSkinsCejatel:
    html.includes('function b2bFacetCardSkins') && html.includes("CATALOG_SKIN === 'cejatel'"),
  badgeRowFn: html.includes('renderCatalogCardBadgeRow'),
  usoSquare: html.includes('pedido-meta-uso-sq'),
  texturaPill: html.includes('pedido-meta-textura'),
  linhaBadge: html.includes('pedido-meta-linha-text'),
  consolidadoMarca: html.includes('pedido-meta-marca') && html.includes('CEJATEL_CONSOLIDADO'),
  noHubLink: !html.includes('class="b2b-facet-hub-link"'),
  singleCatalog: !html.includes('hub-grid'),
  richCard: html.includes('catalog-card-carmelo') && html.includes('B2B_RICH_CARD = true'),
  formatoGuide: html.includes('id="b2b-formato-guide"'),
  facetSidebar: html.includes('id="savane-filter-sidebar"'),
  splashCejatel: html.includes('data-cejatel-marca') && html.includes('load-logo-cejatel'),
  tourWelcomeCejatel:
    html.includes('Bem-vindo ao catálogo Cejatel') &&
    !html.includes('Bem-vindo ao catálogo Formigres'),
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, htmlPath, checks }, null, 2));
process.exit(ok ? 0 : 1);