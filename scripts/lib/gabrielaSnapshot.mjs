import { enrichAllWithTechHtml, fetchAllGabrielaProdutos, GABCER_SITE } from './gabrielaCatalog.mjs';

export const FABRICANTE = {
  slug: 'gabriela',
  nome: 'Gabriella Revestimentos',
  grupo: 'Gabriella',
  site: GABCER_SITE,
  categoria: 'revestimentos',
};

export async function fetchAllProdutos(opts = {}) {
  const skipEnrich = opts.skipEnrich === true;
  const raw = await fetchAllGabrielaProdutos(opts);
  if (skipEnrich) {
    const { normalizeGabrielaProduct } = await import('./gabrielaCatalog.mjs');
    return raw.map((r) => normalizeGabrielaProduct(r)).filter(Boolean);
  }
  return enrichAllWithTechHtml(raw, opts);
}

export function buildSnapshot(produtos) {
  const por_colecao = {};
  const por_formato = {};
  const por_material = {};
  for (const p of produtos) {
    const col = p.colecao_slug || p.colecao || '—';
    por_colecao[col] ??= [];
    por_colecao[col].push(p.id);
    const fmt = p.formato || '—';
    por_formato[fmt] ??= [];
    por_formato[fmt].push(p.id);
    const mat = p.material || '—';
    por_material[mat] ??= [];
    por_material[mat].push(p.id);
  }
  return {
    fabricante: FABRICANTE.slug,
    exportedAt: new Date().toISOString(),
    source: `${GABCER_SITE}/wp-json/wc/store/v1/products`,
    count: produtos.length,
    produtos,
    por_colecao,
    por_formato,
    por_material,
    meta: {
      grupo: FABRICANTE.grupo,
      marca: FABRICANTE.nome,
    },
  };
}

export function loadSnapshotFromFile(snapshot) {
  if (!snapshot?.produtos?.length) return null;
  return snapshot;
}