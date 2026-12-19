/**
 * Produtos com estoque CFFP (ex.: comprados pelo sócio, vendidos na loja):
 * aparecem nas vendas, mas não entram no faturamento/margem da empresa.
 */
import { roundToTwoDecimals } from '@/lib/financialUtils';
import {
  alocarReceitaPedidoNasLinhas,
  itensPedidoValidos,
  resolverMargemProdutoKey,
  resolverValorTotalPedido,
} from '@/lib/relatorioMargemCalculos';

export const TIPO_MOVIMENTO_RECOLHIMENTO_ESTOQUE_CFFP = 'Recolhimento Estoque CFFP';

/** Tipos que retiram dinheiro da gaveta PDV (sem necessariamente gerar lançamento financeiro). */
export function isMovimentoSaidaGavetaPDV(tipo) {
  return (
    tipo === 'Sangria'
    || tipo === 'Recolhimento de Caixa'
    || tipo === TIPO_MOVIMENTO_RECOLHIMENTO_ESTOQUE_CFFP
    || tipo === 'Recolhimento Estoque Terceiro'
  );
}

export function isMovimentoRecolhimentoFinanceiroPDV(tipo) {
  return tipo === 'Sangria' || tipo === 'Recolhimento de Caixa';
}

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

function produtoEhCffp(produtoId, produtoMap, produtosById) {
  if (produtoId == null || produtoId === '') return false;
  const key = String(produtoId);
  if (produtoMap instanceof Map && produtoMap.has(key)) return produtoMap.get(key);
  if (produtosById && produtosById[key]) return isProdutoEstoqueCffp(produtosById[key]);
  return false;
}

/**
 * Valor do pedido que pertence a linhas de estoque CFFP (desconto rateado).
 */
export function valorEstoqueCffpNoPedido(pedido, { produtoMap, produtosById } = {}) {
  const itens = itensPedidoValidos(pedido);
  if (!itens.length) return 0;

  const alocacoes = alocarReceitaPedidoNasLinhas(pedido);
  let total = 0;
  for (let i = 0; i < itens.length; i += 1) {
    const item = itens[i];
    if (!produtoEhCffp(item.produto_id, produtoMap, produtosById)) continue;
    total += Number(alocacoes[i]?.receita_liquida ?? alocacoes[i]?.total_recebido ?? 0) || 0;
  }
  return roundToTwoDecimals(total);
}

export function valorReceitaLojaNoPedido(pedido, ctx) {
  const bruto = resolverValorTotalPedido(pedido);
  const cffp = valorEstoqueCffpNoPedido(pedido, ctx);
  return roundToTwoDecimals(Math.max(0, bruto - cffp));
}

export function somarEstoqueCffpNasVendas(vendas = [], ctx = {}) {
  return roundToTwoDecimals(
    (vendas || []).reduce((s, v) => s + valorEstoqueCffpNoPedido(v, ctx), 0),
  );
}

export function somarReceitaLojaNasVendas(vendas = [], ctx = {}) {
  return roundToTwoDecimals(
    (vendas || []).reduce((s, v) => s + valorReceitaLojaNoPedido(v, ctx), 0),
  );
}

/**
 * Quantidade e valor por produto (estoque CFFP) no turno/período.
 */
export function resumoVendasEstoqueCffpPorProduto(vendas = [], { produtoMap, produtosById, produtos = [] } = {}) {
  const byId = { ...(produtosById || {}) };
  for (const p of produtos || []) {
    if (p?.id) byId[String(p.id)] = p;
  }

  const acc = new Map();

  for (const pedido of vendas || []) {
    const itens = itensPedidoValidos(pedido);
    const alocacoes = alocarReceitaPedidoNasLinhas(pedido);
    for (let i = 0; i < itens.length; i += 1) {
      const item = itens[i];
      if (!produtoEhCffp(item.produto_id, produtoMap, byId)) continue;
      const key = resolveMargemProdutoKey(item);
      const nome =
        item.produto_nome
        || byId[String(item.produto_id)]?.nome
        || key
        || 'Produto';
      const qty =
        Number(
          item.quantidade_base
            ?? (Number(item.quantidade || 0) * Number(item.fator_conversao || 1))
            ?? item.quantidade
            ?? 0,
        ) || 0;
      const valor = Number(alocacoes[i]?.receita_liquida ?? 0) || 0;
      const prev = acc.get(key) || {
        produto_id: item.produto_id,
        produto_nome: nome,
        quantidade: 0,
        valor: 0,
      };
      prev.quantidade += qty;
      prev.valor = roundToTwoDecimals(prev.valor + valor);
      prev.produto_nome = nome;
      acc.set(key, prev);
    }
  }

  return [...acc.values()].sort((a, b) => String(a.produto_nome).localeCompare(String(b.produto_nome), 'pt-BR'));
}