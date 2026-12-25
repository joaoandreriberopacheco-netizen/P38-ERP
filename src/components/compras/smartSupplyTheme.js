import { cn } from '@/components/utils';
import {
  PRODUTOS_FILTER_OPEN,
  PRODUTOS_FILTER_PANEL,
  PRODUTOS_ICON_BTN,
  PRODUTOS_PAGE_HEADER,
  PRODUTOS_SEARCH_INPUT,
  PRODUTOS_SEARCH_SHELL,
} from '@/lib/produtosP38Theme';
import { p38Table } from '@/lib/p38TableSurfaces';
import {
  CATALOG_CHILD_LABEL_CLASS,
  CATALOG_GROUP_LABEL_CLASS,
  CATALOG_ROW_DESC_CLASS,
  CATALOG_ROW_LABEL_CLASS,
} from '@/lib/catalogTreeGridTypography';
import { COMPRAS_BTN_PRIMARY } from '@/lib/comprasP38Theme';

export {
  PRODUTOS_PAGE_HEADER,
  PRODUTOS_SEARCH_SHELL,
  PRODUTOS_SEARCH_INPUT,
  PRODUTOS_FILTER_OPEN,
  PRODUTOS_FILTER_PANEL,
  PRODUTOS_ICON_BTN,
  p38Table,
  CATALOG_ROW_LABEL_CLASS,
  CATALOG_ROW_DESC_CLASS,
  CATALOG_CHILD_LABEL_CLASS,
  CATALOG_GROUP_LABEL_CLASS,
  COMPRAS_BTN_PRIMARY,
};

/** Célula numérica SMART SUPPLY — mesma densidade do catálogo. */
export const smartSupplyCell = cn(p38Table.cell, p38Table.cellNumeric, 'text-xs');

export const smartSupplyCellText = cn(p38Table.cell, 'text-xs');

export const smartSupplyHead = cn(p38Table.head, CATALOG_ROW_LABEL_CLASS, 'py-2');

export const smartSupplyInputClass = cn(
  'h-8 w-[4.5rem] ml-auto text-right text-xs tabular-nums font-din-1451',
  'bg-transparent border-0 border-b border-border/30 rounded-none shadow-none px-0',
  'focus-visible:ring-0 focus-visible:border-[#4a5240] dark:focus-visible:border-[#a4ce33]',
  'placeholder:text-muted-foreground/50',
);