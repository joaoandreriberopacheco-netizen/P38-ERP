import { isCotacaoAberta } from '@/lib/cotacaoExpressUtils';

function quantidadeItemCotacao(item = {}) {
  const base = Number(item.quantidade_base);
  if (Number.isFinite(base) && base > 0) return base;
  const q = Number(item.quantidade) || 0;
  const fator = Number(item.fator_conversao) || 1;
  return q * fator;
}

/**
 * @param {Array} cotacoes
 * @returns {Map<string, Array<{ cotacaoId, numero, status, qtdBase, dataAbertura }>>}
 */
export function buildCotacoesAbertasPorProduto(cotacoes = []) {
  const map = new Map();
  for (const cot of cotacoes || []) {
    if (!isCotacaoAberta(cot?.status)) continue;
    const itens = Array.isArray(cot.itens) ? cot.itens : [];
    for (const item of itens) {
      const pid = item?.produto_id;
      if (!pid) continue;
      const key = String(pid);
      const row = {
        cotacaoId: cot.id,
        numero: cot.numero || '—',
        status: cot.status,
        qtdBase: quantidadeItemCotacao(item),
        dataAbertura: cot.data_abertura || cot.created_date || '',
      };
      const list = map.get(key) || [];
      list.push(row);
      map.set(key, list);
    }
  }
  return map;
}

export function produtoTemCotacaoAberta(index, produtoId) {
  if (!produtoId) return false;
  const list = index?.get?.(String(produtoId)) || index?.[String(produtoId)];
  return Array.isArray(list) ? list.length > 0 : false;
}

export function listCotacoesAbertasProduto(index, produtoId) {
  if (!produtoId) return [];
  return index?.get?.(String(produtoId)) || index?.[String(produtoId)] || [];
}