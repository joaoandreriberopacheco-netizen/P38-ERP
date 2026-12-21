/**
 * Limpeza operacional de pedido de compra (estoque, embarques) e exclusão/anulação.
 * Usado pela tela Configurações → Exclusão de Documentos.
 */

import { formatarLogTime } from '@/components/utils/dateUtils';
import {
  cancelarLancamentosNaoPagosPedidoCompra,
  listarLancamentosPedidoCompra,
  temLancamentoPagoParaPedido,
} from '@/lib/pedidoCompraFinanceiro';
import { pedidoCompraPodeSerAnulado } from '@/lib/cancelarPedidoCompraRules';
import { hydrateEmbarquesPedidoFromSql } from '@/lib/fetchEmbarqueItens';
import { reverterRecepcaoEmbarque } from '@/lib/reverterRecepcaoEmbarque';
import { invokeRecalcularConclusaoPedidoCompra, invokeRecalcularEstoqueProduto } from '@/lib/p38StockRecalc';

function embarqueFoiRecebido(embarque) {
  const st = embarque?.status_recebimento || embarque?.status_recebimento_embarque || 'Pendente';
  return Boolean(st && st !== 'Pendente');
}

async function carregarMovimentosPedido(base44, pedidoId) {
  let movs = await base44.entities.MovimentacaoEstoque.filter(
    { referencia_tipo: 'PedidoCompra', referencia_id: pedidoId },
    '-created_date',
    500,
  );
  if (!movs?.length) {
    movs = await base44.entities.MovimentacaoEstoque.filter(
      { referencia_tipo: 'PedidoCompra', referencia_id: String(pedidoId) },
      '-created_date',
      500,
    );
  }
  return movs || [];
}

async function apagarEmbarqueCompleto(base44, embarqueId) {
  if (!embarqueId) return;
  const itens = await base44.entities.EmbarqueItem.filter({ embarque_id: embarqueId });
  for (const row of itens || []) {
    if (row?.id) await base44.entities.EmbarqueItem.delete(row.id);
  }
  await base44.entities.Embarque.delete(embarqueId);
}

/**
 * Reverte recepções, remove embarques e movimentos de estoque (com recálculo).
 * Não mexe em lançamentos nem apaga o cabeçalho do pedido.
 */
export async function limparPedidoCompraMovimentosEEmbarques(base44, pedido) {
  if (!pedido?.id) throw new Error('Pedido não informado.');

  const embarquesRaw = await base44.entities.Embarque.filter({ pedido_compra_id: pedido.id });
  const embarques = await hydrateEmbarquesPedidoFromSql(base44, pedido.id, embarquesRaw || []);
  const movimentos = await carregarMovimentosPedido(base44, pedido.id);

  let recepcoesRevertidas = 0;
  for (const embarque of embarques) {
    if (embarqueFoiRecebido(embarque)) {
      await reverterRecepcaoEmbarque(base44, { pedido, embarque, movimentosExistentes: movimentos });
      recepcoesRevertidas += 1;
    }
    await apagarEmbarqueCompleto(base44, embarque.id);
  }

  const movimentosRestantes = await carregarMovimentosPedido(base44, pedido.id);
  const produtosRecalc = new Set();
  for (const mov of movimentosRestantes) {
    if (mov?.id) await base44.entities.MovimentacaoEstoque.delete(mov.id);
    if (mov?.produto_id) produtosRecalc.add(mov.produto_id);
  }
  for (const produtoId of produtosRecalc) {
    await invokeRecalcularEstoqueProduto(base44, produtoId);
  }

  return {
    embarquesRemovidos: embarques.length,
    recepcoesRevertidas,
    movimentosRemovidos: movimentosRestantes.length,
  };
}

/**
 * Exclusão completa (Configurações → Exclusão de Documentos): mesma ideia do pedido de venda.
 */
export async function excluirPedidoCompraComDependencias(base44, pedido, { origem = 'ExclusaoDocumentos' } = {}) {
  if (!pedido?.id) throw new Error('Pedido não informado.');

  const limpeza = await limparPedidoCompraMovimentosEEmbarques(base44, pedido);

  const lancamentos = await listarLancamentosPedidoCompra(base44, pedido.id);
  for (const l of lancamentos) {
    if (l?.id) await base44.entities.LancamentoFinanceiro.delete(l.id);
  }

  const itensCanon = await base44.entities.PedidoCompraItem.filter({ pedido_compra_id: pedido.id });
  for (const row of itensCanon || []) {
    if (row?.id) await base44.entities.PedidoCompraItem.delete(row.id);
  }

  await base44.entities.PedidoCompra.delete(pedido.id);

  try {
    await invokeRecalcularConclusaoPedidoCompra(base44, pedido.id);
  } catch {
    /* pedido já removido */
  }

  return {
    ...limpeza,
    lancamentosRemovidos: lancamentos.length,
    itensCanonicosRemovidos: (itensCanon || []).length,
    origem,
  };
}

/**
 * Marca Cancelado (uso interno / API); bloqueia se houver parcela paga.
 */
export async function cancelarPedidoCompra(base44, { pedidoId, pedido: pedidoInput, motivo = '', usuario = '' } = {}) {
  const id = pedidoId || pedidoInput?.id;
  if (!id) throw new Error('Pedido não informado.');

  let pedido = pedidoInput;
  if (!pedido?.id) {
    const rows = await base44.entities.PedidoCompra.filter({ id });
    pedido = rows?.[0];
  }
  if (!pedido?.id) throw new Error('Pedido não encontrado.');

  const lancamentos = await listarLancamentosPedidoCompra(base44, pedido.id);
  const elegivel = pedidoCompraPodeSerAnulado(pedido, lancamentos, temLancamentoPagoParaPedido);
  if (!elegivel.ok) throw new Error(elegivel.motivo);

  const limpeza = await limparPedidoCompraMovimentosEEmbarques(base44, pedido);

  const motivoLimpo = String(motivo || '').trim();
  const quem = String(usuario || '').trim() || 'utilizador';
  const nota = `\n[Pedido anulado${motivoLimpo ? `: ${motivoLimpo}` : ''} | ${quem} | ${formatarLogTime()}]`;

  await cancelarLancamentosNaoPagosPedidoCompra(base44, pedido.id, nota);

  await base44.entities.PedidoCompra.update(pedido.id, {
    status: 'Cancelado',
    status_embarque: 'Nenhum',
    percentual_valor_embarcado: 0,
    embarques_registrados: [],
    historico: String(pedido.historico || '') + nota,
  });

  await invokeRecalcularConclusaoPedidoCompra(base44, pedido.id);

  return limpeza;
}

export { pedidoCompraPodeSerAnulado };