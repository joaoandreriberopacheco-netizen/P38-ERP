/**
 * Identidade Savane — brandbook v0.1 (abr/2023) + site digital.
 * Preto #373435, logotipo horizontal, Montserrat corpo, destaques em caixa alta.
 */
import path from 'node:path';
import {
  B2B_MQ_DESKTOP_LARGE,
  B2B_MQ_DESKTOP_TABLET,
  B2B_MQ_MOBILE_LIKE,
} from './b2bCatalogViewport.mjs';

export const SAVANE_BRAND = {
  /** Brandbook — cor primária atemporal */
  black: '#373435',
  blackRgb: '55,52,53',
  /** Ícone girafa (logo) */
  terracotta: '#b05b20',
  terracottaBright: '#7b3a00',
  terracottaRgb: '176,91,32',
  /** Site savane.com.br — header */
  siteHeaderBlack: '#1d1d1b',
  siteHeaderOchre: '#8b5a2b',
  siteHeaderOchreDark: '#7b4614',
  /** Site digital */
  digitalTeal: '#0a938b',
  gold: '#c49c5e',
  demoBg: '#f5f2ef',
  splashBg: 'linear-gradient(165deg, #faf9f7 0%, #f0ebe4 55%, #e8f5f3 100%)',
  text: '#373435',
  logoFile: 'savane-logo-lockup.png',
  /** Site — header em fundo escuro */
  logoWhiteFile: 'savane-logo-branco.png',
  girafaFile: 'savane-girafa-terracota.jpg',
  girafaIconFile: 'savane-girafa-icon.png',
  faviconFile: 'savane-favicon.png',
  /** Aba do browser — maior que 32px */
  faviconLgFile: 'savane-favicon-64.png',
};

const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');

export function savaneLogoPath() {
  return path.join(ASSETS, SAVANE_BRAND.logoFile);
}

export function savaneLogoWhitePath() {
  return path.join(ASSETS, SAVANE_BRAND.logoWhiteFile);
}

export function savaneGirafaPath() {
  return path.join(ASSETS, SAVANE_BRAND.girafaFile);
}

export function savaneGirafaIconPath() {
  return path.join(ASSETS, SAVANE_BRAND.girafaIconFile);
}

export function savaneFaviconPath() {
  return path.join(ASSETS, SAVANE_BRAND.faviconFile);
}

export function savaneFaviconLgPath() {
  return path.join(ASSETS, SAVANE_BRAND.faviconLgFile);
}

/** Favicon cerâmica Savane — HTML embutido (clássico) ou paths PWA na vitrine. */
export function buildSavaneFaviconLinksHtml(favicon32DataUri, favicon64DataUri, opts = {}) {
  if (opts.vitrinePwaHeadHtml) {
    return opts.vitrinePwaHeadHtml;
  }
  const lg = favicon64DataUri || favicon32DataUri;
  const sm = favicon32DataUri || favicon64DataUri;
  if (!sm && !lg) return '';
  return [
    lg ? `<link rel="icon" type="image/png" sizes="64x64" href="${lg}" />` : '',
    sm ? `<link rel="icon" type="image/png" sizes="32x32" href="${sm}" />` : '',
    lg ? `<link rel="shortcut icon" href="${lg}" />` : '',
  ].filter(Boolean).join('\n  ');
}

export function buildSavaneBrandAccentCss() {
  const b = SAVANE_BRAND;
  return `html[data-skin="savane"] {
  font-family: "Montserrat", "Segoe UI", system-ui, -apple-system, sans-serif;
  --accent: ${b.terracotta};
  --accent-bright: ${b.terracottaBright};
  --accent-dim: ${b.terracotta};
  --accent-deep: ${b.terracottaBright};
  --accent-hover: ${b.terracottaBright};
  --accent-muted: rgba(${b.terracottaRgb}, .1);
  --accent-soft: rgba(${b.terracottaRgb}, .16);
  --accent-glow: rgba(${b.terracottaRgb}, .24);
  --accent-ring: rgba(${b.terracottaRgb}, .22);
  --accent-border: rgba(${b.terracottaRgb}, .35);
  --savane-gold: ${b.gold};
  --savane-chumbo: ${b.black};
  --savane-teal: ${b.digitalTeal};
  --text-strong: ${b.text};
}`;
}

export function buildSavaneSplashCss() {
  const b = SAVANE_BRAND;
  return `
    html[data-savane-splash="1"] body.is-loading .load-overlay {
      background: ${b.siteHeaderBlack};
    }
    html[data-savane-splash="1"] #load-squares { display: none !important; }
    html[data-savane-splash="1"] .load-hint {
      color: rgba(255,255,255,.88);
      font-weight: 600;
      letter-spacing: .06em;
      text-transform: uppercase;
      font-size: .72rem;
    }
    html[data-savane-splash="1"] .load-brand-lockup {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin: 0 auto 14px;
      max-width: min(300px, 82vw);
    }
    html[data-savane-splash="1"] .load-logo-savane img {
      height: auto;
      width: min(300px, 78vw);
      max-height: 72px;
      object-fit: contain;
    }
  `;
}

/** Mesmas regras de cards/pedido da Savane, com seletor `data-skin` noutra marca (ex. Cejatel vitrine). */
export function buildB2bSavaneParityLayoutCss(skin, heroBgDataUri = '') {
  const raw = buildSavaneB2bLayoutCss(heroBgDataUri);
  if (skin === 'savane') return raw;
  return raw.replaceAll('html[data-skin="savane"]', `html[data-skin="${skin}"]`);
}

/** Chrome facet vitrine Cejatel — masthead/menu; cards vêm de {@link buildB2bSavaneParityLayoutCss}. */
export function buildCejatelVitrineChromeCss() {
  const s = 'html[data-skin="cejatel"]';
  return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(s)}
    ${B2B_CLEAN_MASTHEAD_TOOLS(s)}
    ${s} { --savane-filter-layer2-w: 300px; }
    ${carmeloMarcaLeanChromeCss(s)}
    ${carmeloMarcaWatercolorCss(s)}`;
}

/** Layout mobile + cards B2B — catálogo Savane Cerâmica. */
export function buildSavaneB2bLayoutCss(heroBgDataUri = '') {
  const s = 'html[data-skin="savane"]';
  const b = SAVANE_BRAND;
  const heroBg = heroBgDataUri
    ? `linear-gradient(115deg, rgba(29,29,27,.78) 0%, rgba(123,70,20,.52) 55%, rgba(29,29,27,.65) 100%), url(${heroBgDataUri})`
    : `linear-gradient(125deg, ${b.siteHeaderBlack} 0%, ${b.siteHeaderOchreDark} 48%, ${b.siteHeaderBlack} 100%)`;
  return `
    ${s} .savane-masthead {
      display: flex;
      align-items: stretch;
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: 0 4px 20px rgba(0,0,0,.22);
    }
    ${s} .savane-masthead-logo {
      flex: 1 1 52%;
      min-width: 0;
      display: flex;
      align-items: stretch;
      background: ${b.siteHeaderBlack};
      padding: 0;
    }
    ${s} .savane-masthead--lean:not(.savane-masthead--brand-dark) .savane-masthead-logo {
      flex: 1 1 auto;
      width: 100%;
      background: #fff;
    }
    ${s} .savane-masthead--lean {
      flex-direction: row;
    }
    ${s} .savane-masthead--lean:not(.savane-masthead--brand-dark) {
      box-shadow: 0 1px 0 rgba(0,0,0,.08);
    }
    ${s} .savane-masthead--lean.savane-masthead--brand-dark {
      background: ${b.siteHeaderBlack};
      box-shadow: 0 4px 20px rgba(0,0,0,.22);
    }
    ${s} .savane-masthead--lean.savane-masthead--brand-dark .savane-masthead-logo {
      flex: 1 1 auto;
      width: 100%;
      background: ${b.siteHeaderBlack};
    }
    ${s} .savane-masthead--lean .savane-masthead-lockup,
    ${s} .savane-masthead--lean .savane-masthead-lockup-white {
      max-height: 42px;
      filter: none;
    }
    ${s} .savane-masthead-menu-btn {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      min-width: 52px;
      border: 0;
      padding: 0;
      cursor: pointer;
      background: ${b.siteHeaderOchre};
      color: #fff;
      transition: background .15s ease, filter .15s ease;
    }
    ${s} .savane-masthead-menu-btn:hover,
    ${s} .savane-masthead-menu-btn.is-open {
      background: ${b.siteHeaderOchreDark};
    }
    ${s} .savane-masthead-menu-icon {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 5px;
      width: 22px;
    }
    ${s} .savane-masthead-menu-icon span {
      display: block;
      height: 2px;
      border-radius: 1px;
      background: currentColor;
    }
    ${s} .savane-masthead-menu-icon span:nth-child(1) { width: 22px; }
    ${s} .savane-masthead-menu-icon span:nth-child(2) { width: 16px; }
    ${s} .savane-masthead-menu-icon span:nth-child(3) { width: 20px; }
    ${s} .savane-masthead-logo .savane-masthead-logo-link {
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      padding: 12px 14px;
      min-width: 0;
    }
    ${s} .savane-masthead-logo-link {
      display: block;
      line-height: 0;
      max-width: 100%;
    }
    ${s} .savane-masthead-lockup {
      display: block;
      height: auto;
      max-height: 40px;
      width: auto;
      max-width: min(200px, 92%);
      object-fit: contain;
      object-position: left center;
    }
    ${s} .savane-masthead-lockup-white {
      max-height: 38px;
      filter: none;
    }
    ${s} .savane-masthead-tools {
      flex: 1 1 48%;
      min-width: 0;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 10px 12px;
      background: ${b.siteHeaderOchre};
    }
    ${s} .savane-masthead-tools .site-hub-link {
      color: #fff;
      font-size: .72rem;
      font-weight: 600;
      text-decoration: none;
      text-transform: uppercase;
      letter-spacing: .04em;
    }
    ${s} .savane-masthead-tools .site-divider { display: none; }
    ${s} .savane-masthead-tools .site-desconto label,
    ${s} .savane-masthead-tools .site-stat,
    ${s} .savane-masthead-tools .site-desconto .pct-suffix { color: rgba(255,255,255,.92); }
    ${s} .savane-masthead-tools .site-stat strong { color: #fff; font-weight: 800; }
    ${s} .savane-masthead-tools .site-desconto input {
      background: rgba(255,255,255,.96);
      border-color: rgba(0,0,0,.12);
    }
    ${s} .savane-explore-hero {
      margin: 0 0 14px;
      padding: clamp(28px, 8vw, 44px) clamp(16px, 5vw, 28px) clamp(32px, 9vw, 48px);
      background: ${heroBg} center / cover no-repeat;
      color: #fff;
    }
    ${s} .savane-explore-title {
      margin: 0;
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-weight: 400;
      line-height: .92;
      letter-spacing: .04em;
      text-transform: uppercase;
    }
    ${s} .savane-explore-line {
      display: block;
    }
    ${s} .savane-explore-line-sm {
      font-size: clamp(1.85rem, 9vw, 2.75rem);
      opacity: .95;
    }
    ${s} .savane-explore-line-lg {
      font-size: clamp(2.35rem, 11vw, 3.6rem);
    }
    ${s} .savane-explore-hint {
      margin: 14px 0 0;
      max-width: 28rem;
      font-size: .88rem;
      line-height: 1.45;
      color: rgba(255,255,255,.88);
      font-weight: 500;
    }
    ${s} .wrap.savane-wrap { padding-top: 0; }
    ${s} .site-sub-lead,
    ${s} .site-stat,
    ${s} .site-desconto label { color: rgba(255,255,255,.88); }
    ${s} .site-stat strong { color: ${b.gold}; }
    ${s} .site-desconto input { background: rgba(255,255,255,.95); }
    ${s} .demo-banner {
      background: rgba(${b.blackRgb}, .04);
      border: 1px solid rgba(${b.terracottaRgb}, .28);
      color: ${b.text};
    }
    ${s} .site-brand-text,
    ${s} .acc-title {
      font-family: "Montserrat", sans-serif;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: .03em;
    }
    ${s} .site-bar-inner { align-items: center; }
    @media (max-width: 520px) {
      ${s} .savane-masthead:not(.savane-masthead--lean) { flex-direction: column; }
      ${s} .savane-masthead:not(.savane-masthead--lean) .savane-masthead-logo,
      ${s} .savane-masthead:not(.savane-masthead--lean) .savane-masthead-tools { flex: 1 1 auto; width: 100%; }
      ${s} .savane-masthead:not(.savane-masthead--lean) .savane-masthead-tools { justify-content: space-between; }
    }
    ${s} .catalog-card.pedido-card {
      border-bottom: 1px solid var(--border-subtle);
      max-width: 100%;
      overflow: hidden;
      box-sizing: border-box;
    }
    ${s} .catalog-card.pedido-card:last-child { border-bottom: 0; }
    ${s} .catalog-card-thumb-btn {
      flex-shrink: 0;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
      line-height: 0;
      display: block;
    }
    ${s} .catalog-card-thumb-btn .pedido-card-thumb { display: block; }
    ${s} .catalog-card-qty-edit {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      min-width: 52px;
    }
    ${s} .catalog-card-qty-label {
      font-size: .58rem;
      font-weight: 600;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: var(--muted);
      line-height: 1;
    }
    ${s} .catalog-card-qty-edit .qty-input {
      width: 52px;
      min-width: 0;
      min-height: 36px;
      text-align: center;
      font-size: .92rem;
      font-weight: 700;
      padding: 4px 2px;
    }
    ${s} .catalog-card .pedido-card-qty-sub {
      font-size: .58rem;
      line-height: 1.25;
      color: var(--muted);
      font-weight: 500;
    }
    ${s} .catalog-card.catalog-card-b2b .pedido-card-preco {
      justify-self: end;
      align-self: start;
      text-align: right;
      min-width: 0;
      padding: 0 2px;
    }
    ${s} .catalog-card.catalog-card-b2b .pedido-card-preco-val {
      display: block;
      font-size: .78rem;
      font-weight: 700;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
      color: var(--text-strong);
    }
    ${s} .catalog-card.catalog-card-b2b .pedido-card-preco-val .preco-orig {
      display: block;
      font-size: .58rem;
      font-weight: 500;
      color: var(--muted);
      text-decoration: line-through;
    }
    ${s} .catalog-card.catalog-card-b2b .pedido-card-preco-val .preco-desc {
      display: block;
      font-size: .78rem;
      font-weight: 700;
    }
    ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-spec { display: none !important; }
    ${s} .catalog-card.catalog-card-b2b .pedido-card-meta {
      font-size: .68rem;
      line-height: 1.3;
    }
    @media (max-width: 720px) {
      ${s} .site-sub-lead { display: none; }
      ${s} .page-head-with-brand { gap: 10px; align-items: flex-start; }
      ${s} .page-head-logo { height: 34px; }
      ${s} .catalog-table-wrap { display: none !important; }
      ${s} .catalog-cards-wrap {
        display: block;
        padding: 0 0 10px;
        overflow-x: hidden;
        max-width: 100%;
      }
      ${s} .acc-inner { padding-left: 0; padding-right: 0; }
      ${s} .acc-acab { --depth: 2; }
      ${s} details.acc > .catalog-items,
      ${s} .catalog-items { padding-left: 0; padding-right: 0; }
      ${s} .model-gemeas-detail-card { padding: 0 0 10px; }
      ${s} .catalog-cards {
        display: flex;
        flex-direction: column;
        overflow-x: hidden;
        max-width: 100%;
      }
      ${s} .wrap,
      ${s} .catalogo { overflow-x: hidden; max-width: 100%; }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-thumb-empty,
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn {
        width: 72px;
        height: 72px;
      }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
      }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-thumb-btn .pedido-card-thumb {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        object-position: center;
      }
      ${s} .catalog-card-thumb-btn.catalog-card-thumb-formato {
        display: flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
      }
      ${s} .catalog-card-thumb-btn.catalog-card-thumb-formato .pedido-card-thumb {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: var(--thumb-aspect, 1);
        object-fit: contain;
        object-position: center;
      }
      ${s} .catalog-card-thumb-btn.catalog-card-thumb-square .pedido-card-thumb {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: unset;
        object-fit: contain;
        object-position: center;
      }
      ${s} .pedido-col-foto .catalog-card-thumb-formato,
      ${s} .pedido-col-foto .thumb-btn.catalog-card-thumb-formato {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 52px;
        height: 52px;
        background: #ffffff;
        border-radius: 6px;
      }
      ${s} .pedido-col-foto .catalog-card-thumb-formato .pedido-card-thumb,
      ${s} .pedido-col-foto .thumb-btn.catalog-card-thumb-formato img {
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: var(--thumb-aspect, 1);
        object-fit: contain;
      }
      ${s} .pedido-col-foto .catalog-card-thumb-square .pedido-card-thumb,
      ${s} .pedido-col-foto .thumb-btn.catalog-card-thumb-square img {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: unset;
        object-fit: contain;
      }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-head {
        grid-template-columns: 72px minmax(0, 1fr);
        column-gap: 10px;
      }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .pedido-card-head-main {
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 0.9fr);
        column-gap: 6px;
      }
      ${s} .catalog-card.catalog-card-b2b:not(.catalog-card-carmelo) .catalog-card-qty-edit .qty-input {
        width: 52px;
        min-height: 40px;
      }
      ${s} .table-wrap { overflow-x: hidden; max-width: 100%; }
    }
    ${buildB2bRichCatalogUiCss(s)}
    ${b2bFormatoGuidePanelCss(s)}
  `;
}

/** Catálogos B2B com menu hambúrguer + facetas (Savane, Formigres, Carmelo Fior). */
export const B2B_FACET_FILTER_SKINS = ['savane', 'rocha', 'alfagres', 'formigres', 'arielle', 'cejatel', 'gabriela'];

/** Sufixo repete em cada skin (evita `html[data-skin=a], html[b] .x` que estiliza o `<html>`). */
export function b2bFacetFilterSelector(suffix = '') {
  return B2B_FACET_FILTER_SKINS.map((sk) => `html[data-skin="${sk}"]${suffix}`).join(',\n    ');
}

const B2B_MASTHEAD_MENU_BTN_BASE = (fg) => `
    ${fg} .savane-masthead-menu-btn {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      min-width: 52px;
      border: 0;
      padding: 0;
      cursor: pointer;
      color: #fff;
      transition: background .15s ease;
    }
    ${fg} .savane-masthead-menu-icon {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 5px;
      width: 22px;
    }
    ${fg} .savane-masthead-menu-icon span {
      display: block;
      height: 2px;
      border-radius: 1px;
      background: currentColor;
    }
    ${fg} .savane-masthead-menu-icon span:nth-child(1) { width: 22px; }
    ${fg} .savane-masthead-menu-icon span:nth-child(2) { width: 16px; }
    ${fg} .savane-masthead-menu-icon span:nth-child(3) { width: 20px; }
    ${fg} .savane-masthead-logo .savane-masthead-logo-link {
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      padding: 12px 14px;
      min-width: 0;
    }
    ${fg} .savane-masthead-tools {
      flex: 1 1 48%;
      min-width: 0;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 10px 12px;
    }
  `;

function b2bFormatoGuidePanelCss(scope) {
  return `
    ${scope} .b2b-formato-guide {
      margin: 0 0 10px;
      flex: 0 0 auto;
    }
    ${scope} .b2b-formato-guide-kicker {
      margin: 0 0 6px;
      font-family: "Montserrat", sans-serif;
      font-size: .62rem;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: rgba(255,255,255,.75);
    }
    ${scope} .b2b-formato-guide-open {
      display: block;
      width: 100%;
      padding: 0;
      border: 1px solid rgba(255,255,255,.2);
      border-radius: 6px;
      background: rgba(255,255,255,.06);
      cursor: pointer;
      overflow: hidden;
      position: relative;
      line-height: 0;
    }
    ${scope} .b2b-formato-guide-open img {
      display: block;
      width: 100%;
      height: auto;
      max-height: min(36vh, 220px);
      object-fit: contain;
      background: #f7f4f1;
    }
    ${scope} .b2b-formato-guide-zoom {
      position: absolute;
      right: 8px;
      bottom: 8px;
      font-family: "Montserrat", sans-serif;
      font-size: .6rem;
      font-weight: 700;
      letter-spacing: .04em;
      text-transform: uppercase;
      padding: 4px 8px;
      border-radius: 4px;
      background: rgba(29,29,27,.82);
      color: #fff;
      line-height: 1.2;
    }
    ${scope} .lightbox.b2b-formato-guide-lb .lightbox-stage img {
      max-height: min(88vh, 1200px);
    }`;
}

const B2B_CLEAN_MASTHEAD_TOOLS = (scope) => `
    ${scope} .savane-masthead {
      display: flex;
      align-items: stretch;
      flex-wrap: nowrap;
      position: sticky;
      top: 0;
      z-index: 50;
      background: #fff;
      box-shadow: 0 1px 0 rgba(0,0,0,.08), 0 4px 16px rgba(0,0,0,.04);
    }
    ${scope} .savane-masthead-logo {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      align-items: stretch;
      background: #fff;
      border-bottom: none;
    }
    ${scope} .savane-masthead-logo .savane-masthead-logo-link {
      padding: 10px 16px 10px 6px;
    }
    ${scope} .savane-masthead-menu-btn {
      background: var(--accent);
    }
    ${scope} .savane-masthead-menu-btn:hover,
    ${scope} .savane-masthead-menu-btn.is-open {
      background: var(--accent-bright);
    }
    ${scope} .savane-masthead-lockup { max-height: 40px; width: auto; }
    @media (min-width: 900px) {
      ${scope} .savane-masthead-lockup { max-height: 48px; }
      ${scope} .savane-masthead-logo .savane-masthead-logo-link { padding-right: 20px; }
    }
    ${scope} .savane-masthead-tools {
      flex: 0 0 auto;
      min-width: 0;
      background: #fff;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: nowrap;
      gap: 10px 14px;
      padding: 8px 14px 8px 8px;
    }
    ${scope} .savane-masthead-tools .site-hub-link,
    ${scope} .savane-masthead-tools .site-desconto label,
    ${scope} .savane-masthead-tools .site-desconto .pct-suffix,
    ${scope} .savane-masthead-tools .site-stat {
      color: var(--text);
    }
    ${scope} .savane-masthead-tools .site-stat strong { color: var(--accent); }
    ${scope} .savane-masthead-tools .site-desconto input {
      border-color: var(--border);
      background: #fff;
      color: var(--text);
      width: 3.25rem;
    }
    ${scope} .site-desconto { flex: 0 0 auto; white-space: nowrap; }
    ${scope} .site-stat {
      flex: 0 1 auto;
      font-size: .72rem;
      line-height: 1.25;
      text-align: right;
      white-space: normal;
      max-width: min(220px, 36vw);
    }
    @media (max-width: 980px) {
      ${scope} .savane-masthead-tools .site-desconto label { display: none; }
    }
    @media (max-width: 720px) {
      ${scope} .savane-masthead { flex-wrap: wrap; }
      ${scope} .savane-masthead-tools {
        flex: 1 1 100%;
        justify-content: space-between;
        padding: 8px 12px 10px;
        border-top: 1px solid rgba(0,0,0,.06);
        gap: 8px 10px;
      }
      ${scope} .site-stat { white-space: normal; text-align: left; max-width: none; }
    }`;

/** Toolbar só com busca; filtros na aba lateral; regime no sidebar + diálogo clean. */
function carmeloMarcaLeanChromeCss(scope) {
  return `
    ${scope} .toolbar-carmelo-lean {
      margin-bottom: 6px;
      padding-bottom: 4px;
    }
    ${scope} .toolbar-carmelo-lean .toolbar-main {
      flex: 1 1 100%;
    }
    ${scope} .toolbar-carmelo-lean .search {
      flex: 1 1 100%;
      width: 100%;
      min-height: 40px;
      max-height: 44px;
      padding: 8px 12px;
      font-size: .84rem;
      line-height: 1.25;
      box-sizing: border-box;
      border-radius: 12px;
      background: rgba(255, 255, 255, .72);
    }
    ${scope} .regime-panel-offscreen {
      position: absolute !important;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    ${scope} .savane-filter-rail-divider {
      height: 1px;
      margin: 8px 14px 10px;
      background: rgba(255, 255, 255, .14);
    }
    ${scope} .savane-filter-rail-regime.is-active {
      background: rgba(255, 255, 255, .14);
    }
    ${scope} .savane-filter-regime-body {
      padding: 4px 14px 16px;
      max-height: min(72vh, calc(100vh - var(--savane-masthead-h, 56px) - 48px));
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    ${scope} .savane-filter-regime-body .regime-dialog-actions {
      display: none;
    }
    ${scope} .savane-filter-regime-body .regime-dialog-fields {
      margin-top: 8px;
    }
    ${scope} .savane-filter-rail-tour {
      margin-top: auto;
    }
    ${scope} .savane-filter-rail-tour .savane-filter-rail-label {
      font-weight: 600;
    }
    ${scope} .regime-overlay {
      position: fixed;
      inset: 0;
      z-index: 310;
      background: rgba(18, 18, 20, .42);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px 16px;
    }
    ${scope} .regime-overlay.open { display: flex; }
    ${scope} .catalog-confirm-overlay {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px 16px;
      background: rgba(29, 29, 27, .52);
      backdrop-filter: blur(4px);
    }
    ${scope} .catalog-confirm-overlay.open { display: flex; }
    ${scope} .catalog-confirm-dialog {
      width: min(400px, 100%);
      background: #fff;
      border: 1px solid rgba(0, 0, 0, .06);
      border-radius: 16px;
      padding: 22px 20px calc(20px + env(safe-area-inset-bottom));
      box-shadow: 0 24px 64px rgba(0, 0, 0, .16);
    }
    ${scope} .catalog-confirm-dialog h2 {
      margin: 0 0 10px;
      font-family: "Montserrat", sans-serif;
      font-size: .95rem;
      font-weight: 700;
      letter-spacing: .04em;
      color: var(--text-strong);
    }
    ${scope} .catalog-confirm-msg {
      margin: 0 0 18px;
      font-size: .86rem;
      line-height: 1.45;
      color: var(--muted, #5a5a5a);
    }
    ${scope} .catalog-confirm-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: flex-end;
    }
    ${scope} .catalog-confirm-actions .catalog-confirm-ok {
      background: var(--accent);
      border-color: var(--accent);
    }
    ${scope} .regime-dialog {
      width: min(420px, 100%);
      max-height: min(90vh, 620px);
      overflow-y: auto;
      background: #fff;
      border: 1px solid rgba(0, 0, 0, .06);
      border-radius: 16px;
      padding: 20px 18px calc(18px + env(safe-area-inset-bottom));
      box-shadow: 0 24px 64px rgba(0, 0, 0, .14);
    }
    ${scope} .regime-dialog-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    ${scope} .regime-dialog-head h2 {
      margin: 0;
      font-family: "Montserrat", sans-serif;
      font-size: .92rem;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: var(--text-strong);
    }
    ${scope} .regime-dialog-close {
      background: rgba(0, 0, 0, .04);
      border: none;
      color: var(--muted);
      border-radius: 10px;
      width: 36px;
      height: 36px;
      cursor: pointer;
      font-size: 1.2rem;
      line-height: 1;
    }
    ${scope} .regime-dialog-close:hover { color: var(--text-strong); }
    ${scope} .regime-dialog-fabricante {
      margin: 0 0 14px;
      font-size: .78rem;
      color: var(--muted);
      line-height: 1.4;
    }
    ${scope} .regime-dialog-switch {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 14px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid rgba(0, 0, 0, .08);
      background: #fafaf9;
      cursor: pointer;
      user-select: none;
    }
    ${scope} .regime-dialog-switch input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
      pointer-events: none;
    }
    ${scope} .regime-dialog-switch-ui {
      flex: 0 0 auto;
      width: 44px;
      height: 26px;
      border-radius: 999px;
      background: rgba(0, 0, 0, .14);
      position: relative;
      transition: background .15s ease;
    }
    ${scope} .regime-dialog-switch-ui::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, .18);
      transition: transform .15s ease;
    }
    ${scope} .regime-dialog-switch input:checked + .regime-dialog-switch-ui {
      background: var(--accent);
    }
    ${scope} .regime-dialog-switch input:checked + .regime-dialog-switch-ui::after {
      transform: translateX(18px);
    }
    ${scope} .regime-dialog-switch-text {
      flex: 1 1 auto;
      font-size: .84rem;
      font-weight: 600;
      color: var(--text-strong);
      line-height: 1.35;
    }
    ${scope} .regime-dialog-config.is-off {
      opacity: .42;
      pointer-events: none;
    }
    ${scope} .regime-dialog-summary {
      margin: 12px 0 0;
      padding: 10px 12px;
      font-size: .8rem;
      line-height: 1.45;
      color: var(--text-strong);
      background: rgba(0, 0, 0, .04);
      border-radius: 10px;
    }
    ${scope} .regime-dialog-summary[hidden] { display: none !important; }
    ${scope} .regime-dialog-summary strong { color: var(--accent); font-weight: 700; }
    ${scope} .regime-dialog-fields {
      display: grid;
      gap: 12px;
      margin-bottom: 10px;
    }
    ${scope} .regime-field label {
      display: block;
      margin-bottom: 5px;
      font-size: .68rem;
      letter-spacing: .05em;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 600;
    }
    ${scope} .regime-field select {
      width: 100%;
      background: #fafaf9;
      border: 1px solid rgba(0, 0, 0, .08);
      border-radius: 10px;
      color: var(--text-strong);
      padding: 10px 11px;
      font-size: .84rem;
    }
    ${scope} .regime-field select:focus {
      border-color: rgba(0, 0, 0, .18);
      outline: none;
      box-shadow: 0 0 0 3px rgba(0, 0, 0, .05);
    }
    ${scope} .regime-hint {
      margin: 10px 0 0;
      font-size: .76rem;
      line-height: 1.45;
      color: var(--muted);
      padding: 10px 12px;
      background: #f6f5f3;
      border-radius: 10px;
    }
    ${scope} .regime-hint[hidden] { display: none !important; }
    ${scope} .regime-dialog-actions {
      margin-top: 16px;
    }
    ${scope} .regime-dialog-actions .btn {
      width: 100%;
      min-height: 44px;
      border-radius: 10px;
      font-weight: 600;
    }
    ${scope} .regime-acumulado {
      margin: 10px 0 0;
      font-size: .76rem;
      line-height: 1.45;
      color: var(--muted);
      padding: 10px 12px;
      background: rgba(0, 0, 0, .03);
      border-radius: 10px;
    }
    ${scope} .regime-acumulado .regime-acumulado-total { color: var(--accent); font-weight: 700; }
    @media (max-width: 720px) {
      ${scope} .regime-overlay { align-items: flex-end; padding: 0; background: rgba(18, 18, 20, .48); }
      ${scope} .regime-dialog {
        width: 100%;
        max-height: 88vh;
        border-radius: 18px 18px 0 0;
      }
    }`;
}

/** UI rica B2B — cards com foto, fundo neutro, toolbar lean (Formigres / Savane / Carmelo). */
export function buildB2bRichCatalogUiCss(scope) {
  return `
    /* b2b-rich-catalog */
    ${carmeloMarcaLeanChromeCss(scope)}
    ${carmeloMarcaWatercolorCss(scope)}
    ${b2bRichCatalogCardCss(scope)}`;
}

/** Interior do catálogo — mesmo espírito da splash: ar, poucas linhas, acento pontual. */
function b2bRichCatalogCardCss(scope) {
  return `
    /* carmelo-catalog-clean */
    ${scope} {
      --carmelo-card-thumb: min(32vw, 124px);
      --carmelo-card-thumb-r: 0;
    }
    ${scope} .catalog-table-wrap {
      display: none !important;
    }
    ${scope} .catalog-cards-wrap {
      display: block !important;
      padding: 0 4px 12px;
      overflow-x: hidden;
      max-width: 100%;
    }
    ${scope} .catalog-cards {
      display: flex;
      flex-direction: column;
      max-width: 100%;
      gap: 0;
    }
    ${scope} .catalog-mobile-sticky-head {
      display: none !important;
    }
    ${scope} .wrap.savane-wrap-with-filters {
      padding-top: 8px;
    }
    ${scope} .page-head {
      border-bottom: none;
      padding: 18px 6px 6px;
    }
    ${scope} .page-head h1 {
      font-family: "Montserrat", sans-serif;
      font-weight: 700;
      font-size: 1rem;
      letter-spacing: .12em;
      line-height: 1.35;
      color: var(--text-strong);
    }
    ${scope} .page-head-hint {
      font-size: .78rem;
      font-weight: 500;
      letter-spacing: .02em;
      color: var(--muted);
      max-width: 36em;
    }
    ${scope} .toolbar {
      background: transparent;
      border-bottom: none;
      box-shadow: none;
      padding-top: 2px;
      padding-bottom: 10px;
      margin-bottom: 8px;
      position: static;
    }
    ${scope} .toolbar .search {
      padding: 8px 12px;
      font-size: .84rem;
      line-height: 1.25;
      min-height: 40px;
      max-height: 44px;
      box-sizing: border-box;
    }
    ${scope} .search {
      background: rgba(255, 255, 255, .65);
      border-color: rgba(0, 0, 0, .07);
      box-shadow: none;
    }
    ${scope} .search:focus {
      border-color: rgba(0, 0, 0, .12);
      box-shadow: 0 0 0 3px rgba(0, 0, 0, .04);
    }
    ${scope} .regime-panel {
      border: none;
      background: rgba(255, 255, 255, .5);
      border-radius: 12px;
      box-shadow: none;
      margin-bottom: 10px;
    }
    ${scope} .catalogo {
      gap: 0;
    }
    ${scope} details.acc {
      background: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      border-bottom: 1px solid rgba(0, 0, 0, .06);
    }
    ${scope} details.acc:last-child {
      border-bottom: none;
    }
    ${scope} details.acc > summary {
      padding: 15px 4px;
      padding-left: calc(4px + var(--depth, 0) * 10px);
    }
    ${scope} details.acc > summary:hover {
      background: transparent;
    }
    ${scope} details.acc > summary::before {
      color: var(--muted);
      opacity: .65;
    }
    ${scope} details.acc[open] > summary::before {
      color: var(--accent);
      opacity: 1;
    }
    ${scope} .acc-grupo,
    ${scope} .acc-formato,
    ${scope} .acc-acab {
      background: transparent;
    }
    ${scope} .acc-title {
      font-family: "Montserrat", sans-serif;
      font-weight: 600;
      font-size: .78rem;
      letter-spacing: .11em;
      color: var(--text-strong);
    }
    ${scope} .acc-count {
      border: none;
      background: rgba(255, 255, 255, .45);
      font-size: .7rem;
      color: var(--muted);
    }
    ${scope} .wrap.savane-wrap-with-filters {
      overflow: visible;
    }
    ${scope} .catalogo {
      overflow-x: clip;
    }
    ${scope} .catalog-mobile-sticky-head {
      position: sticky;
      top: var(--savane-masthead-h, 56px);
      z-index: 24;
    }
    ${scope} .catalog-card.catalog-card-carmelo.pedido-card {
      background: rgba(255, 255, 255, .9);
      border: 1px solid rgba(0, 0, 0, .06);
      border-radius: 14px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, .04);
      margin: 0 0 14px;
      padding: 16px 16px 14px;
    }
    ${scope} .catalog-card-carmelo .catalog-card-head-carmelo {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: 16px;
      align-items: start;
      margin-bottom: 4px;
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn {
      width: auto;
      height: auto;
      max-width: var(--carmelo-card-thumb);
      max-height: var(--carmelo-card-thumb);
      padding: 0;
      overflow: hidden;
      border-radius: 0;
      border: none;
      background: #ffffff;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn .pedido-card-thumb {
      display: block;
      border-radius: 0;
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      object-position: center;
    }
    ${scope} .pedido-card-thumb.pedido-card-thumb-shadow {
      filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.14)) drop-shadow(0 6px 14px rgba(0, 0, 0, 0.08));
    }
    ${scope} .pedido-overlay .pedido-card-thumb.pedido-card-thumb-shadow,
    ${scope} .pedido-card-pdf .pedido-card-thumb {
      filter: none;
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn.catalog-card-thumb-square {
      width: var(--carmelo-card-thumb);
      height: var(--carmelo-card-thumb);
      max-width: var(--carmelo-card-thumb);
      max-height: var(--carmelo-card-thumb);
      aspect-ratio: unset;
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn.catalog-card-thumb-formato {
      width: var(--carmelo-card-thumb);
      max-width: var(--carmelo-card-thumb);
      height: auto;
      max-height: calc(var(--carmelo-card-thumb) * 1.72);
      aspect-ratio: var(--thumb-aspect, 1);
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn.catalog-card-thumb-ruler {
      max-height: calc(var(--carmelo-card-thumb) * 0.78);
      min-height: calc(var(--carmelo-card-thumb) * 0.36);
    }
    ${scope} .pedido-card.catalog-card-carmelo .catalog-card-thumb-btn.catalog-card-thumb-ruler {
      max-height: calc(var(--carmelo-card-thumb) * 0.78);
      min-height: calc(var(--carmelo-card-thumb) * 0.36);
    }
    ${scope} .catalog-card-carmelo .catalog-card-thumb-btn.catalog-card-thumb-formato .pedido-card-thumb {
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
    }
    ${scope} .catalog-card-carmelo .pedido-card-thumb.pedido-thumb-ruler-turn {
      width: auto;
      height: auto;
      max-width: none;
      max-height: none;
      transform: rotate(-90deg);
      object-fit: contain;
    }
    ${scope} .catalog-card-carmelo .pedido-card-thumb-empty {
      width: var(--carmelo-card-thumb);
      height: var(--carmelo-card-thumb);
      border-radius: 0;
    }
    ${scope} .catalog-card-desc-carmelo {
      padding: 0;
      min-width: 0;
    }
    ${scope} .catalog-card-text-col {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      min-width: 0;
      width: 100%;
      text-align: left;
    }
    ${scope} .catalog-card-spec-block {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      margin: 6px 0 0;
    }
    ${scope} .catalog-card-meta-block {
      width: 100%;
      margin-top: 8px;
      padding-top: 10px;
      border-top: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-title,
    ${scope} .pedido-row-title,
    ${scope} .catalog-title-versalete {
      font-variant: small-caps;
      text-transform: lowercase;
      letter-spacing: .07em;
    }
    ${scope} .catalog-card-carmelo .pedido-card-title {
      font-size: 1.02rem;
      line-height: 1.3;
      margin-bottom: 2px;
    }
    ${scope} .catalog-card-carmelo .pedido-card-meta {
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
      font-size: .8rem;
      line-height: 1.4;
    }
    ${scope} .catalog-card-emb-hint {
      margin-top: 6px;
    }
    ${scope} .catalog-card-emb-hint {
      margin: 8px 0 0;
      font-size: .72rem;
      color: var(--muted);
      line-height: 1.35;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec {
      display: table !important;
      width: 100%;
      margin-top: 12px;
      padding-top: 14px;
      border-top: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec {
      table-layout: fixed;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec td,
    ${scope} .catalog-card-carmelo .pedido-card-spec th {
      text-align: center;
      vertical-align: middle;
      padding: 8px 6px;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-stacked thead th.pedido-card-spec-l {
      display: table-cell;
      font-size: .68rem;
      font-weight: 600;
      font-variant: normal;
      text-transform: none;
      letter-spacing: 0;
      color: var(--text-strong);
      opacity: .9;
      text-align: center;
      vertical-align: middle;
      padding: 8px 4px;
      line-height: 1.2;
      white-space: nowrap;
      margin: 0;
      border: 0;
      border-bottom: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-stacked thead th.pedido-card-spec-l + th.pedido-card-spec-l {
      border-left: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-stacked tbody td.pedido-card-spec-td {
      vertical-align: middle;
      padding: 10px 4px;
      border-top: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-stacked tbody td + td {
      border-left: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-l {
      font-size: .7rem;
      font-weight: 700;
      color: var(--text-strong);
      opacity: .78;
      text-align: center;
      margin-bottom: 6px;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-v {
      font-size: .78rem;
      font-weight: 400;
      color: var(--text-strong);
      text-align: center;
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 2rem;
      line-height: 1.25;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-v.pedido-card-spec-preco {
      flex-direction: column;
      gap: 2px;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-v.pedido-card-spec-qty {
      padding: 0;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec:not(.pedido-card-spec-stacked) .pedido-card-spec-v {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--border-subtle);
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-v.pedido-card-spec-preco {
      font-size: .7rem;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-v.catalog-card-spec-sub {
      font-weight: 700;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
    }
    @media (max-width: 520px) {
      ${scope} .catalog-card-carmelo .pedido-card-spec-stacked thead th.pedido-card-spec-l {
        font-size: .56rem;
        padding: 6px 2px;
        white-space: normal;
        line-height: 1.15;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-stacked tbody td.pedido-card-spec-td {
        padding: 8px 2px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v {
        font-size: .7rem;
        min-height: 1.6rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v.catalog-card-spec-sub {
        font-size: .68rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec .catalog-card-spec-qty-input {
        max-width: 2.65rem;
        font-size: .72rem;
        min-height: 1.75rem;
        height: 1.75rem;
      }
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec .qty-input,
    ${scope} .catalog-card-carmelo .pedido-card-spec .catalog-card-spec-qty-input {
      margin: 0;
      display: block;
      width: 100%;
      max-width: 3.5rem;
      height: 2rem;
      min-height: 2rem;
      padding: 2px 6px;
      box-sizing: border-box;
      text-align: center;
      font-weight: 500;
      font-size: .78rem;
      line-height: 1.2;
    }
    ${scope} .catalog-card-carmelo .pedido-card-spec-stacked tbody td.pedido-card-spec-td-qty {
      vertical-align: middle;
    }
    ${scope} .catalog-card-carmelo.pedido-card:last-child {
      margin-bottom: 6px;
    }
    @media ${B2B_MQ_DESKTOP_TABLET} {
      ${scope} {
        --carmelo-card-thumb: 112px;
        --carmelo-card-thumb-r: 0;
      }
      ${scope} .catalog-card.catalog-card-carmelo.pedido-card {
        padding: 12px 14px 12px;
        margin-bottom: 10px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-layout {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) minmax(252px, 36%);
        align-items: stretch;
        column-gap: 12px;
      }
      ${scope} .catalog-card-carmelo .catalog-card-head-carmelo {
        grid-column: 1 / 3;
        column-gap: 12px;
        align-items: center;
        margin-bottom: 0;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec {
        grid-column: 3;
        grid-row: 1;
        margin-top: 0 !important;
        padding-top: 0 !important;
        border-top: 0 !important;
        border-left: 1px solid var(--border-subtle);
        align-self: stretch;
        height: auto;
      }
      ${scope} .catalog-card-carmelo .catalog-card-spec-block {
        margin-top: 4px;
      }
      ${scope} .catalog-card-carmelo .catalog-card-meta-block {
        margin-top: 4px;
        padding-top: 6px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-title {
        font-size: .98rem;
        line-height: 1.28;
        font-variant: normal;
        text-transform: none;
        letter-spacing: 0;
      }
      ${scope} .catalog-card-carmelo .pedido-card-meta {
        font-size: .8rem;
        line-height: 1.35;
      }
      ${scope} .catalog-card-emb-hint {
        font-size: .72rem;
        margin-top: 4px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-l {
        font-size: .72rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v {
        font-size: .78rem;
        min-height: 1.75rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-stacked tbody td.pedido-card-spec-td {
        padding: 8px 4px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v.pedido-card-spec-preco {
        font-size: .74rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v.pedido-card-spec-preco .preco-desc {
        font-size: .8rem;
      }
    }
    @media ${B2B_MQ_DESKTOP_LARGE} {
      ${scope} {
        --carmelo-card-thumb: 124px;
        --carmelo-card-thumb-r: 0;
      }
      ${scope} .catalog-card.catalog-card-carmelo.pedido-card {
        padding: 14px 16px 12px;
        margin-bottom: 12px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-layout {
        grid-template-columns: auto minmax(0, 1fr) minmax(280px, 34%);
        column-gap: 14px;
      }
      ${scope} .catalog-card-carmelo .catalog-card-head-carmelo {
        column-gap: 14px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-title {
        font-size: 1.04rem;
        line-height: 1.3;
      }
      ${scope} .catalog-card-carmelo .pedido-card-meta {
        font-size: .82rem;
      }
      ${scope} .catalog-card-emb-hint {
        font-size: .74rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-l {
        font-size: .74rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v {
        font-size: .8rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec .qty-input {
        min-height: 2rem;
        font-size: .82rem;
        max-width: 3.75rem;
      }
    }
    @media (orientation: portrait) {
      ${scope} {
        --carmelo-card-thumb: min(36vw, 164px);
        --carmelo-card-thumb-r: 0;
      }
      ${scope} .catalog-card.catalog-card-carmelo.pedido-card {
        padding: 18px 18px 16px;
        margin-bottom: 16px;
      }
      ${scope} .catalog-card-carmelo .catalog-card-head-carmelo {
        column-gap: 18px;
      }
      ${scope} .catalog-card-carmelo .pedido-card-title {
        font-size: 1.1rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-meta {
        font-size: .86rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-l {
        font-size: .74rem;
      }
      ${scope} .catalog-card-carmelo .pedido-card-spec-v {
        font-size: .8rem;
      }
    }
    @media (orientation: portrait) and (min-width: 600px) {
      ${scope} {
        --carmelo-card-thumb: min(38vw, 220px);
        --carmelo-card-thumb-r: 0;
      }
      ${scope} .wrap.savane-wrap-with-filters,
      ${scope} .catalogo {
        max-width: min(920px, 100%);
        margin-left: auto;
        margin-right: auto;
      }
      ${scope} .catalog-card-carmelo .pedido-card-title {
        font-size: 1.18rem;
      }
    }
    ${scope} details.acc > summary {
      background: rgba(255, 255, 255, .42);
      border-radius: 8px;
    }
    ${scope} .btn-primary {
      background: #1c1c1e;
      border-color: #1c1c1e;
      color: #fff;
    }
    ${scope} .btn-primary:hover {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    ${scope} .savane-mobile-fill-qty.btn-primary {
      min-height: 44px;
    }
    ${scope} .fab {
      background: rgba(255, 255, 255, .92);
      border-color: rgba(0, 0, 0, .08);
      color: var(--text-strong);
      box-shadow: 0 4px 18px rgba(0, 0, 0, .06);
    }
    ${scope} .cart-fab-badge {
      background: var(--accent);
      color: #fff;
    }
    ${scope} .catalog-powered {
      border-top: none;
      opacity: .85;
    }
    ${scope} body {
      background-color: #f6f5f3 !important;
      background-image:
        linear-gradient(165deg, #fafaf9 0%, #f3f2ef 55%, rgba(var(--accent-rgb), .05) 100%) !important;
    }
    ${scope} .catalog-mobile-sticky-head {
      background: rgba(250, 249, 247, .96);
    }
    ${scope} .catalog-card-b2b .pedido-card-title,
    ${scope} .catalog-card-b2b .pedido-card-hero {
      font-size: .94rem;
      line-height: 1.28;
      font-weight: 700;
    }
    ${scope} .catalog-card-b2b .pedido-card-meta {
      font-size: .78rem;
      line-height: 1.35;
      margin-top: 4px;
    }
    ${scope} .catalog-card-b2b .pedido-card-meta .meta-sep {
      display: inline-block;
      margin: 0 5px;
      opacity: .35;
      font-weight: 400;
    }
    ${scope} .catalog-card-b2b .pedido-card-meta .catalog-meta-part {
      display: inline;
    }
    ${scope} .pedido-meta-textura {
      display: inline-block;
      font-weight: 700;
      font-size: .68rem;
      letter-spacing: .04em;
      color: var(--accent);
      background: rgba(var(--accent-rgb, 196, 106, 58), .1);
      border: 1px solid rgba(var(--accent-rgb, 196, 106, 58), .22);
      border-radius: 999px;
      padding: 1px 7px;
      vertical-align: middle;
    }
    ${scope} .pedido-meta-linha-text {
      font-weight: 800;
      font-size: .68rem;
      letter-spacing: .1em;
      color: var(--text-strong);
    }
    ${scope} .pedido-meta-uso-sq {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      min-width: 30px;
      height: 30px;
      padding: 0 4px;
      background: var(--accent);
      color: #fff;
      font-family: "Montserrat", sans-serif;
      font-weight: 700;
      font-size: .62rem;
      letter-spacing: .02em;
      line-height: 1;
      border-radius: 2px;
    }
    ${scope} .pedido-meta-formato {
      display: inline-block;
      font-weight: 700;
      font-size: .68rem;
      letter-spacing: .02em;
      color: var(--text-strong);
      vertical-align: middle;
    }
    ${scope} .pedido-meta-marca {
      display: inline-block;
      font-weight: 700;
      font-size: .6rem;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: #fff;
      background: var(--accent);
      border-radius: 2px;
      padding: 2px 6px;
      vertical-align: middle;
    }
    ${scope} .catalog-card-badge-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      align-content: flex-start;
      justify-content: flex-start;
      gap: 6px 8px;
      width: 100%;
      margin: 0;
    }
    ${scope} .catalog-card-badge-row .pedido-meta-textura {
      margin-left: 0;
    }
    ${scope} .catalog-meta-fabricante,
    ${scope} .catalog-meta-ref {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--muted);
      letter-spacing: .02em;
    }`;
}

function carmeloMarcaCatalogInteriorCss(scope) {
  return buildB2bRichCatalogUiCss(scope);
}

/** Sem mancha colorida no fundo — só neutro (aquarela fica para guias/arte). */
function carmeloMarcaWatercolorCss(scope) {
  return `
    ${scope} #app-shell.app-shell-b2b-facet::before,
    ${scope} #app-shell.app-shell-b2b-facet::after {
      display: none;
    }
    ${scope} .wrap.savane-wrap-with-filters {
      background: transparent;
      position: relative;
      z-index: 1;
    }
    ${scope} .savane-masthead {
      position: sticky;
      top: 0;
      z-index: 50;
    }`;
}

/** Masthead clean + aquarela por marca Carmelo Fior (hub B2B). */
export function buildCarmeloMarcaFacetCss(marcaSlug, marcaMeta) {
  if (!marcaSlug || !marcaMeta) return '';
  const scope = `html[data-carmelo-marca="${marcaSlug}"]`;
  const guideCss = marcaMeta.formatoGuideFile ? b2bFormatoGuidePanelCss(scope) : '';
  return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(scope)}
    ${B2B_CLEAN_MASTHEAD_TOOLS(scope)}
    ${scope} { --savane-filter-layer2-w: 300px; }
    ${guideCss}
    ${carmeloMarcaLeanChromeCss(scope)}
    ${carmeloMarcaWatercolorCss(scope)}
    ${carmeloMarcaCatalogInteriorCss(scope)}`;
}

/** Mesmo layout facet Carmelo — grupo Cejatel. */
export function buildCejatelMarcaFacetCss(marcaSlug, marcaMeta) {
  if (!marcaSlug || !marcaMeta) return '';
  const scope = `html[data-cejatel-marca="${marcaSlug}"]`;
  const guideCss = marcaMeta.formatoGuideFile ? b2bFormatoGuidePanelCss(scope) : '';
  return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(scope)}
    ${B2B_CLEAN_MASTHEAD_TOOLS(scope)}
    ${scope} { --savane-filter-layer2-w: 300px; }
    ${guideCss}
    ${carmeloMarcaLeanChromeCss(scope)}
    ${carmeloMarcaWatercolorCss(scope)}
    ${carmeloMarcaCatalogInteriorCss(scope)}`;
}

/** Masthead + hambúrguer (Formigres / Arielle·Carmelo — Savane usa buildSavaneB2bLayoutCss). */
export function buildB2bFacetMastheadCss(skin) {
  const base = (sk) => `html[data-skin="${sk}"]`;
  if (skin === 'formigres') {
    const fg = base('formigres');
    return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(fg)}
    ${fg} .savane-masthead-menu-btn {
      background: #da1c24;
    }
    ${fg} .savane-masthead-menu-btn:hover,
    ${fg} .savane-masthead-menu-btn.is-open {
      background: #b01219;
    }
    ${B2B_CLEAN_MASTHEAD_TOOLS(fg)}
    ${fg} { --savane-filter-layer2-w: 300px; }
    ${b2bFormatoGuidePanelCss(fg)}
    ${buildB2bRichCatalogUiCss(fg)}
    `;
  }
  if (skin === 'arielle') {
    const ar = base('arielle');
    return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(ar)}
    ${ar} .savane-masthead {
      display: flex;
      align-items: stretch;
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: 0 4px 20px rgba(0,0,0,.12);
    }
    ${ar} .savane-masthead-logo {
      flex: 1 1 52%;
      min-width: 0;
      display: flex;
      align-items: stretch;
      background: #fff;
      border-bottom: 1px solid rgba(0,0,0,.08);
    }
    ${ar} .savane-masthead-menu-btn {
      background: var(--accent);
    }
    ${ar} .savane-masthead-menu-btn:hover,
    ${ar} .savane-masthead-menu-btn.is-open {
      background: var(--accent-bright);
    }
    ${ar} .savane-masthead-lockup { max-height: 36px; }
    ${ar} .savane-masthead-tools {
      background: var(--accent);
    }
    ${ar} .savane-masthead-tools .site-hub-link,
    ${ar} .savane-masthead-tools .site-desconto label,
    ${ar} .savane-masthead-tools .site-stat { color: #fff; }
    ${ar} .savane-masthead-tools .site-desconto input {
      border-color: rgba(255,255,255,.35);
      background: rgba(255,255,255,.12);
      color: #fff;
    }
    `;
  }
  if (skin === 'gabriela') {
    const gb = base('gabriela');
    return `
    ${B2B_MASTHEAD_MENU_BTN_BASE(gb)}
    ${gb} .savane-masthead {
      display: flex;
      align-items: stretch;
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: 0 4px 20px rgba(0,0,0,.08);
    }
    ${gb} .savane-masthead-logo {
      flex: 1 1 52%;
      min-width: 0;
      display: flex;
      align-items: stretch;
      background: #fff;
      border-bottom: 1px solid rgba(61,185,201,.15);
    }
    ${gb} .savane-masthead-menu-btn {
      background: var(--accent);
    }
    ${gb} .savane-masthead-menu-btn:hover,
    ${gb} .savane-masthead-menu-btn.is-open {
      background: var(--accent-bright);
    }
    ${gb} .savane-masthead-lockup { max-height: 40px; }
    ${gb} .savane-masthead-tools {
      background: var(--accent);
    }
    ${gb} .savane-masthead-tools .site-hub-link,
    ${gb} .savane-masthead-tools .site-desconto label,
    ${gb} .savane-masthead-tools .site-stat { color: #fff; }
    ${gb} .savane-masthead-tools .site-desconto input {
      border-color: rgba(255,255,255,.35);
      background: rgba(255,255,255,.12);
      color: #fff;
    }
    ${gb} { --savane-filter-layer2-w: 300px; }
    ${b2bFormatoGuidePanelCss(gb)}
    ${buildB2bRichCatalogUiCss(gb)}
    `;
  }
  return '';
}

/** Masthead facet sempre visível no scroll + FAB de filtros no mobile quando o hambúrguer sai da tela. */
export function buildB2bFacetMastheadPinCss() {
  const f = b2bFacetFilterSelector;
  return `
    ${f(' .b2b-facet-masthead-block')} {
      flex: 0 0 auto;
      position: relative;
      z-index: 120;
    }
    ${f(' .b2b-facet-masthead-wrap')} {
      position: sticky;
      top: 0;
      z-index: 120;
      background: #fff;
    }
    ${f(' .savane-masthead')} {
      position: sticky;
      top: 0;
      z-index: 121;
    }
    ${f(' .savane-masthead--brand-dark')} {
      background: var(--savane-header-bg, #1d1d1b);
    }
    ${f(' .savane-masthead--brand-dark + .b2b-facet-masthead-hub')},
    ${f(' .savane-masthead--brand-dark ~ .b2b-facet-masthead-hub')} {
      background: var(--savane-header-bg, #1d1d1b);
    }
    ${f(' #app-shell.app-shell-b2b-facet > .wrap.savane-wrap-with-filters > .toolbar')} {
      position: static;
      top: auto;
      z-index: auto;
      margin: 0 0 10px;
      padding: 4px 2px 8px;
      background: transparent;
      border-bottom: none;
      box-shadow: none;
    }
    ${f(' #app-shell.app-shell-b2b-facet .toolbar .search')} {
      padding: 8px 12px;
      font-size: .84rem;
      line-height: 1.25;
      min-height: 40px;
      max-height: 44px;
      box-sizing: border-box;
    }
    ${f(' .b2b-facet-filter-fab')} {
      position: fixed;
      left: max(14px, env(safe-area-inset-left, 0px));
      bottom: calc(14px + env(safe-area-inset-bottom, 0px));
      top: auto;
      z-index: 96;
      display: none;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 12px;
      background: var(--accent, ${SAVANE_BRAND.terracotta});
      color: #fff;
      box-shadow: 0 6px 24px rgba(0, 0, 0, .22);
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
      transition: transform .15s ease, opacity .15s ease;
    }
    ${f(' .b2b-facet-filter-fab.is-visible')} {
      display: flex;
    }
    ${f(' .b2b-facet-filter-fab.is-menu-open')} {
      display: none !important;
    }
    ${f(' .b2b-facet-filter-fab:active')} {
      transform: scale(.96);
    }
    ${f(' .b2b-facet-filter-fab .savane-masthead-menu-icon')} {
      align-items: center;
    }
    @media ${B2B_MQ_MOBILE_LIKE} {
      ${f(' .b2b-facet-filter-fab')} {
        left: 10px;
        bottom: calc(10px + env(safe-area-inset-bottom, 0px));
        width: 44px;
        height: 44px;
        border-radius: 12px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      ${f(' .b2b-facet-filter-fab')} {
        transition: none;
      }
    }`;
}

/** Filtros — menu hambúrguer (masthead) + sidebar duas camadas (desktop hover / mobile toque). */
export function buildSavaneFilterNavCss() {
  const f = b2bFacetFilterSelector;
  const b = SAVANE_BRAND;
  const railW = 56;
  return `
    ${buildB2bFacetMastheadPinCss()}
    ${f(' #app-shell.app-shell-b2b-facet')},
    ${f(' #app-shell.app-shell-savane')} {
      padding-left: 0;
      box-sizing: border-box;
    }
    ${f('')} {
      --savane-masthead-h: 58px;
      --savane-filter-layer2-w: 268px;
      --savane-filter-layer1-w: 172px;
      --savane-graphite-menu: ${b.siteHeaderBlack};
      --savane-graphite-panel: #2e2d2b;
    }
    ${f(' .savane-filter-backdrop')} {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(29,29,27,.45);
      border: 0;
      padding: 0;
    }
    ${f(' .savane-filter-backdrop:not([hidden])')} {
      display: block;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    ${f(' .savane-filter-sidebar')} {
      position: fixed;
      left: 0;
      top: var(--savane-masthead-h);
      bottom: 0;
      z-index: 92;
      display: flex;
      flex-direction: row;
      align-items: stretch;
      background: transparent;
      overflow: hidden;
      pointer-events: none;
      transform: translateX(-104%);
      opacity: 0;
      transition: transform .32s cubic-bezier(.4, 0, .2, 1), opacity .22s ease;
      box-shadow: none;
    }
    ${f(' .savane-filter-sidebar.is-menu-open')} {
      pointer-events: auto;
      transform: translateX(0);
      opacity: 1;
      box-shadow: 12px 0 40px rgba(0,0,0,.28);
    }
    ${f(' .savane-filter-sidebar.is-swipe-dragging')} {
      transition: none;
      touch-action: pan-y;
    }
    ${f(' .savane-filter-layer')} {
      height: 100%;
      min-height: 0;
    }
    ${f(' .savane-filter-layer-1')} {
      flex: 0 0 var(--savane-filter-layer1-w);
      width: var(--savane-filter-layer1-w);
      display: flex;
      flex-direction: column;
      position: relative;
      background: var(--savane-graphite-menu);
    }
    ${f(' .savane-filter-layer-2')} {
      flex: 0 0 0;
      width: 0;
      display: flex;
      flex-direction: column;
      padding: 0;
      background: var(--savane-graphite-panel);
      opacity: 0;
      overflow: hidden;
      transition: width .26s cubic-bezier(.4, 0, .2, 1), opacity .18s ease, flex-basis .26s cubic-bezier(.4, 0, .2, 1);
    }
    ${f(' .savane-filter-sidebar.is-level2-open .savane-filter-layer-2')} {
      flex-basis: min(var(--savane-filter-layer2-w), calc(96vw - var(--savane-filter-layer1-w)));
      width: min(var(--savane-filter-layer2-w), calc(96vw - var(--savane-filter-layer1-w)));
      opacity: 1;
      padding: 0 18px 18px;
    }
    ${f(' .savane-filter-rail')} {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 18px 0 12px;
      overflow: auto;
    }
    ${f(' .savane-filter-rail-active')} {
      flex: 0 0 auto;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-content: flex-start;
      justify-content: space-between;
      max-height: min(38vh, 220px);
      overflow-y: auto;
      padding: 10px 12px 14px;
      border-top: 1px solid rgba(255, 255, 255, .14);
      -webkit-overflow-scrolling: touch;
    }
    ${f(' .savane-filter-rail-active[hidden]')} {
      display: none !important;
    }
    ${f(' .savane-filter-rail-chip')} {
      flex: 1 1 calc(50% - 3px);
      min-width: 0;
      max-width: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin: 0;
      padding: 5px 8px;
      border: 1px solid rgba(255, 255, 255, .28);
      border-radius: 4px;
      background: rgba(255, 255, 255, .1);
      color: #fff;
      font-family: "Montserrat", sans-serif;
      font-size: .58rem;
      font-weight: 600;
      line-height: 1.25;
      text-align: left;
      cursor: pointer;
      transition: background .12s, border-color .12s;
    }
    ${f(' .savane-filter-rail-chip:hover')} {
      background: rgba(255, 255, 255, .18);
      border-color: rgba(255, 255, 255, .4);
    }
    ${f(' .savane-filter-rail-chip-label')} {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    ${f(' .savane-filter-rail-chip-x')} {
      flex: 0 0 auto;
      font-size: .85rem;
      line-height: 1;
      opacity: .85;
    }
    ${f(' .savane-filter-rail-btn')} {
      display: block;
      width: 100%;
      min-height: 0;
      padding: 14px 20px;
      border: 0;
      background: transparent;
      color: rgba(255,255,255,.88);
      cursor: pointer;
      text-align: left;
      transition: background .15s, color .15s;
    }
    ${f(' .savane-filter-rail-label')} {
      display: block;
      font-family: "Montserrat", sans-serif;
      font-size: .72rem;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      line-height: 1.35;
      text-align: left;
    }
    ${f(' .savane-filter-rail-btn:hover')},
    ${f(' .savane-filter-rail-btn.is-open')} {
      background: rgba(255,255,255,.07);
      color: #fff;
    }
    ${f(' .savane-filter-rail-btn.is-active')} {
      color: #fff;
      background: rgba(255, 255, 255, .1);
      box-shadow: inset 3px 0 0 var(--accent, ${b.gold});
    }
    ${f(' .savane-filter-panel')} {
      min-height: 0;
    }
    ${f(' .savane-filter-panel-head')} {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 12px 0 6px;
      flex-wrap: nowrap;
    }
    ${f(' .savane-filter-panel-back')} {
      display: none;
    }
    ${f(' .savane-filter-mobile-close')} {
      display: none;
    }
    ${f(' .savane-filter-panel-title')} {
      margin: 0;
      font-family: "Montserrat", sans-serif;
      font-size: .75rem;
      font-weight: 800;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: #fff;
    }
    ${f(' .savane-filter-section-label')} {
      margin: 14px 0 6px;
      padding: 0 2px;
      font-family: "Montserrat", sans-serif;
      font-size: .58rem;
      font-weight: 700;
      letter-spacing: .14em;
      text-transform: uppercase;
      color: rgba(255,255,255,.45);
    }
    ${f(' .savane-filter-section-label:first-child')} {
      margin-top: 2px;
    }
    ${f(' .savane-filter-panel-hint')} {
      margin: 0 0 10px;
      font-size: .68rem;
      line-height: 1.4;
      color: rgba(255,255,255,.7);
    }
    ${f(' .savane-filter-tags')} {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      overflow: auto;
      flex: 1 1 auto;
      align-content: flex-start;
      padding-bottom: 8px;
    }
    ${f(' .savane-filter-tags--grid')} {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      align-content: start;
      justify-items: stretch;
    }
    ${f(' .savane-filter-tags--grid .savane-filter-section-label')} {
      grid-column: 1 / -1;
    }
    ${f(' .savane-filter-tags--grid .savane-filter-tag:not(.savane-filter-tag--legend)')} {
      width: 100%;
      text-align: center;
      justify-content: center;
    }
    ${f(' .savane-filter-tags--uso-legend')} {
      flex-direction: column;
      flex-wrap: nowrap;
      gap: 10px;
      align-items: stretch;
    }
    ${f(' .savane-filter-tag--legend')} {
      display: flex;
      flex-direction: row;
      align-items: flex-start;
      gap: 10px;
      width: 100%;
      max-width: 100%;
      padding: 10px 10px 10px 8px;
      border-radius: 6px;
      text-align: left;
    }
    ${f(' .savane-filter-tag-badge')} {
      flex: 0 0 42px;
      width: 42px;
      min-height: 42px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--accent, ${b.gold});
      color: #fff;
      font-family: "Montserrat", sans-serif;
      font-size: .72rem;
      font-weight: 700;
      letter-spacing: .02em;
      line-height: 1;
      border-radius: 2px;
    }
    ${f(' .savane-filter-tag-copy')} {
      flex: 1 1 auto;
      min-width: 0;
      font-family: "Montserrat", sans-serif;
      font-size: .7rem;
      font-weight: 400;
      line-height: 1.45;
      color: rgba(255,255,255,.9);
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag--legend.is-on')} {
      background: rgba(255,255,255,.16);
      border-color: rgba(255,255,255,.38);
      color: #fff;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.12), 0 0 0 2px var(--accent, ${b.gold});
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag--legend.is-on:hover')} {
      background: rgba(255,255,255,.22);
      border-color: rgba(255,255,255,.45);
      color: #fff;
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag--legend.is-on .savane-filter-tag-badge')} {
      box-shadow: 0 0 0 2px #fff;
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag--legend.is-on .savane-filter-tag-copy')} {
      font-weight: 500;
      color: #fff;
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag')} {
      border: 1px solid rgba(255,255,255,.22);
      background: rgba(255,255,255,.06);
      color: rgba(255,255,255,.92);
      font-family: "Montserrat", sans-serif;
      font-size: .66rem;
      font-weight: 600;
      padding: 6px 10px;
      border-radius: 4px;
      cursor: pointer;
      text-align: left;
      line-height: 1.25;
      transition: background .12s, border-color .12s, color .12s;
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag.is-on:not(.savane-filter-tag--legend)')} {
      background: rgba(255,255,255,.18);
      border-color: rgba(255,255,255,.4);
      color: #fff;
      font-weight: 700;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,.1), 0 0 0 2px var(--accent, ${b.gold});
    }
    ${f(' .savane-filter-sidebar .savane-filter-tag.is-on:not(.savane-filter-tag--legend):hover')} {
      background: rgba(255,255,255,.24);
      border-color: rgba(255,255,255,.48);
      color: #fff;
    }
    ${f(' .savane-filter-panel-actions')} {
      margin-top: 4px;
      flex: 0 0 auto;
    }
    ${f(' .savane-filter-panel-actions .btn')} {
      width: 100%;
      font-size: .68rem;
      background: rgba(255,255,255,.1);
      border-color: rgba(255,255,255,.2);
      color: #fff;
    }
    ${f(' .savane-filter-panel-actions .btn:hover')} {
      background: rgba(255,255,255,.16);
    }
    ${f(' #app-shell.app-shell-b2b-facet > .wrap > .toolbar')} {
      position: static;
      z-index: auto;
    }
    ${f(' .savane-masthead')} {
      z-index: 100;
      position: sticky;
    }
    ${f(' .savane-masthead--lean')} {
      flex-wrap: nowrap;
      align-items: stretch;
    }
    ${f(' .savane-masthead--lean:not(.savane-masthead--brand-dark) .savane-masthead-logo')} {
      flex: 1 1 auto;
      width: 100%;
      background: #fff;
    }
    ${f(' .b2b-facet-masthead-block')} {
      position: relative;
    }
    ${f(' .b2b-facet-masthead-wrap')} {
      position: sticky;
      top: 0;
      z-index: 100;
      background: transparent;
    }
    ${f(' .savane-masthead--lean')} {
      display: flex;
      align-items: stretch;
      flex-wrap: nowrap;
    }
    ${f(' .b2b-facet-masthead-hub')} {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      padding: 0 12px 0 4px;
      margin-left: auto;
    }
    ${f(' .b2b-facet-hub-link')} {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(0, 0, 0, .12);
      background: rgba(255, 255, 255, .92);
      color: #1a1a1a;
      font-family: "Montserrat", sans-serif;
      font-size: .68rem;
      font-weight: 600;
      letter-spacing: .02em;
      text-decoration: none;
      white-space: nowrap;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    ${f(' .b2b-facet-hub-link:hover')} {
      background: #fff;
      border-color: rgba(0, 0, 0, .2);
      text-decoration: none;
    }
    ${f(' html[data-skin="savane"] .b2b-facet-hub-link')} {
      border-color: rgba(255, 255, 255, .28);
      background: rgba(255, 255, 255, .12);
      color: #fff;
    }
    ${f(' html[data-skin="savane"] .b2b-facet-hub-link:hover')} {
      background: rgba(255, 255, 255, .2);
    }
    ${f(' html[data-skin="savane"] .savane-masthead--lean.savane-masthead--brand-dark')} {
      background: ${b.siteHeaderBlack};
    }
    ${f(' html[data-skin="savane"] .savane-masthead--lean.savane-masthead--brand-dark .savane-masthead-logo')} {
      background: ${b.siteHeaderBlack};
    }
    ${f(' .b2b-facet-masthead-stat')} {
      margin: 0;
      padding: 2px 16px 8px;
      font-size: .78rem;
      line-height: 1.3;
      color: #1a1a1a;
      background: none;
      border: 0;
      box-shadow: none;
      text-align: right;
      pointer-events: none;
    }
    ${f(' .b2b-facet-masthead-stat .site-stat')} {
      color: #1a1a1a;
      font-size: inherit;
      max-width: none;
      text-align: right;
      display: inline-block;
    }
    ${f(' .b2b-facet-masthead-stat .site-stat strong')} {
      color: #1a1a1a;
      font-weight: 700;
    }
    ${f(' .savane-filter-desconto-body .savane-sidebar-desconto')} {
      margin: 8px 0 12px;
    }
    ${f(' .savane-filter-desconto-body .savane-sidebar-desconto label')} {
      display: block;
      margin-bottom: 6px;
      font-family: "Montserrat", sans-serif;
      font-size: .68rem;
      font-weight: 700;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: rgba(255,255,255,.88);
    }
    ${f(' .savane-filter-desconto-body .savane-sidebar-desconto input')} {
      width: 4.5rem;
      border-color: rgba(255,255,255,.35);
      background: rgba(255,255,255,.95);
      color: #1a1a1a;
    }
    ${f(' .savane-filter-active-summary')},
    ${f(' .savane-filter-discount-summary')} {
      margin: 0 0 10px;
      font-size: .68rem;
      line-height: 1.45;
      color: rgba(255,255,255,.82);
    }
    ${f(' .help-fab-anchor')},
    ${f(' #help-tour-fab')} { display: none !important; }
    ${f(' .savane-toolbar-filter-open')},
    ${f(' .savane-toolbar-filter-clear')},
    ${f(' .savane-mobile-qty-bar')} {
      display: none;
    }
    ${f(' .savane-filter-sheet')} {
      display: none;
    }
    body.savane-filter-sheet-open {
      overflow: hidden;
    }
    @media ${B2B_MQ_MOBILE_LIKE} {
      ${f('')} {
        --savane-filter-layer1-w: min(44vw, 168px);
        --savane-filter-layer2-w: min(52vw, 220px);
      }
      body.savane-filter-menu-open {
        overflow: hidden;
      }
      ${f(' .savane-filter-sidebar.is-menu-open:not(.is-level2-open)')} {
        max-width: min(296px, 78vw);
      }
      ${f(' .savane-filter-sidebar.is-menu-open.is-level2-open')} {
        max-width: 100vw;
        width: max-content;
      }
      ${f(' .savane-filter-sidebar.is-menu-open.is-level2-open .savane-filter-layer-1')} {
        flex: 0 0 var(--savane-filter-layer1-w);
        width: var(--savane-filter-layer1-w);
        display: flex;
      }
      ${f(' .savane-filter-mobile-close')} {
        display: flex;
        align-items: center;
        justify-content: center;
        position: absolute;
        top: 6px;
        right: 6px;
        z-index: 2;
        width: 40px;
        height: 40px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: rgba(255,255,255,.92);
        font-size: 1.65rem;
        font-weight: 300;
        line-height: 1;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      ${f(' .savane-filter-mobile-close:hover')} {
        color: #fff;
      }
      ${f(' .savane-filter-sidebar.is-menu-open.is-level2-open .savane-filter-mobile-close')} {
        display: none;
      }
      ${f(' .savane-filter-layer-1 .savane-filter-rail')} {
        padding-top: 44px;
      }
      ${f(' .savane-filter-sidebar.is-menu-open.is-level2-open .savane-filter-layer-1 .savane-filter-rail')} {
        padding-top: 18px;
      }
      ${f(' .savane-filter-panel-back')} {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        flex: 0 0 auto;
        margin: 0;
        padding: 4px 2px 4px 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: rgba(255,255,255,.88);
        font-family: "Montserrat", sans-serif;
        font-size: .68rem;
        font-weight: 600;
        letter-spacing: .03em;
        text-transform: uppercase;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }
      ${f(' .savane-filter-panel-back-icon')} {
        font-size: 1.35rem;
        font-weight: 400;
        line-height: 1;
        margin-top: -1px;
      }
      ${f(' .savane-filter-panel-back:hover')} {
        color: #fff;
      }
      ${f(' .savane-filter-panel-title')} {
        flex: 1 1 auto;
        min-width: 0;
      }
      ${f(' #app-shell.app-shell-b2b-facet')},
      ${f(' #app-shell.app-shell-savane')} { padding-left: 0; }
      ${f(' .savane-masthead-menu-btn')} {
        width: 48px;
        min-width: 48px;
      }
      ${f(' .savane-masthead-logo .savane-masthead-logo-link')} { padding: 10px 12px 10px 8px; }
      ${f(' .savane-filter-sidebar.is-level2-open .savane-filter-layer-2')} {
        flex-basis: min(var(--savane-filter-layer2-w), calc(100vw - var(--savane-filter-layer1-w)));
        width: min(var(--savane-filter-layer2-w), calc(100vw - var(--savane-filter-layer1-w)));
        padding: 0 12px 16px;
      }
      ${f(' .savane-filter-rail-btn')} { padding: 12px 14px; }
      ${f(' .savane-filter-rail-label')} { font-size: .66rem; }
      ${f(' .savane-filter-tags--grid')} {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      ${f(' .savane-filter-rail-chip')} {
        flex: 1 1 100%;
      }
      ${f(' .wrap.savane-wrap-with-filters')} {
        padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      }
      ${f(' .toolbar-main')} {
        flex-wrap: wrap;
        align-items: stretch;
      }
      ${f(' .toolbar-main .search')} {
        flex: 1 1 100%;
        min-width: 0;
        padding: 8px 11px;
        font-size: .84rem;
        line-height: 1.2;
        min-height: 40px;
        box-sizing: border-box;
      }
      ${f(' #app-shell.app-shell-b2b-facet > .wrap.savane-wrap-with-filters > .toolbar')} {
        margin-bottom: 8px;
      }
      ${f(' #app-shell.app-shell-b2b-facet > .wrap > .catalogo')} {
        padding-top: 2px;
      }
      ${f(' details.acc > summary')} {
        scroll-margin-top: calc(var(--savane-masthead-h, 58px) + 12px);
      }
      ${f(' .savane-filter-sheet')} {
        display: none !important;
      }
      ${f(' .savane-mobile-qty-bar')} {
        display: flex;
        gap: 8px;
        margin: 0 0 10px;
        padding: 0 2px;
      }
      ${f(' .savane-mobile-fill-qty')} {
        flex: 1 1 auto;
        font-family: "Montserrat", sans-serif;
        font-weight: 800;
        letter-spacing: .03em;
        text-transform: uppercase;
        font-size: .78rem;
        min-height: 46px;
      }
      ${f(' .savane-mobile-filter-sel')} {
        flex: 0 0 auto;
        min-height: 46px;
        font-size: .72rem;
      }
      ${f(' .savane-mobile-filter-sel.active')} {
        border-color: var(--accent);
        color: var(--accent);
      }
      ${f(' .catalog-card-qty-edit .qty-input')},
      ${f(' .catalog-card.catalog-card-b2b .qty-input')} {
        min-height: 44px;
        min-width: 56px;
      }
    }
  `;
}

/** Tema escuro — catálogos B2B (facet layout, cards, masthead, filtros). */
export function buildB2bCatalogDarkCss() {
  return `
    html[data-theme="dark"] .load-overlay {
      background: rgba(14, 14, 16, 0.97);
    }
    html[data-theme="dark"][data-skin="formigres"] .toolbar,
    html[data-theme="dark"][data-skin="arielle"] .toolbar,
    html[data-theme="dark"][data-skin="gabriela"] .toolbar,
    html[data-theme="dark"][data-skin="savane"] .toolbar {
      background: rgba(24, 24, 28, 0.94);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    }
    html[data-theme="dark"] .catalog-card.catalog-card-b2b {
      background: var(--surface);
      border-color: var(--border);
      box-shadow: var(--shadow-soft);
    }
    html[data-theme="dark"] .catalog-card-thumb-btn,
    html[data-theme="dark"] .catalog-card-carmelo .catalog-card-thumb-btn {
      background: var(--surface-2) !important;
    }
    html[data-theme="dark"] .savane-masthead,
    html[data-theme="dark"] .savane-masthead--lean {
      background: var(--bg-elevated);
      border-color: var(--border);
      color: var(--text-strong);
    }
    html[data-theme="dark"] .savane-masthead--brand-dark {
      background: var(--bg-elevated);
    }
    html[data-theme="dark"] .savane-filter-sidebar {
      background: var(--bg-elevated);
      border-color: var(--border);
    }
    html[data-theme="dark"] .savane-filter-layer-2 {
      background: var(--surface);
      border-color: var(--border);
    }
    html[data-theme="dark"] .catalog-accordion {
      border-color: var(--border);
      background: var(--surface);
    }
    html[data-theme="dark"] .catalog-accordion summary {
      background: var(--surface-2);
      color: var(--text-strong);
    }
    html[data-theme="dark"] .pedido-card-spec-stacked th,
    html[data-theme="dark"] .pedido-card-spec-stacked td,
    html[data-theme="dark"] .catalog-card-carmelo .pedido-card-spec {
      border-color: var(--border-subtle);
    }
    html[data-theme="dark"] .site-bar {
      background: var(--bg-elevated);
      border-color: var(--border);
    }
    html[data-theme="dark"][data-skin="arielle"] {
      --demo-bg: rgba(255, 255, 255, 0.04);
    }
  `;
}
