/**
 * Catálogo em produção: **só Supabase** (`produto.campo_hierarquico_*`, `categoria_nome`, `nome`, `tags`).
 * O Excel / manifesto JSON é ferramenta de **import em massa** (scripts em `scripts/`), não entra no bundle da app.
 */

import { getCatalogProdutoCompraDisplayName } from '@/lib/catalogProdutoCompraHierarchy';

/** @deprecated Runtime não lê mais o manifesto Excel. */
export function getCatalogo4x3Row() {
  return null;
}

export function getCatalogo4x3DisplayName(produto) {
  return getCatalogProdutoCompraDisplayName(produto);
}

export function getCatalogo4x3Subtitle(produto) {
  const h = [
    produto?.campo_hierarquico_1,
    produto?.campo_hierarquico_2,
    produto?.campo_hierarquico_3,
  ]
    .map((s) => String(s ?? '').trim())
    .filter(Boolean);
  return h.join(' · ');
}

export function enrichProdutoCatalogo4x3(produto) {
  return {
    ...produto,
    _catalogo4x3: null,
    nome_catalogo: getCatalogProdutoCompraDisplayName(produto),
  };
}

export function enrichProdutosCatalogo4x3(produtos = []) {
  return (produtos || []).map(enrichProdutoCatalogo4x3);
}

/** @deprecated Preferir filtros Supabase (H1–H5 preenchidos). */
export function filterProdutosComMapa4x3(produtos = []) {
  return (produtos || []).filter((p) => String(p?.campo_hierarquico_1 ?? '').trim());
}