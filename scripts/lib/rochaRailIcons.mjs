/**
 * Ícones do menu lateral (rail) — catálogos B2B facet (Savane, Formigres, Rocha, …).
 * PNG preto/transparente → máscara CSS com currentColor (= cor do texto).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { b2bFacetFilterSelector } from './savaneBrand.mjs';

const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalogo', 'assets', 'rocha-rail');

/**
 * Menu lateral — dicionário oficial (8 ícones, fundo #181A1B):
 * | grupo    | rótulo no catálogo   | ficheiro fonte (SVG)                    |
 * |----------|----------------------|-----------------------------------------|
 * | regime   | Regime especial      | icone-incentivo-fiscal-branco           |
 * | desconto | Desc. comercial      | icone-desconto-comercial-branco         |
 * | formato  | Formato              | icone-formatos-branco                   |
 * | linha    | Linha                | icone-acabamento-mao-branco             |
 * | textura  | Textura              | icone-textura-ceramica-branco           |
 * | uso      | Local de uso         | icone-local-uso-branco-v2               |
 * | clear    | Limpar filtros       | icone-limpar-filtros-branco-v2          |
 * | tour     | Tour guiado          | icone-tutorial-journey-branco           |
 * | curtidas | Minhas curtidas      | SVG Lucide (coração) em savaneFilterUi  |
 */
export const ROCHA_RAIL_ICON_FILES = {
  regime: 'rocha-rail-regime.png',
  desconto: 'rocha-rail-desconto.png',
  formato: 'rocha-rail-formato.png',
  linha: 'rocha-rail-linha.png',
  textura: 'rocha-rail-textura.png',
  uso: 'rocha-rail-uso.png',
  clear: 'rocha-rail-clear.png',
  tour: 'rocha-rail-tour.png',
};

/** MD5 dos PNG (64×64) — teste de regressão do dicionário. */
export const ROCHA_RAIL_ICON_MD5 = {
  regime: '64f46e1ec58b5f631a8632eadfcab8f4',
  desconto: '92a6bcb126fa737c99a3c8c920a5336c',
  formato: 'b2553f382f6e39013375182fee718a2f',
  linha: 'bfbe0cc154b97c8fadb06d84772835e3',
  textura: 'd9ee190d298be99a084447bf762d8040',
  uso: 'c1827f459007ccabbd62cb30866529e1',
  clear: '78b57185f946b0e30e7518bf5e3ab0cb',
  tour: '17cf99341b00dd1c9989406705db5b78',
};

function pngToDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

/** @returns {Record<string, string>} grupo → data URI */
export function loadRochaRailIconDataUris() {
  const out = {};
  for (const [group, file] of Object.entries(ROCHA_RAIL_ICON_FILES)) {
    const p = path.join(ASSETS_DIR, file);
    if (fs.existsSync(p)) out[group] = pngToDataUri(p);
  }
  return out;
}

export function rochaRailIconsComplete(icons = {}) {
  const need = ['formato', 'linha', 'textura', 'uso', 'clear'];
  return need.every((k) => Boolean(icons[k]));
}

export const loadB2bFacetRailIconDataUris = loadRochaRailIconDataUris;

export function buildB2bFacetFilterRailIconCss(iconUris = {}, opts = {}) {
  if (!Object.keys(iconUris).length) return '';
  const root = b2bFacetFilterSelector('');
  const rail = b2bFacetFilterSelector(' .savane-filter-rail');
  const railBtn = b2bFacetFilterSelector(' .savane-filter-rail-btn');
  const railIco = b2bFacetFilterSelector(' .savane-filter-rail-ico-img');
  const railLabel = b2bFacetFilterSelector(' .savane-filter-rail-label');
  const railDivider = b2bFacetFilterSelector(' .savane-filter-rail-divider');
  const railBtnActive = b2bFacetFilterSelector(' .savane-filter-rail-btn.is-active');
  const activeAccent = opts.activeAccent || 'var(--accent)';
  const icoHover = [
    ' .savane-filter-rail-btn:hover .savane-filter-rail-ico-img',
    ' .savane-filter-rail-btn.is-open .savane-filter-rail-ico-img',
    ' .savane-filter-rail-btn.is-active .savane-filter-rail-ico-img',
  ]
    .map((suffix) => b2bFacetFilterSelector(suffix))
    .join(',\n    ');
  return `
    ${root} {
      --savane-filter-layer1-w: 208px;
      --savane-graphite-menu: ${'#141414'};
      --savane-graphite-panel: ${'#1f1f1f'};
    }
    ${rail} {
      gap: 2px;
      padding: 14px 0 16px;
    }
    ${railBtn} {
      display: flex;
      flex-direction: row;
      flex-wrap: nowrap;
      align-items: center;
      justify-content: flex-start;
      gap: 12px;
      padding: 11px 14px 11px 12px;
      min-height: 46px;
      box-sizing: border-box;
      text-align: left;
    }
    ${railIco} {
      flex: 0 0 24px;
      width: 24px;
      height: 24px;
      display: block;
      object-fit: contain;
      opacity: .88;
      filter: brightness(0) invert(1);
    }
    ${icoHover} {
      opacity: 1;
    }
    ${railLabel} {
      display: block;
      flex: 1 1 auto;
      min-width: 0;
      font-size: .68rem;
      line-height: 1.25;
      letter-spacing: .05em;
      text-align: left;
    }
    ${railDivider} {
      margin: 8px 12px;
    }
    ${railBtnActive} {
      box-shadow: inset 3px 0 0 ${activeAccent};
    }
  `;
}

/** @deprecated use buildB2bFacetFilterRailIconCss */
export function buildRochaFilterRailIconCss(iconUris = {}) {
  return buildB2bFacetFilterRailIconCss(iconUris, { activeAccent: '#b83226' });
}