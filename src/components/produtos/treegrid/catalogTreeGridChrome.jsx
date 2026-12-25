import React from 'react';
import { ChevronRight, Package } from 'lucide-react';
import { cn } from '@/components/utils';

export const CATALOG_TREE_HIER_STEP = 20;
export const CATALOG_TREE_CELL_PAD = 4;

export function catalogTreeHierDepth(level) {
  return Math.max(0, (level ?? 1) - 1);
}

export function CatalogTierDot() {
  return (
    <span
      className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 p38-catalog-dot-ok"
      aria-hidden="true"
    />
  );
}

/** Coluna Produto — mesma estrutura da TreeGrid do catálogo 4×3. */
export function CatalogProdutoCell({
  hierDepth = 0,
  showChevron = false,
  isExpanded = false,
  showTierDot = false,
  showIcon = false,
  produto = null,
  leadingSlot = null,
  children,
}) {
  const hasRail = showChevron || showTierDot || showIcon;

  return (
    <div
      className="flex items-start min-w-0 w-full"
      style={{ paddingLeft: CATALOG_TREE_CELL_PAD + hierDepth * CATALOG_TREE_HIER_STEP }}
    >
      {leadingSlot ? (
        <span className="inline-flex flex-shrink-0 items-center justify-center self-start pt-0.5 mr-1">
          {leadingSlot}
        </span>
      ) : null}
      {hasRail && (
        <div className="flex items-start gap-1.5 flex-shrink-0 pt-0.5">
          {showChevron && (
            <span className="w-3.5 h-3.5 inline-flex items-center justify-center flex-shrink-0">
              <ChevronRight
                className={cn(
                  'w-3.5 h-3.5 text-muted-foreground transition-transform duration-150',
                  isExpanded && 'rotate-90',
                )}
              />
            </span>
          )}
          {showTierDot && (
            <span className="w-1.5 inline-flex items-center justify-center flex-shrink-0">
              <CatalogTierDot />
            </span>
          )}
          {showIcon && (
            <span
              className="rounded bg-muted overflow-hidden inline-flex items-center justify-center flex-shrink-0"
              style={{ width: 32, height: 32 }}
            >
              {produto?.imagem_url ? (
                <img src={produto.imagem_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <Package className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </span>
          )}
        </div>
      )}
      <div className={cn('flex flex-col min-w-0 flex-1 gap-0.5', hasRail && 'ml-1.5')}>{children}</div>
    </div>
  );
}