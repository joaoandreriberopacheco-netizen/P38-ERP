/**
 * Ordem canónica na árvore: comp1 → comp2 (atributo 1 / formato) → comp3 (atributo 2 / modelo).
 * Alguns cadastros legados gravaram formato em H3 e modelo em H2 — normalizamos só na leitura da UI.
 */

function norm(value) {
  return String(value ?? '').trim();
}

/** Dimensão típica de piso/revestimento: 90X90, 62×120, 45 x 45. */
export function looksLikeCeramicaPorcelanatoFormato(value) {
  const raw = norm(value);
  if (!raw) return false;
  const compact = raw.replace(/\s+/g, '').replace(/×/gi, 'x');
  if (/^\d{2,4}x\d{2,4}/i.test(compact)) return true;
  if (/^\d{2,3}\s*[xX×]\s*\d{2,3}/.test(raw)) return true;
  return false;
}

/**
 * @returns {{ h1: string, h2: string, h3: string }}
 */
export function resolveCompraAttributeLayers(produto) {
  const h1 = norm(produto?.campo_hierarquico_1);
  let h2 = norm(produto?.campo_hierarquico_2);
  let h3 = norm(produto?.campo_hierarquico_3);

  if (
    h2
    && h3
    && looksLikeCeramicaPorcelanatoFormato(h3)
    && !looksLikeCeramicaPorcelanatoFormato(h2)
  ) {
    [h2, h3] = [h3, h2];
  }

  return { h1, h2, h3 };
}