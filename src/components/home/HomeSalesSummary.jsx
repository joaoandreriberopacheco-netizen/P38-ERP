import React from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { roundToTwoDecimals, formatCurrency } from '@/lib/financialUtils';
import { useKPIsCache } from '@/hooks/useKPIsCache';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

function formatValor(valor) {
  return formatCurrency(roundToTwoDecimals(valor || 0));
}

function formatQty(qty) {
  const n = Number(qty) || 0;
  if (Math.abs(n - Math.round(n)) < 0.0001) {
    return Math.round(n).toLocaleString('pt-BR');
  }
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function SalesSummarySkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Carregando resumo de vendas">
      <Skeleton className="h-9 w-44 rounded-lg" />
      <Skeleton className="h-4 w-36 rounded-md" />
    </div>
  );
}

/** Resumo de vendas do dia — total da loja; CFFP em bloco expansível. */
export default function HomeSalesSummary() {
  const [showBalance, setShowBalance] = React.useState(false);
  const [cffpExpanded, setCffpExpanded] = React.useState(false);
  const { kpis, isPending } = useKPIsCache({ enabled: true });

  const valorCffp = Number(kpis.valorVendasCffp) || 0;
  const resumoCffp = Array.isArray(kpis.resumoVendasCffp) ? kpis.resumoVendasCffp : [];
  const temCffp = valorCffp > 0.009;

  return (
    <div className="bg-card rounded-3xl p-6 shadow-sm border border-border/40">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">Resumo de Vendas</p>
          <p className="text-xs text-muted-foreground/80 mt-0.5">Hoje</p>
        </div>
        <button
          type="button"
          onClick={() => setShowBalance(!showBalance)}
          className="p-2 hover:bg-muted rounded-xl transition-colors touch-manipulation"
          aria-label={showBalance ? 'Ocultar valores' : 'Mostrar valores'}
        >
          {showBalance ? (
            <Eye className="w-5 h-5 text-muted-foreground" />
          ) : (
            <EyeOff className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
      </div>
      {isPending ? (
        <SalesSummarySkeleton />
      ) : showBalance ? (
        <>
          <p className="text-3xl font-bold text-foreground mb-1">
            R$ {formatValor(kpis.valorVendasHoje)}
          </p>
          <p className="text-sm text-muted-foreground">
            {kpis.vendasHoje} {kpis.vendasHoje === 1 ? 'venda realizada' : 'vendas realizadas'}
          </p>
          <p className="text-[10px] text-muted-foreground/80 mt-1 uppercase tracking-wide">
            Total da loja (sem produtos CFFP)
          </p>

          {temCffp ? (
            <div className="mt-4 pt-3 border-t border-border/40">
              <button
                type="button"
                onClick={() => setCffpExpanded((v) => !v)}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2 rounded-xl',
                  'text-xs font-medium uppercase tracking-wide text-amber-800 dark:text-amber-300',
                  'hover:bg-amber-500/10 transition-colors touch-manipulation',
                )}
                aria-expanded={cffpExpanded}
                aria-label={cffpExpanded ? 'Ocultar vendas CFFP' : 'Mostrar vendas CFFP'}
              >
                {cffpExpanded ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
                <span>{cffpExpanded ? 'Ocultar vendas CFFP' : 'Vendas CFFP do dia'}</span>
              </button>

              {cffpExpanded ? (
                <div className="mt-3 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-muted-foreground">Vendas CFFP</span>
                    <span className="text-lg font-semibold font-mono text-amber-800 dark:text-amber-300">
                      R$ {formatValor(valorCffp)}
                    </span>
                  </div>
                  {resumoCffp.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-foreground/90">
                      {resumoCffp.map((row) => (
                        <li
                          key={row.produto_id || row.produto_nome}
                          className="flex justify-between gap-2"
                        >
                          <span className="truncate">{row.produto_nome}</span>
                          <span className="shrink-0 text-right font-mono text-muted-foreground">
                            {formatQty(row.quantidade)} un.
                            <br />
                            R$ {formatValor(row.valor)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <div className="text-3xl font-bold text-muted-foreground/50 mb-1">••••••</div>
      )}
    </div>
  );
}