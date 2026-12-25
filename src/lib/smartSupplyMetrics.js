/**
 * SMART SUPPLY — métricas por SKU (Ponto Futuro 30d, Sugestão de compra −PF + 20d).
 */
import { buildProjecaoEstoque30d } from '@/lib/calcularSugestaoCompraVelocidade';
import { calcularMediaDiaVendas60dCalendario } from '@/lib/catalogSalesVelocity';
import { resolvePendentePorProduto } from '@/lib/sugestaoCompraEstoquePendente';
import { arredondarQuantidadeSugestao } from '@/lib/calcularMetasEstoqueVendas';

export const SMART_SUPPLY_DIAS_PONTO_FUTURO = 30;
export const SMART_SUPPLY_DIAS_COLCHAO = 20;

/** @typedef {'red'|'yellow'|'white'} SmartSupplyLed */

/** Estoque atual (físico) para alerta vermelho — mesmo critério do legado «estoque_atual». */
export function resolveEstoqueFisicoProduto(produto) {
  const fisico = Number(produto?.estoque_fisico);
  if (Number.isFinite(fisico)) return fisico;
  const atual = Number(produto?.estoque_atual);
  if (Number.isFinite(atual)) return atual;
  return 0;
}

/**
 * @param {number} estoqueFisico
 * @param {number} pendenteVirtual
 * @param {boolean} useVirtual
 */
export function resolveEstoqueEfetivoBase(estoqueFisico, pendenteVirtual, useVirtual) {
  const fisico = Number(estoqueFisico) || 0;
  const pendente = Number(pendenteVirtual) || 0;
  const efetivo = useVirtual ? fisico + pendente : fisico;
  return { fisico, pendente, efetivo };
}

/**
 * @param {object} produto
 * @param {number} mediaDia
 * @param {{ fisico: number, pendente: number, efetivo: number }} estoque
 */
export function computeSmartSupplyQuantities(produto, mediaDia, estoque) {
  const m = Number(mediaDia) || 0;
  const projecao = buildProjecaoEstoque30d(produto, estoque.efetivo, m);
  const pf = Number(projecao.projecao_estoque_30d_base);
  const faltaPf = Number.isFinite(pf) ? Math.max(0, -pf) : 0;
  let sugestaoBase = 0;
  if (faltaPf > 0 || pf < 0) {
    sugestaoBase = faltaPf + m * SMART_SUPPLY_DIAS_COLCHAO;
  }
  if (sugestaoBase > 0) {
    sugestaoBase = arredondarQuantidadeSugestao(sugestaoBase, produto, 'auto');
  }
  return {
    mediaDia: m,
    pontoFuturoBase: pf,
    projecao,
    sugestaoCompraBase: sugestaoBase > 0 ? sugestaoBase : 0,
  };
}

/**
 * LEDs de reposição (regra João André / legado PFUT):
 * - Vermelho: estoque atual físico ≤ 0 (zero ou negativo).
 * - Amarelo: ponto futuro (projeção 30d) < 0, com estoque físico > 0.
 * - Branco (OK): restante.
 *
 * @param {number} estoqueAtualFisico
 * @param {number} pontoFuturoBase projeção 30d (estoque base − média×30)
 * @returns {SmartSupplyLed}
 */
export function resolveSmartSupplyLed(estoqueAtualFisico, pontoFuturoBase) {
  const atual = Number(estoqueAtualFisico);
  const fisico = Number.isFinite(atual) ? atual : 0;
  const pf = Number(pontoFuturoBase);
  if (fisico <= 0) return 'red';
  if (Number.isFinite(pf) && pf < 0) return 'yellow';
  return 'white';
}

/**
 * Enriquece produto com `_smartSupply` para a grelha.
 * @param {object} produto
 * @param {object} ctx - { pendentePorProduto, pedidos90d, salesVelocityMap, useVirtual }
 */
export function enrichProdutoSmartSupply(produto, ctx) {
  const pendente = resolvePendentePorProduto(ctx.pendentePorProduto, produto?.id);
  const estoqueFisico = resolveEstoqueFisicoProduto(produto);
  const estoque = resolveEstoqueEfetivoBase(estoqueFisico, pendente, ctx.useVirtual === true);
  const media = calcularMediaDiaVendas60dCalendario(produto, ctx.pedidos90d || []);
  const qty = computeSmartSupplyQuantities(produto, media.mediaDia, estoque);
  const led = resolveSmartSupplyLed(estoqueFisico, qty.pontoFuturoBase);

  return {
    ...produto,
    _smartSupply: {
      ...estoque,
      ...qty,
      led,
      teveMedia: media.teveMedia,
    },
  };
}

export function produtoSmartSupplyEmAlerta(produto) {
  const ss = produto?._smartSupply;
  if (!ss) return false;
  return ss.led === 'red' || ss.led === 'yellow';
}

export function produtoSmartSupplySugestaoEfetiva(produto, qtdAjustadaMap = {}) {
  const id = produto?.id;
  const base = Number(produto?._smartSupply?.sugestaoCompraBase) || 0;
  if (id != null && qtdAjustadaMap[id] != null && qtdAjustadaMap[id] !== '') {
    const parsed = Number(String(qtdAjustadaMap[id]).replace(',', '.'));
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return base;
}