import '@fontsource-variable/inter/wght.css';

/** Superfície visual SMART SUPPLY — alinhada ao mockup / IDE (Inter, tabela aberta). */
export const SMART_SUPPLY_FONT =
  '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/** Título de página — herda Inter do contentor (normal-case já vem de .p38-page-title). */
export const smartSupplyPageTitleClass = 'tracking-tight';

export const smartSupplyShellClass =
  'text-[13px] leading-snug antialiased text-foreground/90 [--ss-row:theme(colors.white/0.03)]';

export const smartSupplyHeadCell =
  'py-2 px-2 text-[11px] font-medium text-muted-foreground/75 normal-case tracking-normal whitespace-nowrap';

export const smartSupplyBodyCell = 'py-1.5 px-2 align-middle tabular-nums';

export const smartSupplyRow =
  'border-b border-border/[0.06] dark:border-white/[0.06] hover:bg-muted/30 dark:hover:bg-white/[0.03] transition-colors';

export const smartSupplyInputClass =
  'h-7 w-[4.5rem] ml-auto text-right text-[13px] tabular-nums bg-transparent border-0 border-b border-transparent rounded-none shadow-none px-0 focus-visible:ring-0 focus-visible:border-orange-500/60 hover:border-white/10 dark:hover:border-white/15 placeholder:text-muted-foreground/40';