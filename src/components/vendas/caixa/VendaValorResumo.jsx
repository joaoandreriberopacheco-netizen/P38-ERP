import React from 'react';
import { cn } from '@/components/utils';
import CaixaValorDisplay, { formatCaixaR } from '@/components/vendas/caixa/CaixaValorDisplay';
import { caixaClasses } from '@/lib/caixaP38Theme';
import { roundToTwoDecimals } from '@/lib/financialUtils';
import { resolvePedidoVendaTotais } from '@/lib/pedidoVendaValores';
import {
  valorEstoqueCffpNoPedido,
  valorReceitaLojaNoPedido,
} from '@/lib/vendaEstoqueCffp';

/**
 * Subtotal riscado, desconto e total — usado nos cards de consulta de vendas.
 */
export default function VendaValorResumo({
  venda,
  size = 'sm',
  className,
  /** Quando filtrado por forma de pagamento, destaca o valor nessa forma. */
  valorDestaque,
  formaPagamentoLabel,
  pagamentoMisto = false,
  cffpVendasCtx = null,
}) {
  const {
    subtotal,
    desconto,
    total,
    temDesconto,
    percentualDescontoLabel,
  } = resolvePedidoVendaTotais(venda);
  const valorCffpPedido = cffpVendasCtx?.produtoMap
    ? valorEstoqueCffpNoPedido(venda, cffpVendasCtx)
    : 0;
  const pedidoMistoCffp = valorCffpPedido > 0.009 && total > valorCffpPedido + 0.009;
  const totalLojaPedido = cffpVendasCtx?.produtoMap
    ? valorReceitaLojaNoPedido(venda, cffpVendasCtx)
    : total;
  const totalBase = pedidoMistoCffp && valorDestaque == null ? totalLojaPedido : total;
  const valorExibir = valorDestaque != null ? roundToTwoDecimals(valorDestaque) : totalBase;
  const descontoTexto = percentualDescontoLabel
    ? `−${formatCaixaR(desconto)} (${percentualDescontoLabel}%)`
    : `−${formatCaixaR(desconto)}`;

  const sizeMap = {
    sm: { total: 'sm', meta: 'text-[11px]' },
    md: { total: 'md', meta: 'text-xs' },
  };
  const sz = sizeMap[size] || sizeMap.sm;
  const dangerText = caixaClasses('danger').text;

  return (
    <div className={cn('flex flex-col items-end gap-0.5 text-right flex-shrink-0 min-w-[9.5rem]', className)}>
      {temDesconto && (
        <>
          <span className={cn(sz.meta, 'text-muted-foreground line-through tabular-nums whitespace-nowrap')}>
            {formatCaixaR(subtotal)}
          </span>
          <span
            className={cn(sz.meta, dangerText, 'tabular-nums whitespace-nowrap')}
            data-pulse-sensor="venda-desconto-percentual"
          >
            {descontoTexto}
          </span>
        </>
      )}
      <CaixaValorDisplay valor={valorExibir} tone="success" size={sz.total} />
      {pedidoMistoCffp && valorDestaque == null && (
        <span className={cn(sz.meta, 'text-muted-foreground/80 max-w-[11rem] leading-snug')}>
          Pedido {formatCaixaR(total)}
          <span className="block text-[10px] text-amber-800/90 dark:text-amber-300/90">
            Itens CFFP não entram no total
          </span>
        </span>
      )}
      {pagamentoMisto && formaPagamentoLabel && valorDestaque != null && (
        <span className={cn(sz.meta, 'text-amber-700 dark:text-amber-300 max-w-[11rem] leading-snug')}>
          {formatCaixaR(valorDestaque)} em {formaPagamentoLabel}
          {total > valorExibir + 0.009 ? ` · venda ${formatCaixaR(total)}` : ''}
        </span>
      )}
    </div>
  );
}
