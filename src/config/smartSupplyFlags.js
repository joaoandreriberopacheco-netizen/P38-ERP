/**
 * SMART SUPPLY — módulo canónico de reposição (página própria).
 *
 * Rota: `SugestoesCompra` — filtros, categorias e chamadas independentes do Catálogo.
 * Portal Hierarquia = preview por LINHA antes de ir ao módulo completo.
 */
export const SMART_SUPPLY_PAGE = 'SugestoesCompra';

/** @deprecated Não usar no catálogo — redirecionamentos legados ignoram o parâmetro. */
export const SMART_SUPPLY_VISTA_PARAM = 'vista=smart-supply';

export function buildSmartSupplyPagePath(createPageUrl) {
  return createPageUrl(SMART_SUPPLY_PAGE);
}

/** Alias — links antigos que apontavam ao catálogo passam a abrir a página SS. */
export function buildSmartSupplyCatalogPath(createPageUrl) {
  return buildSmartSupplyPagePath(createPageUrl);
}

export const SMART_SUPPLY_TITLE = 'SMART SUPPLY';

export const SMART_SUPPLY_SUBTITLE =
  'Árvore de reposição, Ponto Futuro, sugestão de compra e envio para cotação';

/** Nome curto para menus e permissões. */
export const SMART_SUPPLY_MENU_LABEL = 'SMART SUPPLY';

/** Portal = laboratório/preview; produção = SMART_SUPPLY_PAGE. */
export const SMART_SUPPLY_PORTAL_PREVIEW_LABEL = 'Preview SMART SUPPLY (piloto)';