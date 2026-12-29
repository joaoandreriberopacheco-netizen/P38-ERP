import { REFERENCIA_CONTAGEM_EXPRESS } from '@/lib/contagemExpressApply';
import {
  extrairReferenciaSessao,
  isSessaoContagemExpress,
  movimentoPertenceSessaoContagemExpress,
} from '@/lib/contagemExpressSessao';
import { invokeRecalcularEstoqueProduto } from '@/lib/p38StockRecalc';

export async function listarMovimentosContagemExpressSessao(base44, sessao) {
  if (!sessao?.id) return [];
  const movs = await base44.entities.MovimentacaoEstoque.list('-created_date', 5000);
  return (movs || []).filter(
    (m) =>
      m.referencia_tipo === REFERENCIA_CONTAGEM_EXPRESS &&
      movimentoPertenceSessaoContagemExpress(m, sessao),
  );
}

/**
 * Remove sessão de Contagem Express: apaga ajustes de inventário, recalcula produtos e exclui a conferência.
 */
export async function excluirContagemExpressComDependencias(
  base44,
  sessao,
  { origem = 'ExclusaoDocumentos' } = {},
) {
  if (!sessao?.id) {
    throw new Error('Sessão de contagem inválida.');
  }
  if (!isSessaoContagemExpress(sessao)) {
    throw new Error('O documento não é uma Contagem Express.');
  }

  const movimentos = await listarMovimentosContagemExpressSessao(base44, sessao);
  const produtosRecalc = new Set();

  for (const mov of movimentos) {
    if (!mov?.id) continue;
    await base44.entities.MovimentacaoEstoque.delete(mov.id);
    if (mov.produto_id) produtosRecalc.add(mov.produto_id);
  }

  for (const produtoId of produtosRecalc) {
    await invokeRecalcularEstoqueProduto(base44, produtoId);
  }

  await base44.entities.ConferenciaEstoque.delete(sessao.id);

  const codigo = extrairReferenciaSessao(sessao);
  return {
    codigo,
    origem,
    movimentosRemovidos: movimentos.length,
    produtosRecalculados: produtosRecalc.size,
  };
}