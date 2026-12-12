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
  /** Site digital */
  digitalTeal: '#0a938b',
  gold: '#c49c5e',
  demoBg: '#f5f2ef',
  splashBg: 'linear-gradient(165deg, #faf9f7 0%, #f0ebe4 55%, #e8f5f3 100%)',
  text: '#373435',
  logoFile: 'savane-logo-lockup.png',
  girafaFile: 'savane-girafa-terracota.jpg',
  girafaIconFile: 'savane-girafa-icon.png',
  faviconFile: 'savane-favicon.png',
};

const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');

export function savaneLogoPath() {
  return path.join(ASSETS, SAVANE_BRAND.logoFile);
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
export function buildSavaneB2bLayoutCss() {
  const s = 'html[data-skin="savane"]';
  const b = SAVANE_BRAND;
  return `
    ${s} .site-bar {
      background: ${b.black};
      color: #fff;
      border-bottom: 3px solid ${b.terracotta};
      box-shadow: 0 4px 18px rgba(${b.blackRgb}, .2);
    }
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
    ${s} .page-head h1 {
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-weight: 400;
      font-size: clamp(1.75rem, 5vw, 2.35rem);
      letter-spacing: .05em;
      text-transform: uppercase;
      line-height: 1.05;
    }
    ${s} .site-brand-text,
    ${s} .acc-title {
      font-family: "Montserrat", sans-serif;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: .03em;
    }
    ${s} .savane-brand-hero {
      background: linear-gradient(180deg, #faf7f3 0%, ${b.demoBg} 100%);
      border-bottom: 4px solid ${b.terracotta};
      padding: 22px 16px 26px;
      text-align: center;
    }
    ${s} .savane-brand-hero-lockup {
      display: inline-block;
      line-height: 0;
    }
    ${s} .savane-brand-hero-logo {
      height: auto;
      width: min(300px, 88vw);
      max-height: 64px;
      object-fit: contain;
      display: block;
      margin: 0 auto;
      filter: drop-shadow(0 6px 16px rgba(${b.terracottaRgb}, .12));
    }
    ${s} .savane-page-head {
      margin-top: 4px;
      margin-bottom: 6px;
      padding-bottom: 4px;
      border-bottom: 0;
    }
    ${s} .savane-page-head .page-head-hint {
      margin-top: 6px;
      font-size: .88rem;
      color: rgba(${b.blackRgb}, .72);
    }
    ${s} .site-bar.savane-ops-bar {
      position: sticky;
      top: 0;
      z-index: 40;
      margin-bottom: 10px;
      border-radius: 10px;
      box-shadow: 0 4px 14px rgba(${b.blackRgb}, .18);
    }
    ${s} .site-bar.savane-ops-bar .site-bar-inner {
      padding: 10px 12px;
      flex-wrap: wrap;
      gap: 8px 12px;
    }
    ${s} .site-bar-inner { align-items: center; }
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