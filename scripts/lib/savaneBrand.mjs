/**
 * Identidade Savane — brandbook v0.1 (abr/2023) + site digital.
 * Preto #373435, logotipo horizontal, Montserrat corpo, destaques em caixa alta.
 */
import path from 'node:path';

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

/** Favicon cerâmica Savane (site oficial) — sem ícone redondo à parte. */
export function buildSavaneFaviconLinksHtml(favicon32DataUri, favicon64DataUri) {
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
      background: ${b.splashBg};
    }
    html[data-savane-splash="1"] #load-squares { display: none !important; }
    html[data-savane-splash="1"] .load-hint {
      color: ${b.black};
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
      ${s} .savane-masthead { flex-direction: column; }
      ${s} .savane-masthead-logo,
      ${s} .savane-masthead-tools { flex: 1 1 auto; width: 100%; }
      ${s} .savane-masthead-tools { justify-content: space-between; }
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
    ${s} .catalog-card.catalog-card-b2b .pedido-card-spec { display: none !important; }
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
      ${s} .catalog-card.catalog-card-b2b .pedido-card-thumb,
      ${s} .catalog-card.catalog-card-b2b .catalog-card-thumb-btn,
      ${s} .catalog-card.catalog-card-b2b .pedido-card-thumb-empty {
        width: 72px;
        height: 72px;
      }
      ${s} .catalog-card.catalog-card-b2b .pedido-card-head {
        grid-template-columns: 72px minmax(0, 1fr);
        column-gap: 10px;
      }
      ${s} .catalog-card.catalog-card-b2b .pedido-card-head-main {
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 0.9fr);
        column-gap: 6px;
      }
      ${s} .catalog-card.catalog-card-b2b .catalog-card-qty-edit .qty-input {
        width: 52px;
        min-height: 40px;
      }
      ${s} .table-wrap { overflow-x: hidden; max-width: 100%; }
    }
  `;
}

/** Filtros — barra lateral altura total + hover expand (desktop), menu inferior (mobile). */
export function buildSavaneFilterNavCss() {
  const s = 'html[data-skin="savane"]';
  const b = SAVANE_BRAND;
  const railW = 56;
  return `
    ${s} #app-shell.app-shell-savane {
      padding-left: 0;
      box-sizing: border-box;
    }
    ${s} {
      --savane-masthead-h: 58px;
      --savane-filter-layer2-w: 268px;
      --savane-filter-layer1-w: 172px;
      --savane-graphite-menu: ${b.siteHeaderBlack};
      --savane-graphite-panel: #2e2d2b;
    }
    ${s} .savane-filter-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(29,29,27,.45);
      border: 0;
      padding: 0;
    }
    ${s} .savane-filter-backdrop:not([hidden]) {
      display: block;
    }
    ${s} .savane-filter-sidebar {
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
    ${s} .savane-filter-sidebar.is-menu-open {
      pointer-events: auto;
      transform: translateX(0);
      opacity: 1;
      box-shadow: 12px 0 40px rgba(0,0,0,.28);
    }
    ${s} .savane-filter-layer {
      height: 100%;
      min-height: 0;
    }
    ${s} .savane-filter-layer-1 {
      flex: 0 0 var(--savane-filter-layer1-w);
      width: var(--savane-filter-layer1-w);
      display: flex;
      flex-direction: column;
      background: var(--savane-graphite-menu);
    }
    ${s} .savane-filter-layer-2 {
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
    ${s} .savane-filter-sidebar.is-level2-open .savane-filter-layer-2 {
      flex-basis: min(var(--savane-filter-layer2-w), calc(96vw - var(--savane-filter-layer1-w)));
      width: min(var(--savane-filter-layer2-w), calc(96vw - var(--savane-filter-layer1-w)));
      opacity: 1;
      padding: 0 18px 18px;
    }
    ${s} .savane-filter-rail {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 18px 0 20px;
      overflow: auto;
    }
    ${s} .savane-filter-rail-btn {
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
    ${s} .savane-filter-rail-label {
      display: block;
      font-family: "Montserrat", sans-serif;
      font-size: .72rem;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      line-height: 1.35;
      text-align: left;
    }
    ${s} .savane-filter-rail-btn:hover,
    ${s} .savane-filter-rail-btn.is-open {
      background: rgba(255,255,255,.07);
      color: #fff;
    }
    ${s} .savane-filter-rail-btn.is-active {
      color: ${b.gold};
    }
    ${s} .savane-filter-panel {
      min-height: 0;
    }
    ${s} .savane-filter-panel-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 12px 0 6px;
    }
    ${s} .savane-filter-panel-title {
      margin: 0;
      font-family: "Montserrat", sans-serif;
      font-size: .75rem;
      font-weight: 800;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: #fff;
    }
    ${s} .savane-filter-panel-hint {
      margin: 0 0 10px;
      font-size: .68rem;
      line-height: 1.4;
      color: rgba(255,255,255,.7);
    }
    ${s} .savane-filter-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      overflow: auto;
      flex: 1 1 auto;
      align-content: flex-start;
      padding-bottom: 8px;
    }
    ${s} .savane-filter-sidebar .savane-filter-tag {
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
    ${s} .savane-filter-sidebar .savane-filter-tag.is-on {
      background: ${b.terracotta};
      border-color: ${b.terracotta};
      color: #fff;
    }
    ${s} .savane-filter-panel-actions {
      margin-top: 4px;
      flex: 0 0 auto;
    }
    ${s} .savane-filter-panel-actions .btn {
      width: 100%;
      font-size: .68rem;
      background: rgba(255,255,255,.1);
      border-color: rgba(255,255,255,.2);
      color: #fff;
    }
    ${s} .savane-filter-panel-actions .btn:hover {
      background: rgba(255,255,255,.16);
    }
    ${s} .toolbar {
      z-index: 30;
      position: relative;
    }
    ${s} .savane-masthead {
      z-index: 100;
      position: sticky;
    }
    ${s} .help-fab-anchor,
    ${s} #help-tour-fab { display: none !important; }
    ${s} .savane-toolbar-filter-open,
    ${s} .savane-toolbar-filter-clear,
    ${s} .savane-mobile-qty-bar {
      display: none;
    }
    ${s} .savane-filter-sheet {
      display: none;
    }
    body.savane-filter-sheet-open {
      overflow: hidden;
    }
    @media (max-width: 720px) {
      ${s} #app-shell.app-shell-savane { padding-left: 0; }
      ${s} .savane-masthead-menu-btn { display: none; }
      ${s} .savane-masthead-logo .savane-masthead-logo-link { padding: 12px 14px; }
      ${s} .savane-filter-sidebar,
      ${s} .savane-filter-backdrop { display: none !important; }
      ${s} .wrap.savane-wrap-with-filters {
        padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      }
      ${s} .toolbar-main {
        flex-wrap: wrap;
        align-items: stretch;
      }
      ${s} .toolbar-main .search {
        flex: 1 1 100%;
        min-width: 0;
      }
      ${s} .savane-toolbar-filter-open {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: 1 1 auto;
        font-family: "Montserrat", sans-serif;
        font-size: .72rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: .04em;
        background: ${b.siteHeaderBlack};
        color: #fff;
        border-color: ${b.siteHeaderBlack};
      }
      ${s} .savane-toolbar-filter-clear {
        display: inline-flex;
        flex: 0 0 auto;
        font-size: .68rem;
      }
      ${s} .savane-toolbar-filter-clear.is-active {
        border-color: ${b.terracotta};
        color: ${b.terracotta};
      }
      ${s} .savane-toolbar-filter-badge {
        min-width: 1.25rem;
        height: 1.25rem;
        padding: 0 4px;
        border-radius: 999px;
        background: ${b.terracotta};
        color: #fff;
        font-size: .62rem;
        font-weight: 800;
        line-height: 1.25rem;
      }
      ${s} .savane-toolbar-filter-badge[hidden] { display: none !important; }
      ${s} .savane-mobile-qty-bar {
        display: flex;
        gap: 8px;
        margin: 0 0 10px;
        padding: 0 2px;
      }
      ${s} .savane-mobile-fill-qty {
        flex: 1 1 auto;
        font-family: "Montserrat", sans-serif;
        font-weight: 800;
        letter-spacing: .03em;
        text-transform: uppercase;
        font-size: .78rem;
        min-height: 46px;
      }
      ${s} .savane-mobile-filter-sel {
        flex: 0 0 auto;
        min-height: 46px;
        font-size: .72rem;
      }
      ${s} .savane-mobile-filter-sel.active {
        border-color: ${b.terracotta};
        color: ${b.terracotta};
      }
      ${s} .catalog-card-qty-edit .qty-input,
      ${s} .catalog-card.catalog-card-b2b .qty-input {
        min-height: 44px;
        min-width: 56px;
      }
      ${s} .savane-filter-sheet {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 90;
        pointer-events: none;
      }
      ${s} .savane-filter-sheet:not([hidden]) {
        pointer-events: auto;
      }
      ${s} .savane-filter-sheet-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(29,29,27,.55);
      }
      ${s} .savane-filter-sheet-panel {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        max-height: min(72vh, 520px);
        background: #fff;
        border-radius: 14px 14px 0 0;
        padding: 14px 14px calc(14px + env(safe-area-inset-bottom, 0px));
        display: flex;
        flex-direction: column;
        box-shadow: 0 -12px 40px rgba(0,0,0,.18);
      }
      ${s} .savane-filter-sheet-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      ${s} .savane-filter-sheet-head h2 {
        margin: 0;
        font-family: "Montserrat", sans-serif;
        font-size: .82rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: .05em;
      }
      ${s} .savane-filter-sheet-tabs {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding: 4px 0 10px;
        margin: 0 -2px;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
      }
      ${s} .savane-filter-sheet-tabs::-webkit-scrollbar { display: none; }
      ${s} .savane-filter-sheet-tab {
        flex: 0 0 auto;
        border: 1px solid rgba(${b.blackRgb}, .12);
        background: var(--surface-2);
        color: var(--text);
        font-family: "Montserrat", sans-serif;
        font-size: .68rem;
        font-weight: 700;
        letter-spacing: .03em;
        text-transform: uppercase;
        padding: 8px 12px;
        border-radius: 999px;
        cursor: pointer;
      }
      ${s} .savane-filter-sheet-tab.is-active {
        background: ${b.terracotta};
        border-color: ${b.terracotta};
        color: #fff;
      }
      ${s} .savane-filter-sheet-tab.is-on {
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.35);
      }
      ${s} .savane-filter-sheet-panel .savane-filter-tag {
        border: 1px solid rgba(${b.terracottaRgb}, .28);
        background: rgba(${b.terracottaRgb}, .06);
        color: ${b.text};
        border-radius: 6px;
      }
      ${s} .savane-filter-sheet-panel .savane-filter-tag.is-on {
        background: ${b.terracotta};
        border-color: ${b.terracotta};
        color: #fff;
      }
      ${s} .savane-filter-sheet-close {
        border: 0;
        background: transparent;
        font-size: 1.4rem;
        cursor: pointer;
        color: var(--muted);
      }
      ${s} .savane-filter-sheet-panel .savane-filter-tags {
        flex: 1 1 auto;
        overflow: auto;
        align-content: flex-start;
        padding: 4px 0 8px;
      }
      ${s} .savane-filter-sheet-foot {
        display: flex;
        gap: 8px;
        margin-top: 8px;
      }
      ${s} .savane-filter-sheet-foot .btn { flex: 1 1 0; }
    }
  `;
}