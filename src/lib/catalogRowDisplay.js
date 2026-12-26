import { getCatalogo4x3DisplayName } from '@/lib/catalogo4x3Client';
import { getCatalogProdutoCompraDisplayName } from '@/lib/catalogProdutoCompraHierarchy';

/** Descrição de vitrine na árvore e na tabela plana do catálogo. */
export function getCatalogRowDisplayName(produto, hierarchyMode = 'cadastro') {
  if (hierarchyMode === '4x3') {
    return produto?.nome_catalogo || getCatalogo4x3DisplayName(produto);
  }
  if (hierarchyMode === 'produto-compra') {
    return produto?.nome_catalogo || getCatalogProdutoCompraDisplayName(produto);
  }
  return produto?.nome || '—';
}