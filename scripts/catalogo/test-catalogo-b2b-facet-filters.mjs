#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const targets = [
  { name: 'formigres', file: path.join(ROOT, 'deploy', 'catalogo-formigres', 'catalogo.html') },
  { name: 'arielle', file: path.join(ROOT, 'deploy', 'catalogo-carmelo-fior', 'marcas', 'arielle', 'index.html') },
  { name: 'fiorano', file: path.join(ROOT, 'deploy', 'catalogo-carmelo-fior', 'marcas', 'fiorano', 'index.html') },
];

function checkHtml(name, html) {
  const isCarmeloMarcaDeploy = name === 'arielle' || name === 'fiorano';
  const checks = {
    name,
    mastheadMenu: html.includes('id="savane-masthead-menu-btn"'),
    filterSidebar: html.includes('id="savane-filter-sidebar"'),
    facetJs: html.includes('b2bFacetFiltersEnabled'),
    applyFacet: html.includes('savaneRowPassesFacetFilters'),
    clearRail: html.includes('savaneFilterClearFromRail'),
    appShellClass: html.includes('app-shell-b2b-facet'),
    mastheadPinCss:
      html.includes('.b2b-facet-masthead-wrap') &&
      /b2b-facet-masthead-wrap[\s\S]{0,200}position:\s*sticky/.test(html),
    mobileFilterFab:
      html.includes('id="b2b-facet-filter-fab"') && html.includes('initB2bFacetFilterFab'),
    noThemeFab: !html.includes('id="theme-toggle"'),
    menuFabBottomLeft:
      /\.b2b-facet-filter-fab[\s\S]{0,200}bottom:\s*calc\(/.test(html) &&
      !/\.b2b-facet-filter-fab[\s\S]{0,200}top:\s*max\(8px/.test(html),
    filterRailActiveChips:
      html.includes('id="savane-filter-rail-active"') && html.includes('savaneFilterRenderRailActiveBadges'),
    filterTagsGrid:
      html.includes('savane-filter-tags--grid') && html.includes('savaneFilterSortFormatoList'),
    sidebarSwipeDismiss:
      html.includes('initSavaneFilterSidebarSwipe') && html.includes('is-swipe-dragging'),
    noOldSiteBarOnly: isCarmeloMarcaDeploy || name === 'formigres'
      ? html.indexOf('<header class="savane-masthead"') <
        html.indexOf('<div class="toolbar toolbar-carmelo-lean"')
      : html.indexOf('savane-masthead') < html.indexOf('class="toolbar"'),
    cssBackdropScoped: html.includes('html[data-skin="formigres"] .savane-filter-backdrop'),
    cssNotHideHtmlRoot: !/html\[data-skin="formigres"\],\s*\n\s*html\[data-skin="arielle"\] \.savane-filter-backdrop/.test(
      html,
    ),
    regimeHydrateGuard:
      html.includes('regimeDialogHydrating') &&
      html.includes('setRegimeDialogEnabledChecked') &&
      html.includes('regimeLegacyToggleHydrating'),
    regimeNoForceEnableOnOpen:
      !html.includes("regimeDialogMode === 'enable' ? true") &&
      !html.includes('openRegimeDialog(on ? \'edit\' : \'enable\')'),
  };
  if (name === 'formigres') {
    checks.formatoGuide = html.includes('id="b2b-formato-guide"');
    checks.formatoGuideZoom = html.includes('openB2bFormatoGuideZoom');
    checks.mastheadLeanChrome =
      html.includes('savane-masthead--lean') && html.includes('b2b-facet-masthead-stat');
    checks.descontoInSidebar =
      html.includes('id="savane-filter-rail-desconto"') &&
      html.includes('id="savane-filter-desconto-body"') &&
      !html.includes('savane-masthead-tools">\n          <div class="site-desconto');
    checks.mobileSidebarClose = html.includes('id="savane-filter-mobile-close"');
    checks.formigresRichCard =
      html.includes('B2B_RICH_CARD = true') && html.includes('catalog-card-carmelo');
    checks.lineItemTotalOnRichCard =
      html.includes('catalog-card-spec-sub') &&
      html.includes("label: 'Total'") &&
      html.includes('renderCatalogCardCarmelo(rowData.item, cardOpts)');
    checks.formigresLeanToolbar =
      html.includes('toolbar-carmelo-lean') && !html.includes('id="clear-qty-main"');
    checks.formigresPdfLogo = html.includes('const PDF_BRAND_LOGO = "data:');
    checks.formigresPdfAccent = html.includes('const PDF_PRINT_ACCENT = "#b01219"');
    checks.formigresOnboarding =
      html.includes('id="catalog-tour-overlay"') && html.includes('formigres-catalog-tour-v3');
    checks.tourInSidebar = html.includes('id="savane-filter-rail-tour"');
    checks.regimeSuframaDialog =
      html.includes('id="regime-overlay"') &&
      html.includes('regime-dialog--facet') &&
      html.includes('B2B_REGIME_IN_SIDEBAR = false') &&
      html.includes('"regimeUseDialog":true') &&
      !html.includes('id="savane-filter-regime-body"');
    checks.noHelpTourFab = !html.includes('id="help-tour-fab"');
    checks.b2bRichCatalogCss = html.includes('/* b2b-rich-catalog */');
    checks.carmeloCardSpecVisible =
      html.includes('.catalog-card-carmelo .pedido-card-spec') &&
      html.includes(':not(.catalog-card-carmelo) .pedido-card-spec');
    checks.catalogoSoFormatoFacet =
      html.includes('b2bFacetCatalogoSoFormato') && html.includes('b2bFacetFiltersEnabled');
    checks.usoLegendLayout =
      html.includes('savane-filter-tag--legend') && html.includes('savaneFilterUsoLegendTagHtml');
    checks.cardLinhaBadge =
      html.includes('pedido-meta-linha-text') && html.includes('catalogLinhaBadgeLabel');
    checks.cardUsoSquare =
      html.includes('pedido-meta-uso-sq') && html.includes('catalogUsoCodeFromItem');
    checks.formatoDisplayNoBrokenRegex =
      html.includes('function b2bFormatoDisplay') &&
      !html.includes("f.replace(/./g") &&
      html.includes("if (c === '.') out += ','");
    checks.cardTexturaPillSavane =
      html.includes('html[data-skin="formigres"] .pedido-meta-textura') &&
      html.includes('html[data-skin="savane"] .pedido-meta-textura');
    checks.thumbFormatoAspect =
      html.includes('function catalogFormatoAspectRatio') &&
      html.includes('catalog-card-thumb-formato') &&
      html.includes('object-fit: contain');
    checks.b2bSearchBarCompact =
      html.includes('min-height: 40px') &&
      html.includes('max-height: 44px') &&
      html.includes('#app-shell.app-shell-b2b-facet .toolbar .search');
  }
  if (name === 'arielle' || name === 'fiorano') {
    checks.carmeloCleanMasthead =
      html.includes('savane-masthead--lean') && html.includes('b2b-facet-masthead-stat');
    checks.mobileSidebarClose = html.includes('id="savane-filter-mobile-close"');
    checks.carmeloWarmBg = html.includes('#f6f5f3');
    checks.catalogCardsHead = !html.includes('id="catalog-mobile-sticky-head"');
    checks.carmeloCartCard = html.includes('catalog-card-carmelo') && html.includes('CARMELO_MARCA_CATALOG = true');
    checks.carmeloCatalogClean = html.includes('/* carmelo-catalog-clean */');
    checks.carmeloAlwaysCards =
      html.includes('catalog-card-carmelo') &&
      /html\[data-carmelo-marca=.*?\] \.catalog-table-wrap[\s\S]{0,80}display: none !important/.test(html);
    checks.carmeloLeanToolbar =
      html.includes('toolbar-carmelo-lean') && !html.includes('id="clear-qty-main"');
    checks.carmeloNoFilterEdge = !html.includes('id="savane-filter-edge-open"');
    checks.carmeloRegimeRail = html.includes('id="savane-filter-rail-regime"');
    checks.formatoSectionJs =
      html.includes('savaneFormatoSection') && html.includes('savane-filter-section-label');
    checks.carmeloSpecBold = html.includes('.catalog-card-carmelo .pedido-card-spec-l');
    checks.carmeloDesktopThumb =
      html.includes('--carmelo-card-thumb') && html.includes('orientation: landscape');
    checks.b2bViewportPortraitMobile = html.includes('b2bCatalogViewportMobile');
    checks.carmeloPdfLogo =
      html.includes('const PDF_BRAND_LOGO = "data:') && html.includes('print-brand-logo');
    checks.usoLegendLayout =
      html.includes('savane-filter-tag--legend') && html.includes('savaneFilterUsoLegendTagHtml');
    checks.carmeloHubLinkMasthead = html.includes('b2b-facet-hub-link') && html.includes('Marcas Carmelo');
    checks.carmeloPdfAccentMarca =
      name === 'arielle'
        ? html.includes('const PDF_PRINT_ACCENT = "#1a5239"')
        : html.includes('const PDF_PRINT_ACCENT = "#1d4ed8"');
    checks.carmeloOnboardingTour =
      html.includes('id="catalog-tour-overlay"') &&
      html.includes('Menu lateral') &&
      html.includes('PDF do pedido (A4)');
    checks.tourInSidebar = html.includes('id="savane-filter-rail-tour"');
    checks.noHelpTourFab = !html.includes('id="help-tour-fab"');
    checks.carmeloTourKeyV2 = html.includes(`carmelo-${name}-catalog-tour-v2`);
    checks.b2bSearchBarCompact =
      html.includes('min-height: 40px') &&
      html.includes('max-height: 44px') &&
      html.includes('#app-shell.app-shell-b2b-facet .toolbar .search');
  }
  if (name === 'fiorano') {
    checks.fioranoMutedAccent = !html.includes('--accent: #2563eb');
    checks.fioranoEmbData =
      html.includes('"marca_nome":"Fiorano"') && html.includes('"m2_por_palete":') && !/"marca_nome":"Fiorano"[^]*?"m2_por_palete":null/.test(html.slice(0, 500000));
    checks.formatoGuide = html.includes('id="b2b-formato-guide"');
    checks.formatoGuideZoom = html.includes('openB2bFormatoGuideZoom');
  }
  if (name === 'arielle') {
    checks.formatoGuide = html.includes('id="b2b-formato-guide"');
    checks.formatoGuideZoom = html.includes('openB2bFormatoGuideZoom');
  }
  return checks;
}

const results = targets.map(({ name, file }) => {
  const html = fs.readFileSync(file, 'utf8');
  const checks = checkHtml(name, html);
  const ok = Object.values(checks).filter((v) => typeof v === 'boolean').every(Boolean);
  return { ok, checks };
});

const ok = results.every((r) => r.ok);
console.log(JSON.stringify({ ok, results }, null, 2));
process.exit(ok ? 0 : 1);