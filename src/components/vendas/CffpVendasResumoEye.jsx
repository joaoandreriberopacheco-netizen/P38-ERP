import React from 'react';
import { Info } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatCaixaR } from '@/components/vendas/caixa/CaixaValorDisplay';
import { cn } from '@/lib/utils';

function formatQty(qty) {
  const n = Number(qty) || 0;
  if (Math.abs(n - Math.round(n)) < 0.0001) {
    return Math.round(n).toLocaleString('pt-BR');
  }
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

/**
 * Ícone com detalhe das vendas CFFP (quantidade por produto + valor).
 */
export default function CffpVendasResumoEye({
  resumo = [],
  valorTotal = 0,
  className = '',
  size = 'sm',
}) {
  const total = Number(valorTotal) || 0;
  if (total < 0.009 && (!resumo || resumo.length === 0)) return null;

  const iconClass = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex items-center justify-center rounded-lg p-1 text-amber-700 dark:text-amber-400',
            'hover:bg-amber-500/10 transition-colors align-middle',
            className,
          )}
          aria-label="Detalhar vendas CFFP (fora do faturamento da loja)"
        >
          <Info className={iconClass} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[min(100vw-2rem,20rem)]" align="end">
        <p className="text-xs font-semibold text-foreground mb-1">Vendas CFFP</p>
        <p className="text-xs text-muted-foreground mb-3">
          Não entram no total da loja nem na margem. Valor já com descontos rateados.
        </p>
        <p className="text-sm font-mono font-medium text-foreground mb-2">
          Total CFFP: {formatCaixaR(total)}
        </p>
        {resumo?.length > 0 ? (
          <ul className="space-y-1.5 text-xs text-foreground/90 max-h-48 overflow-y-auto">
            {resumo.map((row) => (
              <li key={row.produto_id || row.produto_nome} className="flex justify-between gap-2">
                <span className="truncate">{row.produto_nome}</span>
                <span className="shrink-0 text-right font-mono text-muted-foreground">
                  {formatQty(row.quantidade)} un.
                  <br />
                  {formatCaixaR(row.valor)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Sem detalhe por produto.</p>
        )}
      </PopoverContent>
    </Popover>
  );
}