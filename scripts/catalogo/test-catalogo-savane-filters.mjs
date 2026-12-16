#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-savane', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const checks = {
  filterSidebar: html.includes('id="savane-filter-sidebar"'),
  filterRail: html.includes('id="savane-filter-rail"'),
  filterTwoLayers: html.includes('savane-filter-layer-1') && html.includes('savane-filter-layer-2'),
  hoverCascadeJs: html.includes('savaneFilterHoverDesktopGroup') && html.includes('savaneFilterCollapseDesktopSidebar'),
  railLabels: html.includes('savane-filter-rail-label'),
  mastheadBeforeSidebar: html.indexOf('savane-masthead') < html.indexOf('savane-filter-sidebar'),
  sidebarBelowMasthead: html.includes('--savane-masthead-h') && html.includes('top: var(--savane-masthead-h)'),
  filterPanel: html.includes('id="savane-filter-panel"'),
  noMobileBottomMenu: !html.includes('id="savane-filter-bottom"'),
  noMobileToolbarFilters: !html.includes('id="savane-filter-toolbar-open"'),
  mobileMastheadHamburger: html.includes('id="savane-masthead-menu-btn"'),
  mobileMenuWorksOnMobile: !/max-width:\s*720px\)[\s\S]*savane-masthead-menu-btn \{ display: none/.test(html),
  mobileUsesSidebarNotBottomSheet: /max-width:\s*720px\)[\s\S]*savane-filter-sheet[\s\S]*display: none/.test(html),
  mobilePaleteBar: html.includes('savane-mobile-qty-bar') && html.includes('start-qty-savane-m'),
  mobileRailTapJs: html.includes('savaneFilterMediaMobile()') && html.includes('savaneFilterOpenDesktop(group)'),
  clearRailResetsImmediately: html.includes('savaneFilterClearFromRail') && html.includes("group === 'clear'"),
  sidebarAboveToolbar: /savane-filter-sidebar[\s\S]*z-index:\s*9[02]/.test(html) && /data-skin="savane"\][\s\S]*\.toolbar[\s\S]*z-index:\s*30/.test(html),
  filterSheet: html.includes('id="savane-filter-sheet"'),
  appShellNoSidePadding: /app-shell-savane[\s\S]*padding-left:\s*0/.test(html),
  mastheadMenuBtn: html.includes('id="savane-masthead-menu-btn"'),
  noRailIcons: !html.includes('savane-filter-rail-ico'),
  menuToggleJs: html.includes('savaneToggleFilterMenu'),
  filterMeta: /const SAVANE_FILTER_META = \{/.test(html),
  filterFmtInJson: html.includes('"filter_fmt"'),
  filterUsoInJson: html.includes('"filter_uso"'),
  dataSavaneAttr: html.includes('data-savane-formato'),
  applySavaneFilter: html.includes('savaneRowPassesFacetFilters'),
  filterCss: html.includes('savane-filter-rail') && html.includes('savane-masthead-menu-btn'),
  montserratTags: /savane-filter-tag[\s\S]*Montserrat/.test(html),
  panelBackNotDoubleX:
    html.includes('id="savane-filter-panel-back"') && !html.includes('id="savane-filter-panel-close-mobile"'),
  fulgetFormato:
    html.includes('"descricao":"FULGET CINZA"') && html.includes('"formato":"38.5x38.5"'),
  fulgetFilterMeta: html.includes('"id":"38.5x38.5","label":"38,5×38,5"'),
  tipologiaUiLabel:
    html.includes('savane-filter-rail-label">Tipologia</')
    && html.includes('data-savane-filter-group="textura">Tipologia</')
    && html.includes('"title":"Tipologia"')
    && html.includes('Tipologia Savane'),
  tipologiaBadgeTitle:
    html.includes('function catalogFacetTextureBadgeTitle')
    && html.includes("CATALOG_SKIN === 'savane' ? 'Tipologia'"),
  formatoGuide: html.includes('id="b2b-formato-guide"') && html.includes('B2B_FORMATO_GUIDE_SRC'),
  formatoGuideZoom: html.includes('openB2bFormatoGuideZoom'),
  cardSpecStackedHead:
    html.includes('pedido-card-spec-stacked') && html.includes('<thead><tr>'),
  fabricanteCodigoOnly:
    html.includes('function catalogCodigoFabricante')
    && html.includes('catalog-meta-fabricante')
    && !html.includes('function renderSavaneCatalogMeta'),
  pedidoRichCardsOnly:
    html.includes('pedido-overlay--rich-cards')
    && html.includes('function renderPedidoSelectionCard')
    && html.includes('renderCatalogCardCarmelo(rowData.item, cardOpts)')
    && html.includes('catalog-card-spec-sub'),
  cardVersaleteLayout:
    html.includes('catalog-card-text-col')
    && html.includes('font-variant: small-caps')
    && html.includes('catalog-card-spec-block'),
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, checks }, null, 2));
process.exit(ok ? 0 : 1);