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

export function normalizeNomeProdutoCffp(nome) {
  return String(nome || '').trim().toLowerCase();
}

export function buildMapProdutoEstoqueCffp(produtos = []) {
  return buildCffpVendasContextFromProdutos(produtos).produtoMap;
}

/** Mapa + nomes para casar linhas de venda (id ou nome do produto). */
export function buildCffpVendasContextFromProdutos(produtos = []) {
  const produtoMap = new Map();
  const produtosById = {};
  const nomesCffp = new Set();

  for (const p of produtos) {
    if (!p?.id) continue;
    const id = String(p.id);
    const flag = isProdutoEstoqueCffp(p);
    produtoMap.set(id, flag);
    produtosById[id] = p;
    if (flag) {
      const nome = normalizeNomeProdutoCffp(p.nome);
      if (nome) nomesCffp.add(nome);
    }
  }

  return { produtoMap, produtosById, nomesCffp };
}

/** Há pelo menos um produto CFFP no contexto para ratear totais (evita mapa vazio zerar a loja). */
export function cffpContextoAtivoParaTotais(ctx) {
  if (!ctx) return false;
  if (ctx.temCatalogoCffp) return true;
  if (ctx.nomesCffp instanceof Set && ctx.nomesCffp.size > 0) return true;
  if (!(ctx.produtoMap instanceof Map) || ctx.produtoMap.size === 0) return false;
  for (const flag of ctx.produtoMap.values()) {
    if (flag) return true;
  }
  return false;
}