/**
 * SMART SUPPLY — módulo canónico de reposição.
 *
 * Vista canónica: Catálogo → modo Smart Supply (`?vista=smart-supply`).
 * Rotas `SugestoesCompra` / Compras redirecionam para aí.
 *
 * Portal Hierarquia = preview da visão por LINHA (piloto cerâmica) antes
 * de convergir totalmente neste módulo.
 */
export const SMART_SUPPLY_PAGE = 'Produtos';

export const SMART_SUPPLY_VISTA_PARAM = 'vista=smart-supply';

/** URL do Catálogo já no modo reposição. */
export function buildSmartSupplyCatalogPath(createPageUrl) {
  return `${createPageUrl(SMART_SUPPLY_PAGE)}?${SMART_SUPPLY_VISTA_PARAM}`;
}

export const SMART_SUPPLY_TITLE = 'SMART SUPPLY';

export const SMART_SUPPLY_SUBTITLE =
  'Árvore de reposição, Ponto Futuro, sugestão de compra e envio para cotação';

/** Nome curto para menus e permissões. */
export const SMART_SUPPLY_MENU_LABEL = 'SMART SUPPLY';

/** Portal = laboratório/preview; produção = SMART_SUPPLY_PAGE. */
export const SMART_SUPPLY_PORTAL_PREVIEW_LABEL = 'Preview SMART SUPPLY (piloto)';
