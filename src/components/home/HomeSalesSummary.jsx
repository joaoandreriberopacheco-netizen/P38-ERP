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
  const { kpis, isPending, isError, isSuccess, loadKPIs } = useKPIsCache({ enabled: true });
  const mostrarZeradoSuspeito = isSuccess && !isPending && (Number(kpis.vendasHoje) || 0) === 0;

  const valorCffp = Number(kpis.valorVendasCffp) || 0;
  const resumoCffp = Array.isArray(kpis.resumoVendasCffp) ? kpis.resumoVendasCffp : [];
  const temCffp = valorCffp > 0.009;
  const temCatalogoCffp = Boolean(kpis.temCatalogoCffp);
  const podeExpandirCffp = temCffp || temCatalogoCffp;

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
      ) : isError ? (
        <div className="space-y-2">
          <p className="text-sm text-destructive">Não foi possível carregar as vendas de hoje.</p>
          <button
            type="button"
            onClick={() => loadKPIs()}
            className="text-sm font-medium text-primary underline touch-manipulation"
          >
            Tentar novamente
          </button>
        </div>
      ) : showBalance ? (
        <>
          <p className="text-3xl font-bold text-foreground mb-1">
            R$ {formatValor(kpis.valorVendasHoje)}
          </p>
          <p className="text-sm text-muted-foreground">
            Total da loja (sem CFFP)
          </p>
          <p className="text-xs text-muted-foreground/80 mt-0.5">
            {kpis.vendasHoje} {kpis.vendasHoje === 1 ? 'venda realizada' : 'vendas realizadas'}
          </p>
          {mostrarZeradoSuspeito ? (
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
              Nenhuma venda encontrada para o dia. Puxe a tela para atualizar ou toque em tentar de novo.
              <button
                type="button"
                onClick={() => loadKPIs()}
                className="ml-1 underline font-medium touch-manipulation"
              >
                Atualizar
              </button>
            </p>
          ) : null}

          {cffpExpanded && podeExpandirCffp ? (
            <div className="mt-4 pt-4 border-t border-border/40 space-y-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Vendas CFFP</p>
              <p className="text-2xl font-bold text-foreground">
                R$ {formatValor(valorCffp)}
              </p>
              {!temCffp && temCatalogoCffp ? (
                <p className="text-xs text-muted-foreground">
                  Nenhuma venda CFFP no dia ainda.
                </p>
              ) : null}
              {resumoCffp.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-muted-foreground pt-1">
                  {resumoCffp.map((row) => (
                    <li
                      key={row.produto_id || row.produto_nome}
                      className="flex justify-between gap-2"
                    >
                      <span className="truncate">{row.produto_nome}</span>
                      <span className="shrink-0 text-right font-mono">
                        {formatQty(row.quantidade)} un. · R$ {formatValor(row.valor)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {podeExpandirCffp ? (
            <div className={cn('flex justify-center', cffpExpanded ? 'mt-3' : 'mt-4')}>
              <button
                type="button"
                onClick={() => setCffpExpanded((v) => !v)}
                className={cn(
                  'p-2 rounded-full text-muted-foreground',
                  'hover:bg-muted hover:text-foreground transition-colors touch-manipulation',
                  temCffp && 'ring-1 ring-amber-300/50 dark:ring-amber-700/40',
                )}
                aria-expanded={cffpExpanded}
                aria-label={cffpExpanded ? 'Recolher vendas CFFP' : 'Expandir vendas CFFP'}
              >
                {cffpExpanded ? (
                  <ChevronUp className="w-5 h-5" aria-hidden />
                ) : (
                  <ChevronDown className="w-5 h-5" aria-hidden />
                )}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="text-3xl font-bold text-muted-foreground/50 mb-1">••••••</div>
      )}
    </div>
  );
}