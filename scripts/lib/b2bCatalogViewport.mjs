/**
 * Catálogo B2B — retrato ≈ mobile; tablet/desktop em paisagem ≈ desktop.
 * Tablet em pé (mesmo com largura ~1024px no iPad Pro) mantém experiência mobile.
 */

export const B2B_VIEWPORT_MOBILE_MAX_PX = 899;
export const B2B_VIEWPORT_TABLET_LANDSCAPE_MIN_PX = 900;
export const B2B_VIEWPORT_DESKTOP_LARGE_MIN_PX = 1200;

/** CSS: forçar layout mobile (telefone, tablet em pé). */
export const B2B_MQ_MOBILE_LIKE = `(max-width: ${B2B_VIEWPORT_MOBILE_MAX_PX}px), (orientation: portrait)`;

/** CSS: tablet horizontal / desktop — foto e tipografia maiores. */
export const B2B_MQ_DESKTOP_TABLET = `(orientation: landscape) and (min-width: ${B2B_VIEWPORT_TABLET_LANDSCAPE_MIN_PX}px)`;

/** CSS: desktop largo (paisagem ampla ou monitor). */
export const B2B_MQ_DESKTOP_LARGE = `(orientation: landscape) and (min-width: ${B2B_VIEWPORT_DESKTOP_LARGE_MIN_PX}px), (min-width: ${B2B_VIEWPORT_DESKTOP_LARGE_MIN_PX}px)`;

/** JS inlined no HTML gerado (antes dos filtros Savane). */
export function buildB2bCatalogViewportClientJs() {
  return `
    function b2bCatalogViewportMobile() {
      if (window.matchMedia('(orientation: portrait)').matches) return true;
      return window.matchMedia('(max-width: ${B2B_VIEWPORT_MOBILE_MAX_PX}px)').matches;
    }`;
}