/**
 * Snapshot Grupo Rocha — portal público.
 */
import { ROCHA_PORTAL_BASE, fetchAllProdutos } from './rochaCatalog.mjs';

export const FABRICANTE = {
  slug: 'rocha',
  nome: 'Grupo Rocha',
  site: ROCHA_PORTAL_BASE,
  categoria: 'pisos-revestimentos',
  pais: 'BR',
  polo: 'Nacional',
  nota: 'Catálogo B2B P38 — portalgruporocha.com.br',
};

export { fetchAllProdutos };

export function buildSnapshot(produtos) {
  const por_formato = {};
  for (const p of produtos) {
    const fmt = p.formato || '—';
    if (!por_formato[fmt]) por_formato[fmt] = [];
    por_formato[fmt].push(p.id);
  }
  return {
    fabricante: FABRICANTE.slug,
    exportedAt: new Date().toISOString(),
    source: `${ROCHA_PORTAL_BASE}/produtos`,
    count: produtos.length,
    produtos,
    por_formato,
    meta: {
      portfolio: true,
      fabricanteUf: 'SC',
    },
  };
}

export function loadSnapshotFromFile(snapshot) {
  if (!snapshot?.produtos?.length) return null;
  return snapshot;
}