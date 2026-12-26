/** Nível visual "todos" no seletor de profundidade da árvore (catálogo / margem). */
import { PRODUTOS_LEVEL_ACTIVE, PRODUTOS_LEVEL_IDLE } from '@/lib/produtosP38Theme';
import { cn } from '@/components/utils';
import { CATALOG_CAMADAS_3, CATALOG_CAMADAS_4 } from '@/lib/catalogCamadasPath';

export const TREE_GRID_EXPAND_ALL_LEVEL = 99;

const CAMADAS_LEVEL_BUTTONS = [
  ...CATALOG_CAMADAS_4.map((c) => ({
    value: c.level,
    label: String(c.level),
    title: c.label,
  })),
  ...CATALOG_CAMADAS_3.map((c) => ({
    value: c.level,
    label: String(c.level),
    title: c.label,
  })),
  {
    value: TREE_GRID_EXPAND_ALL_LEVEL,
    label: 'todos',
    title: 'Expandir até cada SKU',
  },
];

/** Catálogo produto-compra e SMART SUPPLY — escala 4+3 camadas. */
export function CatalogCamadasLevelControl({ level, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1 select-none max-w-full">
      <span className="text-[10px] text-muted-foreground mr-1 shrink-0">camada</span>
      {CAMADAS_LEVEL_BUTTONS.map(({ value, label, title }) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          title={title}
          className={cn(
            'min-w-[22px] h-6 px-1 rounded text-[10px] font-semibold transition-colors',
            level === value ? PRODUTOS_LEVEL_ACTIVE : PRODUTOS_LEVEL_IDLE,
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** @deprecated use CatalogCamadasLevelControl */
export const SmartSupplyLevelControl = CatalogCamadasLevelControl;

export function LevelControl({ level, onChange }) {
  const levels = [
    { value: 1, label: '1', title: 'Mostrar apenas famílias principais' },
    { value: 2, label: '2', title: 'Expandir até o 2º nível' },
    { value: 3, label: '3', title: 'Expandir até o 3º nível' },
    { value: 4, label: '4', title: 'Expandir até o 4º nível' },
    { value: TREE_GRID_EXPAND_ALL_LEVEL, label: 'todos', title: 'Expandir todos os níveis' },
  ];

  return (
    <div className="flex items-center gap-1 select-none">
      <span className="text-[10px] text-muted-foreground mr-1">nível</span>
      {levels.map(({ value, label, title }) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          title={title}
          className={cn(
            'min-w-[24px] h-6 px-1.5 rounded text-[10px] font-semibold transition-colors',
            level === value
              ? PRODUTOS_LEVEL_ACTIVE
              : PRODUTOS_LEVEL_IDLE,
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
