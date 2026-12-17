import {
  fetchAllCejatelProdutos,
  normalizeCejatelProduct,
} from './cejatelCatalog.mjs';

export const FABRICANTE = {
  slug: 'cejatel',
  nome: 'Cejatel',
  grupo: 'Grupo Cejatel',
  site: 'https://www.cejatel.com.br',
  categoria: 'revestimentos',
};

export async function fetchAllProdutos(opts = {}) {
  return fetchAllCejatelProdutos(opts);
}

export function buildSnapshot(produtosRaw) {
  const produtos = produtosRaw.map(normalizeCejatelProduct).filter(Boolean);
  const por_formato = {};
  const por_marca = {};
  for (const p of produtos) {
    const fmt = p.formato || '—';
    if (!por_formato[fmt]) por_formato[fmt] = [];
    por_formato[fmt].push(p.id);
    const mk = p.marca_nome || 'Cejatel';
    if (!por_marca[mk]) por_marca[mk] = [];
    por_marca[mk].push(p.id);
  }

  return {
    fabricante: FABRICANTE.slug,
    exportedAt: new Date().toISOString(),
    source: 'https://www.cejatel.com.br/wp-json/wc/store/v1/products',
    count: produtos.length,
    produtos,
    por_formato,
    por_marca,
    meta: {
      grupo: FABRICANTE.grupo,
      marca: FABRICANTE.marca,
    },
  };
}

export function loadSnapshotFromFile(snapshot) {
  if (!snapshot?.produtos?.length) return null;
  return snapshot;
}