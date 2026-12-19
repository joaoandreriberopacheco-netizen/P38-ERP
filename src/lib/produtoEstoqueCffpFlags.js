/** Flags CFFP no cadastro de produto — módulo sem dependências para evitar ciclo de import. */

function truthyFlag(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

export function isProdutoEstoqueCffp(produto) {
  if (!produto) return false;
  if (truthyFlag(produto.estoque_cffp)) return true;
  if (truthyFlag(produto.dados?.estoque_cffp)) return true;
  if (truthyFlag(produto.estoque_terceiro)) return true;
  return truthyFlag(produto.dados?.estoque_terceiro);
}

export function buildMapProdutoEstoqueCffp(produtos = []) {
  const map = new Map();
  for (const p of produtos) {
    if (!p?.id) continue;
    map.set(String(p.id), isProdutoEstoqueCffp(p));
  }
  return map;
}