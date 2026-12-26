import { getCatalogo4x3Row } from '@/lib/catalogo4x3Client';

/** Campos Supabase a gravar a partir de uma linha do mapa Excel 4×3. */
export function hierarchyPatchFromCatalogo4x3Row(row) {
  if (!row) return null;
  const h1 = String(row.comp1 || '').trim();
  if (!h1) return null;
  const h2 = String(row.comp2 || '').trim() || null;
  const h3 = String(row.comp3 || '').trim() || null;
  const h4 = String(row.linha || '').trim() || null;
  const nome = String(row.novo_sku || row.sku_atual || '').trim();
  return {
    campo_hierarquico_1: h1.toUpperCase(),
    campo_hierarquico_2: h2 ? h2.toUpperCase() : null,
    campo_hierarquico_3: h3 ? h3.toUpperCase() : null,
    campo_hierarquico_4: h4 ? h4.toUpperCase() : null,
    campo_hierarquico_5: null,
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