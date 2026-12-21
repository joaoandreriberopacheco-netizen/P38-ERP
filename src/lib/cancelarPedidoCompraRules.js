/**
 * Regras puras para anulação de pedido de compra (sem dependências de UI/API).
 */

/**
 * @param {object} pedido
 * @param {object[]} [lancamentos]
 * @param {(lancamentos: object[]) => boolean} [temParcelaPaga]
 * @returns {{ ok: boolean, motivo?: string }}
 */
export function pedidoCompraPodeSerAnulado(pedido, lancamentos, temParcelaPaga) {
  const temPago =
    typeof temParcelaPaga === 'function'
      ? temParcelaPaga(lancamentos || [])
      : (lancamentos || []).some((l) => String(l?.status || '').toLowerCase() === 'pago');

  if (!pedido?.id) return { ok: false, motivo: 'Pedido inválido.' };
  if (pedido.status === 'Rascunho') {
    return { ok: false, motivo: 'Para rascunhos, use «Excluir» no card.' };
  }
  if (pedido.status === 'Cancelado') {
    return { ok: false, motivo: 'Este pedido já está cancelado.' };
  }
  if (temPago) {
    return {
      ok: false,
      motivo: 'Existem parcelas já pagas. Não é possível anular aqui — acione o financeiro.',
    };
  }
  return { ok: true };
}