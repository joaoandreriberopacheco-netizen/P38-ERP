/**
 * Snapshot Savane — portfolio P38.
 */
import { SAVANE_BASE, fetchAllProdutos } from './savaneCatalog.mjs';

export const FABRICANTE = {
  slug: 'savane',
  nome: 'Savane',
  site: SAVANE_BASE,
  categoria: 'revestimentos',
  pais: 'BR',
  polo: 'Rio Claro / SP',
  nota: 'Portfolio white-label P38 — catálogo público savane.com.br',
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
    source: `${SAVANE_BASE}/transaction/Product/ProductController/index`,
    count: produtos.length,
    produtos,
    por_formato,
    meta: {
      portfolio: true,
      fabricanteUf: 'SP',
    },
  };
}

export function loadSnapshotFromFile(snapshot) {
  if (!snapshot?.produtos?.length) return null;
  return snapshot;
}