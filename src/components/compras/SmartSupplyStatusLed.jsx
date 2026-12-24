import React from 'react';
import { cn } from '@/components/utils';

/** LED alinhado ao catálogo (`StatusDot` / `p38-catalog-dot-ok`). */
export function SmartSupplyStatusLed({ tone, showLabel = false, className }) {
  const cls =
    tone === 'red'
      ? 'bg-red-500 animate-pulse'
      : tone === 'yellow'
        ? 'bg-orange-400'
        : tone === 'white'
          ? 'bg-muted-foreground/40'
          : 'p38-catalog-dot-ok';

  const label =
    tone === 'red' ? 'Crítico' : tone === 'yellow' ? 'Atenção' : tone === 'white' ? 'Ok' : 'Ok';

  return (
    <div className={cn('flex items-center justify-center gap-1', className)}>
      <span
        className={cn('inline-block w-1.5 h-1.5 rounded-full flex-shrink-0', cls)}
        aria-hidden
      />
      {showLabel ? <span className="text-[10px] text-muted-foreground">{label}</span> : null}
    </div>
  );
}

/** Indicador âmbar — cotação aberta (mesma escala visual do catálogo). */
export function SmartSupplyCotacaoLed({ active, onClick, className }) {
  if (!active) {
    return <span className={cn('text-muted-foreground/35 text-xs', className)}>·</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 bg-amber-500',
        'ring-2 ring-amber-500/25 hover:ring-amber-500/45 transition-shadow',
        className,
      )}
      aria-label="Ver cotações abertas"
    />
  );
}