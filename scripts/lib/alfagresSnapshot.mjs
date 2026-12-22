/**
 * Snapshot Alfagrês — portal público (HTML).
 */
import { ALFAGRES_SITE, fetchAllAlfagresProdutos } from './alfagresCatalog.mjs';

export const FABRICANTE = {
  slug: 'alfagres',
  nome: 'Alfagrês',
  site: ALFAGRES_SITE,
  categoria: 'pisos-revestimentos',
  pais: 'BR',
  polo: 'São Paulo (indústria Arbecerâmica)',
  nota: 'Catálogo B2B P38 — exploratório; embalagem não exposta no HTML público.',
};

export { fetchAllAlfagresProdutos as fetchAllProdutos };

export function buildSnapshot(produtos) {
  const por_formato = {};
  const por_linha = {};
  for (const p of produtos) {
    const fmt = p.formato || '—';
    por_formato[fmt] ??= [];
    por_formato[fmt].push(p.id);
    const lin = p.linha_slug || p.tipologia || '—';
    por_linha[lin] ??= [];
    por_linha[lin].push(p.id);
  }
  return {
    fabricante: FABRICANTE.slug,
    exportedAt: new Date().toISOString(),
    source: `${ALFAGRES_SITE}/produtos/`,
    count: produtos.length,
    produtos,
    por_formato,
    por_linha,
    meta: {
      portfolio: true,
      fabricanteUf: 'SP',
      grupo: 'Arbecerâmica',
      catalogoPdf: `${ALFAGRES_SITE}/wp-content/uploads/2023/09/Catálogo-Alfagrês-Jun-2026.pdf`,
    },
  };
}

export function loadSnapshotFromFile(snapshot) {
  if (!snapshot?.produtos?.length) return null;
  return snapshot;
}