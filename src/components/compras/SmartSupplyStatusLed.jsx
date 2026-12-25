import React from 'react';
import { cn } from '@/components/utils';

/** Um único LED por linha (coluna Status); rótulo opcional. */
export function SmartSupplyStatusLed({ tone, showLabel = false, className }) {
  const cls =
    tone === 'red'
      ? 'bg-red-500 animate-pulse'
      : tone === 'yellow'
        ? 'bg-amber-400 dark:bg-yellow-400'
        : tone === 'white'
          ? 'bg-muted-foreground/35'
          : 'bg-muted-foreground/25';

  const label =
    tone === 'red' ? 'Crítico' : tone === 'yellow' ? 'Baixo' : tone === 'white' ? 'Ok' : 'OK';

  return (
    <div
      className={cn('flex items-center justify-start gap-1 min-w-0', className)}
      title={label}
      aria-label={label}
    >
      <span className={cn('inline-block w-1.5 h-1.5 rounded-full flex-shrink-0', cls)} aria-hidden />
      {showLabel ? <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</span> : null}
    </div>
  );
}

export function SmartSupplyCotacaoLed({ active, onClick, className }) {
  if (!active) {
    return <span className={cn('text-[10px] text-muted-foreground', className)}>—</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-[10px] font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400 hover:underline',
        className,
      )}
    >
      Sim
    </button>
  );
}