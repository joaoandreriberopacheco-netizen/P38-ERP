/**
 * Carmelo Fior vitrine — extras sobre o facet clássico (data-carmelo-marca + aquarela).
 * Não usa barra preta Savane; hub e masthead iguais ao catálogo clássico por marca.
 */
export function buildCarmeloFiorVitrineCatalogLayoutCss() {
  const s = 'html[data-skin="arielle"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-vitrine-view-mode-fab-trigger {
      background: var(--accent);
      color: #fff;
    }
    ${s} .savane-vitrine-view-mode-fab.is-open .savane-vitrine-view-mode-fab-trigger {
      background: #fff;
      color: var(--accent);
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