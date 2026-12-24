import React from 'react';
import { cn } from '@/components/utils';
import { TREE_GRID_EXPAND_ALL_LEVEL } from '@/components/produtos/treegrid/LevelControl';
import { smartSupplyLevelBtn, smartSupplyLevelBtnActive } from '@/components/compras/smartSupplyTheme';

const LEVELS = [
  { value: 1, label: '1', title: 'Só famílias principais' },
  { value: 2, label: '2', title: 'Até 2º nível' },
  { value: 3, label: '3', title: 'Até 3º nível' },
  { value: 4, label: '4', title: 'Até 4º nível' },
  { value: TREE_GRID_EXPAND_ALL_LEVEL, label: 'todos', title: 'Expandir tudo' },
];

export default function SmartSupplyLevelControl({ level, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium text-muted-foreground/80">Por hierarquia</span>
      <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06] p-0.5">
        {LEVELS.map(({ value, label, title }) => (
          <button
            key={value}
            type="button"
            title={title}
            onClick={() => onChange(value)}
            className={cn(
              smartSupplyLevelBtn,
              level === value && smartSupplyLevelBtnActive,
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}