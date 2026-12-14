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
      align-items: center;
      background: ${b.siteHeaderBlack};
      padding: 12px 14px;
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