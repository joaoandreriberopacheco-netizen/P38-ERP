/**
 * Catálogo produto-compra: árvore e vitrine leem **apenas o Supabase**.
 * Excel → `scripts/sync-catalogo-4x3-hierarquia-supabase.mjs` (ou equivalente) para carga em massa.
 */

/**
 * Campos hierárquicos + nome (mesma regra que scripts/lib/catalogo4x3ProdutoEntityPatch.mjs).
 * H1–H3 = atributos compra · H4 = linha · H5 = subcategoria.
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

/** @deprecated Use presença de H1 no Supabase. */
export function produtoNoMapaCatalogo4x3(produto) {
  return Boolean(String(produto?.campo_hierarquico_1 ?? '').trim());
}

/** Rótulo de vitrine: `nome` do cadastro Supabase. */
export function getCatalogProdutoCompraDisplayName(produto) {
  const nome = String(produto?.nome ?? '').trim();
  return nome || produto?.codigo_interno || '—';
}

export function enrichProdutoCatalogoProdutoCompra(produto) {
  return {
    ...produto,
    _catalogo4x3: null,
    nome_catalogo: getCatalogProdutoCompraDisplayName(produto),
  };
}

export function enrichProdutosCatalogoProdutoCompra(produtos = []) {
  return (produtos || []).map(enrichProdutoCatalogoProdutoCompra);
}