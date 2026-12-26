/**
 * Carmelo Fior vitrine — mesmo chrome B2B que Savane (masthead lean, modos, galeria mobile).
 * HTML continua com data-skin="arielle" e data-carmelo-marca por marca.
 */
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

export function buildCarmeloFiorVitrineB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="arielle"');
}

export function buildCarmeloFiorVitrineCatalogLayoutCss() {
  const s = 'html[data-skin="arielle"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-masthead--brand-dark {
      background: #1c1c1c;
    }
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn {
      background: var(--accent);
    }
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn:hover,
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn.is-open {
      background: var(--accent-bright);
    }
    ${s} .savane-vitrine-view-mode-fab-trigger {
      background: #1c1c1c;
    }
    ${s} .savane-vitrine-view-mode-fab.is-open .savane-vitrine-view-mode-fab-trigger {
      background: #fff;
      color: #1c1c1c;
    }
    ${s} .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
    }
    ${s} .btn-primary:hover {
      background: var(--accent-bright);
      border-color: var(--accent-bright);
    }
    ${s} .b2b-facet-hub-link {
      color: rgba(255, 255, 255, 0.92);
      font-size: 0.82rem;
      font-weight: 600;
      text-decoration: none;
      margin-right: 8px;
    }`;
}