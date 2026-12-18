/**
 * Ícones do menu lateral (rail) — catálogo Grupo Rocha.
 * PNG preto/transparente → máscara CSS com currentColor (= cor do texto).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'catalogo', 'assets', 'rocha-rail');

/** Ordem alinhada ao rail: regime, desconto, formato, linha, textura, uso, clear, tour */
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

export function buildRochaFilterRailIconCss(iconUris = {}) {
  if (!Object.keys(iconUris).length) return '';
  const s = 'html[data-skin="rocha"]';
  const perGroup = Object.entries(iconUris)
    .map(([group, uri]) => {
      const safe = String(uri).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `${s} .savane-filter-rail-btn[data-savane-filter-group="${group}"] .savane-filter-rail-ico {
      --rail-ico: url("${safe}");
    }`;
    })
    .join('\n');
  return `
    ${s} {
      --savane-filter-layer1-w: 208px;
    }
    ${s} .savane-filter-rail {
      gap: 2px;
      padding: 14px 0 16px;
    }
    ${s} .savane-filter-rail-btn {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 14px 11px 12px;
      min-height: 46px;
      box-sizing: border-box;
    }
    ${s} .savane-filter-rail-ico {
      flex: 0 0 24px;
      width: 24px;
      height: 24px;
      background-color: currentColor;
      opacity: .92;
      -webkit-mask-image: var(--rail-ico);
      mask-image: var(--rail-ico);
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      -webkit-mask-position: center;
      mask-position: center;
      -webkit-mask-size: contain;
      mask-size: contain;
    }
    ${s} .savane-filter-rail-btn:hover .savane-filter-rail-ico,
    ${s} .savane-filter-rail-btn.is-open .savane-filter-rail-ico,
    ${s} .savane-filter-rail-btn.is-active .savane-filter-rail-ico {
      opacity: 1;
    }
    ${s} .savane-filter-rail-label {
      flex: 1 1 auto;
      min-width: 0;
      font-size: .68rem;
      line-height: 1.25;
      letter-spacing: .05em;
    }
    ${s} .savane-filter-rail-divider {
      margin: 8px 12px;
    }
    ${perGroup}
  `;
}