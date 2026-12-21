/** Stubs para `gerar-html-tintao-catalogo` (skin Rocha). PagLeve não usa estes helpers. */

export function extractImagensFromRocha(prod) {
  const url = String(prod?.imagem_url || '').trim();
  if (!url.startsWith('http')) return [];
  return [{ url, tipo: 'principal' }];
}

export function rochaProdutoPageUrl(prod) {
  return String(prod?.produto_url || prod?.url || '').trim();
}