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
 * @param {number} estoqueFisico
 * @param {number} pontoFuturoBase
 * @returns {SmartSupplyLed}
 */
export function resolveSmartSupplyLed(estoqueFisico, pontoFuturoBase) {
  const fisico = Number(estoqueFisico) || 0;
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
  const fisico = Number(produto?.estoque_fisico);
  const estoqueFisico = Number.isFinite(fisico) ? fisico : Number(produto?.estoque_atual) || 0;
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