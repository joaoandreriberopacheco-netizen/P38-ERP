/**
 * Produtos com estoque CFFP (ex.: comprados pelo sócio, vendidos na loja):
 * aparecem nas vendas, mas não entram no faturamento/margem da empresa.
 */
import { roundToTwoDecimals, resolveValorPedidoVenda } from '@/lib/financialUtils';
import { resolvePedidoVendaTotais } from '@/lib/pedidoVendaValores';
import {
  alocarReceitaPedidoNasLinhas,
  itensPedidoValidos,
  resolverMargemProdutoKey,
  resolverValorTotalPedido,
} from '@/lib/relatorioMargemCalculos';
import {
  buildMapProdutoEstoqueCffp,
  isProdutoEstoqueCffp,
  normalizeNomeProdutoCffp,
} from '@/lib/produtoEstoqueCffpFlags';

export { buildMapProdutoEstoqueCffp, isProdutoEstoqueCffp };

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

/** Recolhimento normal do turno (vai para o financeiro / conta destino). */
export function isMovimentoRecolhimentoTurnoPDV(tipo) {
  return tipo === 'Sangria' || tipo === 'Recolhimento de Caixa';
}

/** Repasse do valor CFFP — só sai da gaveta, sem lançamento financeiro. */
export function isMovimentoRepasseCffp(tipo) {
  return tipo === TIPO_MOVIMENTO_RECOLHIMENTO_ESTOQUE_CFFP || tipo === 'Recolhimento Estoque Terceiro';
}

export function resolveLinhaProdutoId(item) {
  if (!item) return '';
  return String(
    item.produto_id
    || item.produtoId
    || item.dados?.produto_id
    || '',
  ).trim();
}

function linhaProdutoNome(item) {
  return item?.produto_nome || item?.dados?.produto_nome || '';
}

/** Garante `valor_total` = valor pago (com desconto) para ratear CFFP como na margem/consulta. */
function pedidoParaRateioCffp(pedido) {
  if (!pedido) return pedido;
  const totalPago = roundToTwoDecimals(resolveValorPedidoVenda(pedido));
  if (totalPago <= 0) return pedido;
  const { subtotal, desconto } = resolvePedidoVendaTotais(pedido);
  return {
    ...pedido,
    valor_total: totalPago,
    total: totalPago,
    ...(subtotal > 0 ? { subtotal } : {}),
    ...(desconto > 0 ? { valor_desconto: desconto } : {}),
  };
}

export function linhaVendaEhCffp(item, ctx = {}) {
  return produtoEhCffpLinha(item, ctx);
}

function produtoEhCffpLinha(item, { produtoMap, produtosById, nomesCffp } = {}) {
  const key = resolveLinhaProdutoId(item);
  if (key) {
    if (produtoMap instanceof Map && produtoMap.has(key)) return produtoMap.get(key);
    if (produtosById?.[key]) return isProdutoEstoqueCffp(produtosById[key]);
  }
  const nome = normalizeNomeProdutoCffp(linhaProdutoNome(item));
  if (nome && nomesCffp instanceof Set && nomesCffp.has(nome)) return true;
  return false;
}

/**
 * Valor do pedido que pertence a linhas de estoque CFFP (desconto rateado).
 */
export function valorEstoqueCffpNoPedido(pedido, ctx = {}) {
  const pedidoRateio = pedidoParaRateioCffp(pedido);
  const itens = itensPedidoValidos(pedidoRateio);
  if (!itens.length) return 0;

  const alocacoes = alocarReceitaPedidoNasLinhas(pedidoRateio);
  let total = 0;
  for (let i = 0; i < itens.length; i += 1) {
    const item = itens[i];
    if (!produtoEhCffpLinha(item, ctx)) continue;
    total += Number(alocacoes[i]?.receita_liquida ?? alocacoes[i]?.total_recebido ?? 0) || 0;
  }
  return roundToTwoDecimals(total);
}

export function valorReceitaLojaNoPedido(pedido, ctx) {
  const pedidoRateio = pedidoParaRateioCffp(pedido);
  const bruto = resolverValorTotalPedido(pedidoRateio);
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
export function resumoVendasEstoqueCffpPorProduto(vendas = [], ctx = {}) {
  const { produtoMap, produtosById, produtos = [], nomesCffp } = ctx;
  const byId = { ...(produtosById || {}) };
  for (const p of produtos) {
    if (p?.id) byId[String(p.id)] = p;
  }
  const lineCtx = { produtoMap, produtosById: byId, nomesCffp };

  const acc = new Map();

  for (const pedido of vendas || []) {
    const pedidoRateio = pedidoParaRateioCffp(pedido);
    const itens = itensPedidoValidos(pedidoRateio);
    const alocacoes = alocarReceitaPedidoNasLinhas(pedidoRateio);
    for (let i = 0; i < itens.length; i += 1) {
      const item = itens[i];
      if (!produtoEhCffpLinha(item, lineCtx)) continue;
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