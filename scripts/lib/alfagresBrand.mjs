/**
 * Alfagrês — vermelho paixão, platina e carvão (site oficial).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'catalogo', 'assets');

export const ALFAGRES_BRAND = {
  primary: '#eb3137',
  primaryDark: '#d9151b',
  primaryRgb: '235,49,55',
  charcoal: '#343434',
  charcoalDeep: '#1a1a1a',
  charcoalRgb: '52,52,52',
  platina: '#e8eaed',
  platinaMuted: '#d0d0d0',
  text: '#4a4a4a',
  textStrong: '#1f1f1f',
  muted: '#6a6a6a',
  surface: '#ffffff',
  demoBg: '#e8eaed',
  splashBg:
    'radial-gradient(ellipse 110% 70% at 8% 0%, rgba(235,49,55,.12) 0%, transparent 52%), radial-gradient(ellipse 80% 60% at 92% 100%, rgba(52,52,52,.08) 0%, transparent 48%), linear-gradient(165deg, #f4f5f7 0%, #e8eaed 100%)',
  logoFile: 'alfagres-logo.png',
  favicon32File: 'alfagres-favicon-32.png',
  favicon64File: 'alfagres-favicon-64.png',
};

export function alfagresLogoPath() {
  return path.join(ASSETS, ALFAGRES_BRAND.logoFile);
}

export function alfagresMarkPath() {
  return path.join(ASSETS, 'alfagres-mark.svg');
}

/** Mobile: símbolo vermelho + «Alfagrês» lado a lado; desktop mantém PNG completo. */
export function buildAlfagresMastheadLogoLinkInner({ fullLogoSrc, markSrc, lockupCls, logoAlt }) {
  return (
    '<img class="' +
    lockupCls +
    ' alfagres-masthead-lockup-full" src="' +
    fullLogoSrc +
    '" alt="' +
    logoAlt +
    '" width="200" height="45" />' +
    '<span class="alfagres-masthead-lockup-h" aria-hidden="true">' +
    '<img class="alfagres-masthead-mark" src="' +
    markSrc +
    '" alt="" width="48" height="40" decoding="async" />' +
    '<span class="alfagres-masthead-wordmark">Alfagrês</span>' +
    '</span>'
  );
}

export function alfagresFormatoGuidePath() {
  return path.join(ASSETS, 'alfagres-referencia-formatos.jpg');
}

export function alfagresFaviconPath() {
  return path.join(ASSETS, ALFAGRES_BRAND.favicon32File);
}

export function alfagresFaviconLgPath() {
  return path.join(ASSETS, ALFAGRES_BRAND.favicon64File);
}

export function buildAlfagresFaviconLinksHtml(favicon32DataUri, favicon64DataUri) {
  const lg = favicon64DataUri || favicon32DataUri;
  const sm = favicon32DataUri || favicon64DataUri;
  if (!sm && !lg) return '';
  return [
    lg ? `<link rel="icon" type="image/png" sizes="180x180" href="${lg}" />` : '',
    sm ? `<link rel="icon" type="image/png" sizes="32x32" href="${sm}" />` : '',
    lg ? `<link rel="shortcut icon" href="${lg}" />` : '',
  ]
    .filter(Boolean)
    .join('\n  ');
}

export function buildAlfagresBrandAccentCss() {
  const b = ALFAGRES_BRAND;
  return `html[data-skin="alfagres"] {
  font-family: "Inter", "Montserrat", "Segoe UI", system-ui, -apple-system, sans-serif;
  --accent: ${b.primary};
  --accent-bright: ${b.primaryDark};
  --accent-dim: ${b.primary};
  --accent-deep: ${b.charcoalDeep};
  --accent-hover: ${b.primaryDark};
  --accent-muted: rgba(${b.primaryRgb}, .11);
  --accent-soft: rgba(${b.primaryRgb}, .17);
  --accent-glow: rgba(${b.primaryRgb}, .2);
  --accent-border: rgba(${b.primaryRgb}, .28);
  --text-strong: ${b.textStrong};
  --muted: ${b.muted};
  --bg: ${b.demoBg};
  --surface: ${b.surface};
  --surface-2: ${b.platina};
}
html[data-skin="alfagres"] body {
  background: ${b.demoBg};
  color: ${b.text};
}
html[data-skin="alfagres"] .acc-title,
html[data-skin="alfagres"] .b2b-facet-masthead-logo,
html[data-skin="alfagres"] .savane-filter-group-title {
  font-family: "Montserrat", "Inter", sans-serif;
  letter-spacing: .02em;
}
html[data-skin="alfagres"] .catalog-textura-badge,
html[data-skin="alfagres"] .b2b-filter-tag.is-on {
  background: rgba(${b.primaryRgb}, .12);
  color: ${b.primaryDark};
  border-color: rgba(${b.primaryRgb}, .22);
}`;
}

export function buildAlfagresB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="alfagres"');
}

export function buildAlfagresCatalogLayoutCss() {
  const b = ALFAGRES_BRAND;
  const s = 'html[data-skin="alfagres"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-masthead-tools {
      background: ${b.charcoal};
    }
    ${s} .b2b-facet-masthead {
      background: ${b.charcoal};
    }
    ${s} .btn-primary {
      background: ${b.primary};
      border-color: ${b.primary};
      color: #fff;
    }
    ${s} .btn-primary:hover {
      background: ${b.primaryDark};
      border-color: ${b.primaryDark};
    }
    ${s} .savane-masthead-menu-btn {
      background: ${b.primary};
    }
    ${s} .savane-masthead-menu-btn:hover,
    ${s} .savane-masthead-menu-btn.is-open {
      background: ${b.primaryDark};
    }
    ${s} .b2b-facet-filter-fab {
      background: ${b.primary};
    }
    ${s} .b2b-facet-filter-fab:hover {
      background: ${b.primaryDark};
    }
    ${s} .alfagres-masthead-lockup-h {
      display: none;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    ${s} .alfagres-masthead-mark {
      flex: 0 0 auto;
      width: 46px;
      height: auto;
      display: block;
    }
    ${s} .alfagres-masthead-wordmark {
      font-family: "Montserrat", "Inter", sans-serif;
      font-weight: 700;
      font-size: clamp(1.05rem, 4.2vw, 1.35rem);
      letter-spacing: 0.04em;
      color: #fff;
      line-height: 1.05;
      white-space: nowrap;
    }
    ${s} .alfagres-masthead-lockup-full {
      max-height: 48px;
      width: auto;
      filter: brightness(0) invert(1);
    }
    ${s} .b2b-facet-masthead-logo img {
      max-height: 42px;
      width: auto;
      filter: brightness(0) invert(1);
    }
    @media (max-width: 899px) {
      ${s} .alfagres-masthead-lockup-full {
        display: none !important;
      }
      ${s} .alfagres-masthead-lockup-h {
        display: flex;
      }
      ${s} .savane-masthead-logo .savane-masthead-logo-link {
        padding-top: 8px;
        padding-bottom: 8px;
      }
    }
    @media (min-width: 900px) {
      ${s} .alfagres-masthead-lockup-h {
        display: none !important;
      }
    }
    ${s} .load-logo-alfagres img {
      max-width: min(260px, 70vw);
      height: auto;
    }
    ${s} .catalog-card-thumb-btn,
    ${s} .catalog-card-thumb-btn .pedido-card-thumb,
    ${s} .catalog-card-thumb-btn img {
      border-radius: 0 !important;
    }
    ${s} .catalog-card-thumb-btn .pedido-card-thumb {
      object-fit: contain;
    }
    ${s} .savane-filter-tag--legend .savane-filter-tag-badge {
      background: ${b.primary};
      color: #fff;
    }
    ${s} .catalog-card-alfagres-spec {
      width: 100%;
      margin-top: 6px;
    }
    ${s} .catalog-card-alfagres-fmt-uso {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      gap: 10px;
      min-height: 30px;
    }
    ${s} .catalog-card-alfagres-fmt {
      flex: 1 1 auto;
      min-width: 0;
      text-align: left;
    }
    ${s} .catalog-card-alfagres-uso {
      flex: 0 0 36px;
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }
    ${s} .catalog-card-alfagres-uso .pedido-meta-uso-sq {
      margin: 0;
    }
    ${s} .catalog-card-alfagres-uso-ph {
      visibility: hidden;
      pointer-events: none;
    }
    ${s} .catalog-card-alfagres-textura-row {
      margin-top: 6px;
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
    }
    ${s} .catalog-card-alfagres-textura-row .pedido-meta-textura {
      margin-left: 0;
    }
    ${s} .catalog-card-carmelo .pedido-card-title.catalog-title-versalete,
    ${s} .catalog-card-carmelo .pedido-row-title-line .catalog-title-versalete {
      font-size: 1.08rem;
      line-height: 1.32;
    }
    ${s} .catalog-card-alfagres-fmt .pedido-meta-formato {
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: 0.04em;
    }
  `;
}