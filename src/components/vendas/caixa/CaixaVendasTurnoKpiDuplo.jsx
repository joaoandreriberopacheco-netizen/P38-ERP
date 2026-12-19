import React from 'react';
import CaixaValorDisplay from '@/components/vendas/caixa/CaixaValorDisplay';
import CffpVendasResumoEye from '@/components/vendas/CffpVendasResumoEye';
import { caixaTypo } from '@/lib/caixaP38Theme';
import { cn } from '@/lib/utils';

/**
 * Dois totais do turno, sempre separados: loja e estoque CFFP (não somar num único número).
 */
export default function CaixaVendasTurnoKpiDuplo({
  totalLoja = 0,
  totalCffp = 0,
  resumoCffp = [],
  compact = false,
  className = '',
  align = 'right',
}) {
  const rowClass = cn(
    'flex items-baseline gap-2',
    align === 'right' ? 'justify-between' : 'justify-start',
  );
  const labelClass = compact
    ? 'text-[10px] uppercase tracking-wider text-muted-foreground font-medium'
    : `${caixaTypo.label} text-muted-foreground`;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className={rowClass}>
        <span className={labelClass}>Total Vendas</span>
        <CaixaValorDisplay valor={totalLoja} tone="success" signed size={compact ? 'sm' : 'md'} />
      </div>
      <div className={rowClass}>
        <span className={cn(labelClass, 'inline-flex items-center gap-0.5 min-w-0')}>
          <span className="truncate">Vendas CFFP</span>
          <CffpVendasResumoEye resumo={resumoCffp} valorTotal={totalCffp} />
        </span>
        <CaixaValorDisplay valor={totalCffp} tone="success" signed size={compact ? 'sm' : 'md'} />
      </div>
    </div>
  );
}