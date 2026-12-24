import '@fontsource-variable/inter/wght.css';

/** Superfície visual SMART SUPPLY — alinhada ao mockup / IDE (Inter, tabela aberta). */
export const SMART_SUPPLY_FONT =
  '"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/** Título de página — herda Inter do contentor (normal-case já vem de .p38-page-title). */
export const smartSupplyPageTitleClass = 'tracking-tight text-[#e6edf3]';

/** Página inteira em tema escuro fixo (mockup), fora do tema claro do resto do ERP. */
export const smartSupplyPageRootClass =
  'smart-supply-page dark min-h-screen bg-[#0B0F14] text-[#c9d1d9] selection:bg-orange-500/25';

export const smartSupplyShellClass =
  'text-[13px] leading-snug antialiased [--ss-row:rgba(255,255,255,0.03)]';

export const smartSupplyStatsClass = 'text-[12px] text-[#8b949e] tabular-nums normal-case';

export const smartSupplySearchClass =
  'w-full h-10 rounded-lg bg-white/[0.04] border-white/[0.08] text-[#e6edf3] placeholder:text-[#6e7681] shadow-none focus-visible:ring-1 focus-visible:ring-teal-500/40 focus-visible:border-teal-500/30';

export const smartSupplyLevelBtn =
  'min-w-[28px] h-7 px-2 rounded-md text-[11px] font-medium text-[#8b949e] hover:text-[#e6edf3] hover:bg-white/[0.06] transition-colors';

export const smartSupplyLevelBtnActive =
  'bg-teal-600/90 text-white hover:bg-teal-500 hover:text-white shadow-sm';

export const smartSupplyHeadCell =
  'py-2.5 px-2 text-[11px] font-medium text-[#8b949e] normal-case tracking-normal whitespace-nowrap';

export const smartSupplyBodyCell = 'py-1.5 px-2 align-middle tabular-nums';

export const smartSupplyRow =
  'border-b border-white/[0.06] hover:bg-white/[0.03] transition-colors';

export const smartSupplyInputClass =
  'h-7 w-[4.5rem] ml-auto text-right text-[13px] tabular-nums bg-transparent border-0 border-b border-transparent rounded-none shadow-none px-0 focus-visible:ring-0 focus-visible:border-orange-500/60 hover:border-white/10 dark:hover:border-white/15 placeholder:text-muted-foreground/40';