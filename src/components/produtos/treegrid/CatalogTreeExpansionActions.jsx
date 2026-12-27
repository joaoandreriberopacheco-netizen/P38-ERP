import { Button } from '@/components/ui/button';
import { cn } from '@/components/utils';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { CatalogCamadasLevelControl, LevelControl } from './LevelControl';

/**
 * Controles de profundidade + expandir/recolher toda a árvore 4+3 (catálogo / Smart Supply).
 */
export function CatalogTreeExpansionActions({
  level,
  onLevelChange,
  onExpandAll,
  onCollapseAll,
  showLevel = true,
  /** `camadas` = árvore 4+3; `compra` = produto compra + 2 atributos (Smart Supply). */
  levelMode = 'camadas',
  className,
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2 min-w-0', className)}>
      {showLevel && onLevelChange ? (
        levelMode === 'compra' ? (
          <LevelControl level={level} onChange={onLevelChange} />
        ) : (
          <CatalogCamadasLevelControl level={level} onChange={onLevelChange} />
        )
      ) : null}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 text-[10px] uppercase tracking-wide px-2 gap-1"
          onClick={onExpandAll}
          title="Expandir todas as camadas até cada SKU"
        >
          <ChevronsDownUp className="w-3.5 h-3.5" />
          Expandir tudo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] uppercase tracking-wide px-2 gap-1"
          onClick={onCollapseAll}
          title="Recolher até a camada 1"
        >
          <ChevronsUpDown className="w-3.5 h-3.5" />
          Recolher tudo
        </Button>
      </div>
    </div>
  );
}