import React, { useMemo, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { useCompactShell } from '@/hooks/use-breakpoint';
import { cn } from '@/lib/utils';
import { dataHoje } from '@/components/utils/dateUtils';
import { formatCompetenciaLabel, shiftCompetencia } from '@/lib/budgetCalculos';
import { normalizarCompetenciaPedidoCompra } from '@/lib/pedidoCompraCompetencia';

const MONTH_INPUT_CLASS =
  'h-11 w-full text-sm bg-card dark:bg-muted border-0 shadow-sm rounded-xl px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function CompetenciaPickerBody({ draftMonth, setDraftMonth, onAdd, compact }) {
  return (
    <div className={cn('flex flex-col gap-3', compact ? 'px-1' : '')}>
      <p className="text-xs text-muted-foreground">
        Escolha o mês e ano e toque em incluir. Pode selecionar vários meses.
      </p>
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          className="min-h-11 min-w-11 rounded-xl bg-card text-sm font-medium shadow-sm hover:bg-secondary/40"
          aria-label="Mês anterior"
          onClick={() => setDraftMonth((c) => shiftCompetencia(c, -1))}
        >
          ‹
        </button>
        <input
          type="month"
          value={draftMonth}
          onChange={(e) => setDraftMonth(e.target.value)}
          className={cn(MONTH_INPUT_CLASS, 'max-w-[11rem]')}
          aria-label="Competência mês e ano"
        />
        <button
          type="button"
          className="min-h-11 min-w-11 rounded-xl bg-card text-sm font-medium shadow-sm hover:bg-secondary/40"
          aria-label="Próximo mês"
          onClick={() => setDraftMonth((c) => shiftCompetencia(c, 1))}
        >
          ›
        </button>
      </div>
      <p className="text-center text-sm text-muted-foreground">
        {formatCompetenciaLabel(draftMonth)}
      </p>
      <button
        type="button"
        className="min-h-11 w-full rounded-xl bg-[#4a5240] text-sm font-medium text-white shadow-sm dark:bg-[#636B2F]"
        onClick={() => onAdd(draftMonth)}
      >
        Incluir competência
      </button>
    </div>
  );
}

/**
 * Seletor multi-mês YYYY-MM — Drawer no mobile, Popover no desktop (mesmo componente).
 * Sem ícones Lucide; só texto no painel de filtros.
 */
export default function FiltroCompetenciaMulti({ value = [], onChange, className }) {
  const isMobile = useCompactShell();
  const [open, setOpen] = useState(false);
  const [draftMonth, setDraftMonth] = useState(() => dataHoje().slice(0, 7));

  const sorted = useMemo(
    () => [...(value || [])].map(normalizarCompetenciaPedidoCompra).filter(Boolean).sort(),
    [value],
  );

  const addMonth = (raw) => {
    const ym = normalizarCompetenciaPedidoCompra(raw);
    if (!ym || sorted.includes(ym)) {
      if (isMobile) setOpen(false);
      return;
    }
    onChange?.([...sorted, ym].sort());
    if (isMobile) setOpen(false);
  };

  const removeMonth = (ym) => {
    onChange?.(sorted.filter((c) => c !== ym));
  };

  const triggerLabel =
    sorted.length === 0
      ? 'Selecionar competências'
      : sorted.length === 1
        ? formatCompetenciaLabel(sorted[0])
        : `${sorted.length} competências`;

  const chips = sorted.length > 0 && (
    <div className="flex flex-wrap gap-1.5">
      {sorted.map((ym) => (
        <span
          key={ym}
          className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] text-foreground shadow-sm"
        >
          <span>{formatCompetenciaLabel(ym)}</span>
          <button
            type="button"
            className="rounded-full px-1 text-muted-foreground hover:text-foreground"
            aria-label={`Remover ${formatCompetenciaLabel(ym)}`}
            onClick={() => removeMonth(ym)}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );

  const openPicker = () => {
    setDraftMonth(sorted[0] || dataHoje().slice(0, 7));
    setOpen(true);
  };

  if (isMobile) {
    return (
      <div className={cn('space-y-2', className)}>
        {chips}
        <button
          type="button"
          onClick={openPicker}
          className="flex min-h-11 w-full items-center justify-between rounded-xl bg-card px-3 text-sm text-foreground shadow-sm"
        >
          <span className="truncate">{triggerLabel}</span>
          <span className="text-xs text-muted-foreground shrink-0">Alterar</span>
        </button>
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent className="font-din-1451">
            <DrawerHeader>
              <DrawerTitle className="text-base font-medium">Competência</DrawerTitle>
            </DrawerHeader>
            <div className="px-4 pb-8">
              <CompetenciaPickerBody
                draftMonth={draftMonth}
                setDraftMonth={setDraftMonth}
                onAdd={addMonth}
                compact
              />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      {chips}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            onClick={() => {
              setDraftMonth(sorted[0] || dataHoje().slice(0, 7));
            }}
            className="flex min-h-11 w-full items-center justify-between rounded-xl bg-card px-3 text-sm text-foreground shadow-sm hover:bg-secondary/20"
          >
            <span>{sorted.length ? 'Adicionar outro mês' : triggerLabel}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(100vw-2rem,20rem)] font-din-1451">
          <p className="mb-2 text-[11px] font-light uppercase tracking-wide text-muted-foreground">
            Competência
          </p>
          <CompetenciaPickerBody
            draftMonth={draftMonth}
            setDraftMonth={setDraftMonth}
            onAdd={addMonth}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}