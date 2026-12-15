#!/usr/bin/env node
/**
 * Smoke test hub Carmelo Fior + catálogo Arielle (HTML gerado + classificação).
 */
import fs from 'node:fs';
import path from 'node:path';
import { CARMELO_FIOR_MARCAS } from '../lib/carmeloFiorMarcas.mjs';
import { CARMELO_FIOR_DEPLOY_DIR } from '../lib/catalogoCarmeloFiorDeploy.mjs';

const ROOT = process.cwd();

const hubPath = path.join(CARMELO_FIOR_DEPLOY_DIR, 'index.html');
const ariellePath = path.join(CARMELO_FIOR_DEPLOY_DIR, 'marcas', 'arielle', 'index.html');
const classifDir = path.join(ROOT, 'docs', 'imports-local', 'arielle', 'classificacao');

if (!fs.existsSync(hubPath) || !fs.existsSync(ariellePath)) {
  console.error('HTML ausente. Rode: npm run catalogo:publicar-carmelo-fior');
  process.exit(1);
}

const hubHtml = fs.readFileSync(hubPath, 'utf8');
const hasHubGrid = hubHtml.includes('hub-grid') && hubHtml.includes('Grupo Carmelo Fior');
const hasHubTiles = hubHtml.includes('hub-tile') && !hubHtml.includes('hub-card-polo');
const hubLogosOriginais = !hubHtml.includes('brightness(0) invert(1)')
  && hubHtml.includes('#f0f4f7');
const hubMarcaLinks = CARMELO_FIOR_MARCAS.every((m) =>
  hubHtml.includes(`./marcas/${m.slug}/`),
);

const html = fs.readFileSync(ariellePath, 'utf8');
const hasSkin = html.includes('data-skin="arielle"');
const itemCount = (html.match(/"codigo_tintao"/g) || []).length;
const linhaPolida = (html.match(/"linha":"polida"/g) || []).length;
const hasBold = html.includes('"linha":"bold"');
const hasRetificada = html.includes('"linha":"retificada"');
const hasAcabPolida = html.includes('"acabamento_label":"Polida"');
const fabricanteUfSe = html.includes('const FABRICANTE_UF = "SE"');
const fabricanteHintSe = html.includes('Polo SE') && html.includes('(SE)');
const logoPageHeadRight = html.includes('page-head-brand-lockup') && html.includes('page-head-logo');
const hasHubBack = html.includes('site-hub-link') && html.includes('Marcas');
const hasTour =
  html.includes('catalog-tour-overlay') &&
  html.includes('savane-filter-rail-tour') &&
  !html.includes('id="help-tour-fab"');
const hasTexturaBadgeCss = html.includes('pedido-meta-textura');
const hasTexturaLabelJson = html.includes('"textura_label"');
const hasB2bMobileCards = html.includes('catalog-card-b2b') && html.includes('catalog-card-preco');
const hasArielleMobileTableHide = html.includes('html[data-skin="arielle"] .catalog-table-wrap');
const hasCarmeloSplash = html.includes('data-carmelo-marca="arielle"')
  && html.includes('CARMELO_MARCA_SPLASH = true')
  && html.includes('A preparar catálogo');
const noBrokenNestedStyle = !html.includes('<style id="carmelo-marca-accent">')
  && html.includes('/* carmelo-marca-accent */');
const splashChunk = html.includes('/* carmelo-marca-splash */')
  ? html.slice(html.indexOf('/* carmelo-marca-splash */'), html.indexOf('/* carmelo-marca-splash */') + 900)
  : '';
const splashLogosOriginais = splashChunk.length > 0 && !splashChunk.includes('invert(1)');

let classifSummary = null;
if (fs.existsSync(classifDir)) {
  const jsonFiles = fs.readdirSync(classifDir)
    .filter((f) => /^arielle-completo-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .reverse();
  if (jsonFiles[0]) {
    const payload = JSON.parse(fs.readFileSync(path.join(classifDir, jsonFiles[0]), 'utf8'));
    const porLinha = {};
    const porAcab = {};
    for (const row of payload.itens || []) {
      porLinha[row.linha] = (porLinha[row.linha] || 0) + 1;
      const acab = row.acabamento_label || row.formigres_acabamento || '?';
      porAcab[acab] = (porAcab[acab] || 0) + 1;
    }
    classifSummary = { porLinha, porAcab, total: payload.itens?.length || 0 };
  }
}

const ok = hasHubGrid
  && hasHubTiles
  && hubMarcaLinks
  && hasSkin
  && itemCount >= 50
  && linhaPolida === 0
  && hasBold
  && hasRetificada
  && hasAcabPolida
  && fabricanteUfSe
  && fabricanteHintSe
  && logoPageHeadRight
  && hasHubBack
  && hasTour
  && hasTexturaBadgeCss
  && hasTexturaLabelJson
  && hasB2bMobileCards
  && hasArielleMobileTableHide
  && hasCarmeloSplash
  && noBrokenNestedStyle
  && hubLogosOriginais
  && splashLogosOriginais;

console.log(JSON.stringify({
  ok,
  hubPath,
  ariellePath,
  hasHubGrid,
  hasHubTiles,
  hubMarcaLinks,
  hasSkin,
  itemCount,
  linhaPolida,
  hasBold,
  hasRetificada,
  hasAcabPolida,
  fabricanteUfSe,
  fabricanteHintSe,
  logoPageHeadRight,
  hasHubBack,
  hasTour,
  hasTexturaBadgeCss,
  hasTexturaLabelJson,
  hasB2bMobileCards,
  hasArielleMobileTableHide,
  hasCarmeloSplash,
  noBrokenNestedStyle,
  hubLogosOriginais,
  splashLogosOriginais,
  arielleHtmlKb: Math.round(fs.statSync(ariellePath).size / 1024),
  hubKb: Math.round(fs.statSync(hubPath).size / 1024),
  classifSummary,
}, null, 2));

if (!ok) process.exit(1);