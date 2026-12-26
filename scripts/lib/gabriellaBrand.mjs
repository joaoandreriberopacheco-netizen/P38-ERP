/**
 * Gabriella vitrine — mesmo chrome B2B que Savane (masthead lean, modos, mobile).
 */
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

export function buildGabriellaB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="gabriela"');
}

/** Ajustes de marca no shell tipo Savane (cores Gabriella). */
export function buildGabriellaCatalogLayoutCss() {
  const s = 'html[data-skin="gabriela"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-masthead--brand-dark {
      background: #1a2e32;
    }
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn {
      background: var(--accent);
    }
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn:hover,
    ${s} .savane-masthead--brand-dark .savane-masthead-menu-btn.is-open {
      background: var(--accent-bright);
    }
    ${s} .savane-vitrine-view-mode-fab-trigger {
      background: #1a2e32;
    }
    ${s} .savane-vitrine-view-mode-fab.is-open .savane-vitrine-view-mode-fab-trigger {
      background: #fff;
      color: #1a2e32;
    }
    ${s} .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
    }
    ${s} .btn-primary:hover {
      background: var(--accent-bright);
      border-color: var(--accent-bright);
    }`;
}