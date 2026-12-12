/**
 * Identidade visual Savane (site savane.com.br) — catálogo portfolio P38.
 */
import path from 'node:path';

export const SAVANE_BRAND = {
  primary: '#0a938b',
  primaryBright: '#087a73',
  primaryRgb: '10,147,139',
  secondary: '#7b3a00',
  tertiary: '#b37738',
  gold: '#c49c5e',
  demoBg: '#e6f5f4',
  splashBg: 'linear-gradient(165deg, #f4faf9 0%, #e8f5f3 45%, #fef8f0 100%)',
  text: '#1f1f1f',
  logoFile: 'savane-logo.png',
  girafaFile: 'savane-girafa.png',
};

const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');

export function savaneLogoPath() {
  return path.join(ASSETS, SAVANE_BRAND.logoFile);
}

export function savaneGirafaPath() {
  return path.join(ASSETS, SAVANE_BRAND.girafaFile);
}

export function buildSavaneBrandAccentCss() {
  const b = SAVANE_BRAND;
  return `html[data-skin="savane"] {
  font-family: "Source Sans 3", "Segoe UI", system-ui, -apple-system, sans-serif;
  --accent: ${b.primary};
  --accent-bright: ${b.primaryBright};
  --accent-dim: ${b.primary};
  --accent-deep: ${b.primaryBright};
  --accent-hover: ${b.secondary};
  --accent-muted: rgba(${b.primaryRgb}, .08);
  --accent-soft: rgba(${b.primaryRgb}, .14);
  --accent-glow: rgba(${b.primaryRgb}, .22);
  --accent-ring: rgba(${b.primaryRgb}, .2);
  --accent-border: rgba(${b.primaryRgb}, .32);
  --savane-gold: ${b.gold};
  --savane-secondary: ${b.secondary};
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
      color: ${b.secondary};
      font-weight: 600;
      letter-spacing: .04em;
    }
    html[data-savane-splash="1"] .load-brand-lockup {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      margin: 0 auto 14px;
      max-width: min(280px, 78vw);
    }
    html[data-savane-splash="1"] .load-girafa {
      width: 88px;
      height: 88px;
      object-fit: contain;
      filter: drop-shadow(0 8px 20px rgba(${b.primaryRgb}, .15));
    }
    html[data-savane-splash="1"] .load-logo-savane img {
      height: 42px;
      width: auto;
      max-width: 200px;
    }
  `;
}

/** Layout mobile + cards B2B (paridade Arielle / Carmelo). */
export function buildSavaneB2bLayoutCss() {
  const s = 'html[data-skin="savane"]';
  return `
    ${s} .site-bar {
      border-bottom: 3px solid var(--savane-gold, #c49c5e);
    }
    ${s} .demo-banner {
      background: rgba(10, 147, 139, .08);
      border: 1px solid rgba(10, 147, 139, .22);
      color: ${SAVANE_BRAND.text};
    }
    ${s} .page-head h1,
    ${s} .site-brand-text,
    ${s} .acc-title {
      font-family: "Cormorant Garamond", Georgia, "Times New Roman", serif;
      font-weight: 700;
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