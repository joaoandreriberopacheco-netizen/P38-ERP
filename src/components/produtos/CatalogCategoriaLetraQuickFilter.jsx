import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/components/utils';
import {
  CATALOGO_CATEGORIA_LETRAS,
  CATALOGO_CATEGORIA_LETRA_TITLES,
} from '@/lib/catalogCategoriaLetra';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  PRODUTOS_CHIP_ACTIVE,
  PRODUTOS_CHIP_IDLE,
  PRODUTOS_CHIP_SHELL,
  PRODUTOS_DROPDOWN_MENU,
  PRODUTOS_FILTER_OPEN,
  PRODUTOS_ICON_BTN,
} from '@/lib/produtosP38Theme';

const CHIP_BASE =
  'h-8 min-w-[1.75rem] px-1.5 rounded-lg text-xs font-semibold transition-colors border border-transparent';

function mobileSummary(letra) {
  const current = letra || 'all';
  if (current === 'all') return { short: 'Área', detail: 'Todas (A–J)' };
  return {
    short: current,
    detail: `${current} — ${CATALOGO_CATEGORIA_LETRA_TITLES[current] || 'Categoria'}`,
  };
}

function LetraChipRow({ current, onChange, className = '', letters = CATALOGO_CATEGORIA_LETRAS }) {
  return (
    <div className={cn(PRODUTOS_CHIP_SHELL, className)} role="group" aria-label="Filtro rápido por área A–J">
      <button
        type="button"
        onClick={() => onChange('all')}
        className={cn(CHIP_BASE, 'px-2 font-medium', current === 'all' ? PRODUTOS_CHIP_ACTIVE : PRODUTOS_CHIP_IDLE)}
        title="Todas as áreas (A–J)"
        aria-pressed={current === 'all'}
      >
        Tod
      </button>
      {letters.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={cn(CHIP_BASE, current === value ? PRODUTOS_CHIP_ACTIVE : PRODUTOS_CHIP_IDLE)}
          title={`${value} — ${CATALOGO_CATEGORIA_LETRA_TITLES[value] || ''}`}
          aria-pressed={current === value}
        >
          {value}
        </button>
      ))}
    </div>
  );
}

/** Atalho A–J na `categoria_nome` — igual à ideia do XX na busca do catálogo. */
export default function CatalogCategoriaLetraQuickFilter({ letra = 'all', onChange, letters }) {
  const current = letra || 'all';
  const isActive = current !== 'all';
  const summary = mobileSummary(current);
  const [open, setOpen] = useState(false);

  const handleChange = (value) => {
    onChange(value);
    setOpen(false);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'desktop-layout:hidden flex h-10 max-w-[7.5rem] flex-shrink-0 items-center gap-1 rounded-xl px-2.5 text-left transition-colors',
              PRODUTOS_ICON_BTN,
              isActive && PRODUTOS_FILTER_OPEN,
              isActive ? 'text-[#a8942e] dark:text-[#a4ce33]' : 'text-muted-foreground',
            )}
            title={summary.detail}
            aria-label={`Área: ${summary.detail}`}
          >
            <span className="flex min-w-0 flex-col leading-none">
              <span className="text-[9px] font-medium uppercase tracking-wide opacity-70">Área</span>
              <span className="truncate text-xs font-semibold">{summary.short}</span>
            </span>
            <ChevronDown className="ml-auto h-3.5 w-3.5 flex-shrink-0 opacity-70" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          className={cn('w-[min(20rem,calc(100vw-1.5rem))] rounded-xl p-3', PRODUTOS_DROPDOWN_MENU)}
        >
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Categoria cadastro (A–J)
          </p>
          <LetraChipRow current={current} onChange={handleChange} letters={letters} />
        </PopoverContent>
      </Popover>

      <LetraChipRow
        current={current}
        onChange={onChange}
        letters={letters}
        className="hidden desktop-layout:flex flex-shrink-0 flex-wrap max-w-[min(100%,28rem)]"
      />
    </>
  );
}