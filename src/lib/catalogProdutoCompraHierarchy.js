import { getCatalogo4x3Row } from '@/lib/catalogo4x3Client';

/**
 * Campos hierárquicos + nome (mesma regra que scripts/lib/catalogo4x3ProdutoEntityPatch.mjs).
 * H1–H3 = comp1–3 · H4 = linha · H5 = subcategoria · nome = novo_sku.
 */
export function hierarchyPatchFromCatalogo4x3Row(row) {
  if (!row) return null;
  const h1 = String(row.comp1 || '').trim();
  if (!h1) return null;
  const nome = String(row.novo_sku || row.sku_atual || '').trim();
  const norm = (s) => {
    const t = String(s ?? '').trim();
    return t ? t.toUpperCase() : null;
  };
  return {
    campo_hierarquico_1: h1.toUpperCase(),
    campo_hierarquico_2: norm(row.comp2),
    campo_hierarquico_3: norm(row.comp3),
    campo_hierarquico_4: norm(row.linha),
    campo_hierarquico_5: norm(row.subcategoria),
    ...(nome ? { nome: nome.toUpperCase() } : {}),
  };
}

function joinHierarchyFields(produto) {
  return [
    produto?.campo_hierarquico_1,
    produto?.campo_hierarquico_2,
    produto?.campo_hierarquico_3,
    produto?.campo_hierarquico_4,
    produto?.campo_hierarquico_5,
  ]
    .map((c) => String(c || '').trim())
    .filter(Boolean)
    .join(' ');
}

/** Rótulo de vitrine no modo produto compra (H1→atributos; nome Excel quando existir). */
export function getCatalogProdutoCompraDisplayName(produto) {
  const row = getCatalogo4x3Row(produto);
  if (row?.novo_sku) return row.novo_sku;
  if (row?.sku_atual) return row.sku_atual;
  const joined = joinHierarchyFields(produto);
  if (joined) return joined;
  return produto?.nome || '—';
}

export function enrichProdutoCatalogoProdutoCompra(produto) {
  const row = getCatalogo4x3Row(produto);
  return {
    ...produto,
    _catalogo4x3: row || produto?._catalogo4x3 || null,
    nome_catalogo: getCatalogProdutoCompraDisplayName(produto),
  };
}

export function enrichProdutosCatalogoProdutoCompra(produtos = []) {
  return (produtos || []).map(enrichProdutoCatalogoProdutoCompra);
}