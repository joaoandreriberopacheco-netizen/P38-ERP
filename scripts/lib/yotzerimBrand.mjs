import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'catalogo', 'assets', 'yotzerim');

export const YOTZERIM_PLATFORM_NAME = 'Yotzerim';
export const YOTZERIM_TAGLINE = 'Catálogo & Pedidos';

export function yotzerimAssetPath(name) {
  return path.join(ASSETS, name);
}

export function loadYotzerimImageDataUri(filename) {
  const p = yotzerimAssetPath(filename);
  if (!fs.existsSync(p)) return '';
  const buf = fs.readFileSync(p);
  const ext = path.extname(p).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

/** Losango modular — cores camaleão via CSS (--yotzerim-symbol-*). */
export function buildYotzerimSymbolSvgHtml({ size = 28 } = {}) {
  const w = Number(size) || 28;
  return (
    `<svg class="yotzerim-symbol-svg" viewBox="0 0 48 48" width="${w}" height="${w}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" focusable="false">` +
    '<defs><clipPath id="yotzerim-diamond-clip"><polygon points="24,1 47,24 24,47 1,24"/></clipPath></defs>' +
    '<g clip-path="url(#yotzerim-diamond-clip)">' +
    '<rect class="yotzerim-tile yotzerim-tile--light" x="4" y="4" width="40" height="7"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--light" x="4" y="37" width="40" height="7"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--light" x="4" y="11" width="7" height="26"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--light" x="37" y="11" width="7" height="26"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--main" x="11" y="11" width="26" height="6"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--main" x="11" y="31" width="26" height="6"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--main" x="11" y="17" width="6" height="14"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--main" x="31" y="17" width="6" height="14"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--accent" x="17" y="19" width="8" height="8"/>' +
    '<rect class="yotzerim-tile yotzerim-tile--main" x="25" y="21" width="6" height="6"/>' +
    '</g></svg>'
  );
}

export function buildYotzerimMenuIconHtml() {
  return `<span class="yotzerim-masthead-menu-icon" aria-hidden="true">${buildYotzerimSymbolSvgHtml({ size: 26 })}</span>`;
}

export function buildYotzerimMastheadMenuBtnHtml() {
  return (
    `<button type="button" class="savane-masthead-menu-btn yotzerim-masthead-menu-btn" id="savane-masthead-menu-btn" aria-expanded="false" aria-controls="savane-filter-sidebar" aria-label="Abrir menu de filtros">` +
    buildYotzerimMenuIconHtml() +
    '</button>'
  );
}

export function buildYotzerimB2bFacetFilterFabHtml() {
  return (
    `<button type="button" class="b2b-facet-filter-fab yotzerim-facet-filter-fab" id="b2b-facet-filter-fab" aria-expanded="false" aria-controls="savane-filter-sidebar" aria-label="Abrir menu de filtros" hidden>` +
    buildYotzerimMenuIconHtml() +
    '</button>'
  );
}

export function buildYotzerimDualSplashLoaderHtml({ clientLogo, clientName }) {
  const platformLogo = loadYotzerimImageDataUri('yotzerim-logo-light.png');
  const platformMark = platformLogo
    ? `<img class="yotzerim-splash-platform-logo" src="${platformLogo}" alt="${YOTZERIM_PLATFORM_NAME}" width="280" height="72" />`
    : `<p class="yotzerim-splash-platform-fallback">${YOTZERIM_PLATFORM_NAME}</p>`;
  const clientBlock = clientLogo
    ? `<img class="yotzerim-splash-client-logo" src="${clientLogo}" alt="${clientName || 'Catálogo'}" width="220" height="56" />`
    : '';
  return (
    `<div class="yotzerim-splash-lockup load-brand-lockup" aria-hidden="true">` +
    platformMark +
    `<p class="yotzerim-splash-tagline">${YOTZERIM_TAGLINE}</p>` +
    '<span class="yotzerim-splash-join" aria-hidden="true">×</span>' +
    clientBlock +
    '</div>'
  );
}

export function buildYotzerimChromeCss() {
  return `
    html[data-yotzerim-chrome="1"] {
      --yotzerim-symbol-main: var(--text-strong, #14171A);
      --yotzerim-symbol-accent: var(--accent, #C85A32);
      --yotzerim-symbol-light: var(--surface, #FFFFFF);
      --yotzerim-graphite: #14171A;
      --yotzerim-terracotta: #C85A32;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-tile--main { fill: var(--yotzerim-symbol-main); }
    html[data-yotzerim-chrome="1"] .yotzerim-tile--accent { fill: var(--yotzerim-symbol-accent); }
    html[data-yotzerim-chrome="1"] .yotzerim-tile--light { fill: var(--yotzerim-symbol-light); }
    html[data-yotzerim-chrome="1"] .savane-masthead-menu-btn.yotzerim-masthead-menu-btn,
    html[data-yotzerim-chrome="1"] .b2b-facet-filter-fab.yotzerim-facet-filter-fab {
      padding: 6px 8px;
      min-width: 44px;
      min-height: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-masthead-menu-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
    html[data-yotzerim-chrome="1"] .savane-masthead-menu-btn.yotzerim-masthead-menu-btn .savane-masthead-menu-icon,
    html[data-yotzerim-chrome="1"] .b2b-facet-filter-fab .savane-masthead-menu-icon {
      display: none !important;
    }
    html[data-yotzerim-chrome="1"] .savane-masthead-menu-btn.yotzerim-masthead-menu-btn.is-open .yotzerim-symbol-svg {
      transform: scale(0.92);
      opacity: 0.85;
    }
    html[data-yotzerim-chrome="1"] body.is-loading .load-overlay {
      background: linear-gradient(165deg, #ffffff 0%, #f6f7f8 48%, #eef0f2 100%);
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-lockup {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      text-align: center;
      padding: 8px 16px 4px;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-platform-logo {
      width: min(280px, 78vw);
      height: auto;
      object-fit: contain;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-tagline {
      margin: 0;
      font-size: 0.68rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #4A5058;
      font-weight: 500;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-join {
      font-size: 1.25rem;
      line-height: 1;
      color: #9ca3af;
      font-weight: 300;
      margin: 4px 0;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-client-logo {
      width: min(220px, 64vw);
      height: auto;
      object-fit: contain;
    }
    html[data-yotzerim-chrome="1"] .yotzerim-splash-platform-fallback {
      margin: 0;
      font-family: Georgia, 'Playfair Display', serif;
      font-size: 1.75rem;
      color: #14171A;
    }
    html[data-yotzerim-chrome="1"] body.is-loading #load-squares { display: none !important; }
    html[data-yotzerim-chrome="1"] .load-hint { color: #52525b; font-weight: 500; }
  `;
}