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
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .b2b-facet-masthead-wrap {
      padding-bottom: 26px;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] header.savane-masthead--lean .b2b-facet-masthead-hub {
      position: absolute;
      left: auto;
      right: max(12px, env(safe-area-inset-right, 0px));
      top: 100%;
      margin-left: 0;
      margin-right: 0;
      padding: 6px 0 0;
      z-index: 1;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .b2b-facet-hub-link--group-logo {
      border: none;
      background: transparent;
      padding: 4px 10px 4px 4px;
      min-height: 44px;
      min-width: 44px;
      border-radius: 8px;
      box-sizing: border-box;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .b2b-facet-hub-link--group-logo:hover {
      background: rgba(0, 0, 0, 0.04);
      border: none;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .b2b-facet-hub-link--group-logo img {
      display: block;
      height: 20px;
      width: auto;
      max-width: 132px;
      object-fit: contain;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .savane-vitrine-mobile-search-toggle {
      background: rgba(0, 0, 0, 0.07);
      color: #181a1b;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
      z-index: 22;
    }
    html[data-savane-layout="vitrine"][data-skin="arielle"] .savane-vitrine-view-mode-fab {
      z-index: 22;
    }`;
}