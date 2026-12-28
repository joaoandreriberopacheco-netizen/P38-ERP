import React, { useMemo, useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  flattenTree,
  mergeAdjacentDuplicateGroupHeaders,
  useCatalogTreeGrid,
  collectSkus,
  catalogProdutoCompraOnlyStructureSig,
  resolveExpandedKeysForMasterLevel,
  aggregateEstoqueDisplay,
  TREE_GRID_EXPAND_ALL_LEVEL,
} from '@/components/produtos/treegrid/useTreeGrid';
import { CatalogTreeExpansionActions } from '@/components/produtos/treegrid/CatalogTreeExpansionActions';
import {
  annotateSkuRowsWithParentGroup,
  catalogTreeGridSkuDisplayName,
  shouldShowTreeGridSkuResidualLabel,
} from '@/lib/catalogSkuComposition';
import {
  filterSmartSupplyRows,
  smartSupplyStrictDescription,
} from '@/lib/smartSupplyTreeSearch';
import { getCatalogFlattenOptions } from '@/lib/catalogGroupAnalysis';
import {
  CatalogProdutoCell,
  catalogTreeHierDepth,
} from '@/components/produtos/treegrid/catalogTreeGridChrome';
import { cn } from '@/components/utils';
import {
  CATALOG_CHILD_LABEL_CLASS,
  CATALOG_GROUP_LABEL_CLASS,
  CATALOG_ROW_DESC_CLASS,
  CATALOG_ROW_LABEL_CLASS,
  p38Table,
  smartSupplyCell,
  smartSupplyInputClass,
} from '@/components/compras/smartSupplyTheme';
import { SmartSupplyCotacaoLed, SmartSupplyStatusLed } from '@/components/compras/SmartSupplyStatusLed';
import {
  CATALOG_PRODUTO_COL_MIN,
  CATALOG_PRODUTO_STICKY_CELL,
  CATALOG_PRODUTO_STICKY_HEAD,
  SMART_SUPPLY_PRODUTO_COL_WIDTH,
  catalogProdutoColStyle,
  estimateCatalogProdutoRowHeight,
} from '@/lib/catalogProdutoColumnLayout';
import { useVirtualRows } from '@/hooks/useVirtualRows';
import { CATALOGO_VIRTUALIZE_MIN_ROWS, CATALOGO_VIRTUAL_RENDER_WINDOW } from '@/lib/p38VirtualList';
import { formatCatalogSalesQuantity } from '@/lib/catalogSalesVelocity';
import { formatEstoqueApresentacao, formatQuantidadeCatalogoApresentacao } from '@/lib/productUnits';
import { produtoSmartSupplyEmAlerta } from '@/lib/smartSupplyMetrics';
import { produtoTemCotacaoAberta as cotIndexHas } from '@/lib/smartSupplyCotacaoIndex';
import {
  formatGroupPontoFuturoCell,
  formatGroupMediaDiaCell,
  formatSmartSupplyMediaDiaVitrine,
  formatSmartSupplyPontoFuturoVitrine,
  formatVitrineQuantidadeCell,
  rollupGroupMediaDiaFromSkus,
  rollupGroupPontoFuturoFromSkus,
  rollupGroupSugestaoFromSkus,
} from '@/lib/smartSupplyVitrineDisplay';
import { getCatalogProdutoCompraDisplayName } from '@/lib/catalogProdutoCompraHierarchy';

const SMART_SUPPLY_HIERARCHY_MODE = 'produto-compra';

function smartSupplySkuLabel(produto) {
  return produto?.nome_catalogo || getCatalogProdutoCompraDisplayName(produto);
}

const SMART_SUPPLY_COL_COUNT = 7;
/**
 * Folha de atributo (modelo / último comp): SKUs sempre visíveis, sem seta de expansão.
 * Árvore só H1→H2→H3 (compraTreeOnly), não inventa nível “—” quando falta comp3.
 */
const SMART_SUPPLY_FLATTEN_OPTS = {
  ...getCatalogFlattenOptions(null),
  collapseSoloSkuBranches: false,
  autoExpandLeafGroups: true,
  /** Folha com 1 SKU → só a linha com foto (sem repetir AC-1 / modelo em grupo + linha). */
  collapseLeafGroupSingleSku: true,
};

const SMART_SUPPLY_EXPAND_OPTS = { camadasTree: false };
const SMART_SUPPLY_TREE_MAX_LEVEL = 3;

function mapSmartSupplyMasterLevel(treeLevel) {
  const v = Number(treeLevel);
  if (!Number.isFinite(v)) return TREE_GRID_EXPAND_ALL_LEVEL;
  if (v >= TREE_GRID_EXPAND_ALL_LEVEL) return v;
  if (v >= 5 && v <= 7) return v - 4;
  if (v >= 1 && v <= SMART_SUPPLY_TREE_MAX_LEVEL) return v;
  return TREE_GRID_EXPAND_ALL_LEVEL;
}

/** Larguras fixas alinhadas com as classes `w-*` do thead (Catálogo 4×3 usa o mesmo padrão na virtualização). */
const SMART_SUPPLY_METRIC_COLS = [
  { id: 'cot', width: 56, minW: 56 },
  { id: 'estoque', width: 96, minW: 96 },
  { id: 'media', width: 96, minW: 96 },
  { id: 'ponto', width: 112, minW: 112 },
  { id: 'sugestao', width: 128, minW: 128 },
  { id: 'qtd', width: 112, minW: 112 },
];
function VirtualPaddingRow({ height, produtoWidth = CATALOG_PRODUTO_COL_MIN, metricCols = SMART_SUPPLY_METRIC_COLS }) {
  if (height <= 0) return null;
  const padStyle = { height, padding: 0, border: 0, lineHeight: 0, fontSize: 0 };
  return (
    <tr aria-hidden="true">
      <td style={{ ...padStyle, width: produtoWidth, minWidth: produtoWidth }} />
      {metricCols.map((col) => (
        <td key={col.id} style={{ ...padStyle, width: col.width, minWidth: col.minW }} />
      ))}
    </tr>
  );
}

/** Espelha estimateRowSize da TreeGrid do catálogo (+ espaço para hints SS). */
function estimateSmartSupplyRowHeight(row, produtoWidth, labelForSku) {
  if (!row) return 52;
  const estimateOpts = { colWidth: produtoWidth, heightBuffer: 12, linePx: 18 };
  if (row.type === 'group') {
    return estimateCatalogProdutoRowHeight(row.label, { ...estimateOpts, isGroup: true });
  }
  let h = estimateCatalogProdutoRowHeight(labelForSku || smartSupplySkuLabel(row.produto), {
    ...estimateOpts,
    codigoInlineEnd: Boolean(row.produto?.codigo_interno),
  });
  if ((row.produto?._smartSupply?.pendente || 0) > 0) h += 14;
  return Math.max(h, 52);
}

function worstLed(skus) {
  let w = 'white';
  for (const s of skus) {
    const t = s?._smartSupply?.led;
    if (t === 'red') return 'red';
    if (t === 'yellow') w = 'yellow';
  }
  return w;
}

function skusComEstoqueFisicoParaVitrine(skus) {
  return (skus || []).map((p) => {
    const fisico = p?._smartSupply?.fisico;
    const estoque_atual = Number.isFinite(Number(fisico)) ? Number(fisico) : Number(p?.estoque_atual) || 0;
    return { ...p, estoque_atual };
  });
}

function rollupGroupEstoqueVitrine(skus) {
  return aggregateEstoqueDisplay(skusComEstoqueFisicoParaVitrine(skus));
}

function rollupSkusForGroup(node, somenteAlertas) {
  let skus = collectSkus(node);
  if (!skus.length) return skus;
  if (!somenteAlertas) return skus;
  return skus.filter(
    (p) => p._smartSupply?.metricsPending || produtoSmartSupplyEmAlerta(p),
  );
}

/** Totais de grupo = soma das métricas `_smartSupply` de cada SKU (sem recalcular PF na folha). */
function rollupGroupMetrics(node, somenteAlertas) {
  const skus = rollupSkusForGroup(node, somenteAlertas);
  if (!skus.length) return null;
  let criticos = 0;
  for (const s of skus) {
    if (s._smartSupply?.led === 'red') criticos += 1;
  }
  const estoqueDisplay = rollupGroupEstoqueVitrine(skus);
  const mediaDisplay = rollupGroupMediaDiaFromSkus(skus);
  const sugestaoDisplay = rollupGroupSugestaoFromSkus(skus);
  return {
    led: worstLed(skus),
    criticos,
    estoqueDisplay,
    mediaDisplay,
    pontoFuturoDisplay: rollupGroupPontoFuturoFromSkus(skus),
    sugestaoDisplay,
    skus,
  };
}

function SmartSupplyVitrineQty({ disp, className, accent = false, neg = false }) {
  const cell = formatVitrineQuantidadeCell(disp, { maximumFractionDigits: accent ? 0 : 2 });
  if (cell === '—' || typeof cell === 'string') {
    return <span className={cn('text-xs tabular-nums', className)}>{cell}</span>;
  }
  return (
    <>
      <span
        className={cn(
          'text-xs tabular-nums',
          accent ? p38Table.cellAccent : 'text-foreground/90',
          neg && 'text-red-600 dark:text-red-400 font-semibold',
          className,
        )}
      >
        {cell.main}
      </span>
      {cell.hint ? <span className="block text-[10px] text-muted-foreground">{cell.hint}</span> : null}
    </>
  );
}

export default function SmartSupplyTreeGrid({
  produtos = [],
  cotacaoIndex,
  somenteAlertas,
  searchTerm,
  qtdAjustada = {},
  onQtdAjustadaChange,
  onCotacaoClick,
  treeLevel = TREE_GRID_EXPAND_ALL_LEVEL,
  onTreeLevelChange,
  salesVelocityMap = null,
}) {
  const tree = useCatalogTreeGrid(produtos, {
    groupByCategory: false,
    hierarchyMode: SMART_SUPPLY_HIERARCHY_MODE,
    compraTreeOnly: true,
  });
  const treeRef = useRef(tree);
  treeRef.current = tree;
  const scrollContainerRef = useRef(null);
  const pendingScrollRestoreRef = useRef(null);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const structureSig = useMemo(() => catalogProdutoCompraOnlyStructureSig(produtos), [produtos]);

  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    if (scrollEl) pendingScrollRestoreRef.current = scrollEl.scrollTop;
    setExpandedKeys(
      resolveExpandedKeysForMasterLevel(
        treeRef.current,
        mapSmartSupplyMasterLevel(treeLevel),
        false,
        SMART_SUPPLY_EXPAND_OPTS,
      ),
    );
  }, [treeLevel, structureSig]);

  const rows = useMemo(() => {
    let flat = mergeAdjacentDuplicateGroupHeaders(
      flattenTree(tree, expandedKeys, '', 0, 'az', SMART_SUPPLY_FLATTEN_OPTS),
    );
    let parentGroupKey = null;
    flat = flat.filter((row) => {
      if (row.type === 'group') {
        parentGroupKey = row.key;
        return true;
      }
      row._smartSupplyParentKey = parentGroupKey;
      const p = row.produto;
      if (!p?._smartSupply) return false;
      if (somenteAlertas && !p._smartSupply.metricsPending && !produtoSmartSupplyEmAlerta(p)) {
        return false;
      }
      return true;
    });
    flat = annotateSkuRowsWithParentGroup(flat);
    flat = filterSmartSupplyRows(flat, searchTerm, {
      describeSku: (row) =>
        smartSupplyStrictDescription(row.produto, smartSupplySkuLabel(row.produto)),
      describeGroup: (row) => row.label,
    });
    return flat;
  }, [tree, expandedKeys, somenteAlertas, searchTerm]);

  const produtoColWidth = SMART_SUPPLY_PRODUTO_COL_WIDTH;
  const produtoCellStyle = catalogProdutoColStyle(produtoColWidth);

  const tableWidth =
    produtoColWidth + SMART_SUPPLY_METRIC_COLS.reduce((sum, c) => sum + c.width, 0);

  const groupMetricsByKey = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      if (row.type !== 'group' || !row.node) continue;
      const leafGroup = Boolean(row.isLeafGroup);
      const isExpanded = expandedKeys.has(row.key);
      if (!isExpanded && !leafGroup) {
        map.set(row.key, rollupGroupMetrics(row.node, somenteAlertas));
      }
    }
    return map;
  }, [rows, expandedKeys, somenteAlertas]);

  const handleToggle = useCallback((key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const estimateRowSize = useCallback(
    (index) => {
      const row = rows[index];
      let label = null;
      if (row?.type !== 'group') {
        label = catalogTreeGridSkuDisplayName(
          row.produto,
          row,
          'produto-compra',
          smartSupplySkuLabel(row.produto),
        );
      }
      return estimateSmartSupplyRowHeight(row, produtoColWidth, label);
    },
    [rows, produtoColWidth],
  );
  const virtualRows = useVirtualRows({
    itemCount: rows.length,
    estimateSize: estimateRowSize,
    overscan: 10,
    renderWindowMinRows: CATALOGO_VIRTUAL_RENDER_WINDOW,
    expandRangeWhileScrolling: true,
    scrollEndDebounceMs: 160,
    scrollElementRef: scrollContainerRef,
  });
  const shouldVirtualizeRows = rows.length >= CATALOGO_VIRTUALIZE_MIN_ROWS;
  const visibleRows = useMemo(
    () => (shouldVirtualizeRows ? rows.slice(virtualRows.startIndex, virtualRows.endIndex) : rows),
    [rows, shouldVirtualizeRows, virtualRows.endIndex, virtualRows.startIndex],
  );
  const paddingTop = shouldVirtualizeRows ? virtualRows.paddingTop : 0;
  const paddingBottom = shouldVirtualizeRows ? virtualRows.paddingBottom : 0;

  useLayoutEffect(() => {
    const scrollEl = scrollContainerRef.current;
    if (scrollEl) pendingScrollRestoreRef.current = scrollEl.scrollTop;
  }, [expandedKeys, rows.length]);

  useLayoutEffect(() => {
    const scrollEl = scrollContainerRef.current;
    const top = pendingScrollRestoreRef.current;
    if (scrollEl != null && top != null) {
      scrollEl.scrollTop = top;
      pendingScrollRestoreRef.current = null;
    }
  }, [expandedKeys, rows.length]);

  const applyExpansionLevel = useCallback(
    (level) => {
      const scrollEl = scrollContainerRef.current;
      if (scrollEl) pendingScrollRestoreRef.current = scrollEl.scrollTop;
      onTreeLevelChange?.(level);
      setExpandedKeys(
        resolveExpandedKeysForMasterLevel(
          treeRef.current,
          mapSmartSupplyMasterLevel(level),
          false,
          SMART_SUPPLY_EXPAND_OPTS,
        ),
      );
    },
    [onTreeLevelChange],
  );

  const handleExpandAll = useCallback(() => {
    applyExpansionLevel(TREE_GRID_EXPAND_ALL_LEVEL);
  }, [applyExpansionLevel]);

  const handleCollapseAll = useCallback(() => {
    applyExpansionLevel(1);
  }, [applyExpansionLevel]);

  const headMetric = cn(p38Table.head, p38Table.headRight, CATALOG_ROW_LABEL_CLASS, 'py-2 whitespace-nowrap');

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full w-full min-w-0 font-din-1451 overflow-hidden">
      <CatalogTreeExpansionActions
        className="flex-none px-2 py-1.5 border-b border-border/40 dark:border-white/10 bg-muted/20 dark:bg-[#2a2e36]/40"
        levelMode="compra"
        level={treeLevel}
        onLevelChange={applyExpansionLevel}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
      />
      <TooltipProvider>
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-auto p38-catalog-table-scroll overscroll-contain [overflow-anchor:none] [scrollbar-gutter:stable]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <table
            style={{
              tableLayout: 'fixed',
              borderCollapse: 'separate',
              borderSpacing: 0,
              width: tableWidth,
              minWidth: '100%',
            }}
          >
            <colgroup>
              <col style={{ width: produtoColWidth, minWidth: produtoColWidth }} />
              {SMART_SUPPLY_METRIC_COLS.map((col) => (
                <col key={col.id} style={{ width: col.width, minWidth: col.minW }} />
              ))}
            </colgroup>
            <thead className={p38Table.headerSolid}>
              <tr>
                <th
                  className={cn(CATALOG_PRODUTO_STICKY_HEAD, p38Table.head, CATALOG_ROW_LABEL_CLASS, 'text-left py-2')}
                  style={{ left: 0, paddingLeft: 8, paddingRight: 8, ...produtoCellStyle }}
                >
                  Descrição (consolidada)
                </th>
                <th className={cn(headMetric, 'w-14')}>Cot.</th>
                <th className={cn(headMetric, 'w-24')}>Estoque</th>
                <th className={cn(headMetric, 'w-24')}>Média/dia</th>
                <th className={cn(headMetric, 'w-28')}>Ponto futuro</th>
                <th className={cn(headMetric, 'w-32')}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center justify-end gap-1 cursor-help w-full">
                        Sugestão
                        <Info className="w-3 h-3 opacity-60" />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-xs text-xs font-normal normal-case">
                      Até 50 dias de venda (30d PF + 20d colchão). max(0, −PF) + média×20.
                    </TooltipContent>
                  </Tooltip>
                </th>
                <th className={cn(headMetric, 'w-28')}>Qtd ajustada</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={SMART_SUPPLY_COL_COUNT}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    Nenhum SKU visível — use <strong className="font-medium">Expandir tudo</strong> ou camada{' '}
                    <strong className="font-medium">todos</strong>, ou relaxe &quot;Só alertas&quot;.
                  </td>
                </tr>
              ) : (
                <>
                  <VirtualPaddingRow height={paddingTop} produtoWidth={produtoColWidth} />
                  {visibleRows.map((row) => {
                const isGroup = row.type === 'group';
                const isExpanded = expandedKeys.has(row.key);
                const isPrimeiroNivel = row.level === 1;
                const hierDepth = catalogTreeHierDepth(row.level);

                if (isGroup) {
                  const leafGroup = Boolean(row.isLeafGroup);
                  const showGroupTotals = !isExpanded && !leafGroup;
                  const agg = showGroupTotals ? groupMetricsByKey.get(row.key) : null;
                  const groupLed =
                    agg?.led ?? worstLed(rollupSkusForGroup(row.node, somenteAlertas));
                  return (
                    <tr
                      key={row.key}
                      className={cn(
                        p38Table.row,
                        'select-none',
                        leafGroup ? '' : cn(p38Table.rowInteractive),
                      )}
                      onClick={leafGroup ? undefined : () => handleToggle(row.key)}
                    >
                      <td
                        className={cn(CATALOG_PRODUTO_STICKY_CELL, 'py-2 px-2 align-top')}
                        style={{ left: 0, ...produtoCellStyle }}
                      >
                        <CatalogProdutoCell
                          hierDepth={hierDepth}
                          showChevron={!leafGroup}
                          isExpanded={leafGroup ? true : isExpanded}
                          showIcon={false}
                          leadingSlot={
                            groupLed && groupLed !== 'white' ? (
                              <SmartSupplyStatusLed tone={groupLed} showLabel={false} />
                            ) : null
                          }
                        >
                          <div className="grid w-full min-w-0 grid-cols-[1fr_auto] items-start gap-x-2">
                            <span className={cn(CATALOG_GROUP_LABEL_CLASS, 'min-w-0 whitespace-normal')}>
                              {row.label}
                            </span>
                            <Badge
                              variant="outline"
                              className="h-5 px-1.5 text-[10px] font-medium border-border/40 text-muted-foreground flex-shrink-0"
                            >
                              {row.count}
                            </Badge>
                          </div>
                        </CatalogProdutoCell>
                      </td>
                      <td className={cn(smartSupplyCell, p38Table.cellMuted)}>—</td>
                      <td className={cn(smartSupplyCell, p38Table.cellMuted, 'py-2')}>
                        {showGroupTotals ? <SmartSupplyVitrineQty disp={agg?.estoqueDisplay} /> : null}
                      </td>
                      <td className={cn(smartSupplyCell, p38Table.cellMuted, 'py-2')}>
                        {showGroupTotals
                          ? (() => {
                              const media = formatGroupMediaDiaCell(agg?.mediaDisplay);
                              if (media === '—' || typeof media === 'string') {
                                return (
                                  <span className="text-xs text-muted-foreground tabular-nums">{media}</span>
                                );
                              }
                              return (
                                <>
                                  <span className="text-xs text-muted-foreground tabular-nums">{media.main}</span>
                                  {media.hint ? (
                                    <span className="block text-[10px] text-muted-foreground">{media.hint}</span>
                                  ) : null}
                                </>
                              );
                            })()
                          : null}
                      </td>
                      <td className={cn(smartSupplyCell, 'py-2')}>
                        {showGroupTotals
                          ? (() => {
                              const pf = formatGroupPontoFuturoCell(agg?.pontoFuturoDisplay);
                              return (
                                <span
                                  className={cn(
                                    'text-xs tabular-nums',
                                    pf.neg && 'text-red-600 dark:text-red-400 font-semibold',
                                  )}
                                >
                                  {pf.main}
                                  {pf.hint ? (
                                    <span
                                      className="block text-[10px] text-muted-foreground font-normal"
                                    >
                                      {pf.hint}
                                    </span>
                                  ) : null}
                                </span>
                              );
                            })()
                          : null}
                      </td>
                      <td className={cn(smartSupplyCell, p38Table.cellAccent, 'py-2')}>
                        {showGroupTotals && agg?.sugestaoDisplay?.quantidade > 0 ? (
                          <SmartSupplyVitrineQty disp={agg.sugestaoDisplay} accent />
                        ) : null}
                      </td>
                      <td />
                    </tr>
                  );
                }

                const p = row.produto;
                const ss = p?._smartSupply;
                if (!ss) return null;
                const estAp = formatEstoqueApresentacao({ ...p, estoque_atual: ss.fisico });
                const emCot = cotIndexHas(cotacaoIndex, p.id);
                const sugDisp = formatQuantidadeCatalogoApresentacao(p, ss.sugestaoCompraBase);
                const mediaTxt = formatSmartSupplyMediaDiaVitrine(p, ss.mediaDia, salesVelocityMap);
                const pfNeg = ss.pontoFuturoBase < 0;
                const pendAp =
                  ss.pendente > 0 ? formatQuantidadeCatalogoApresentacao(p, ss.pendente) : null;
                const fullLabel = smartSupplySkuLabel(p);
                const useResidualLabel =
                  !row.isCollapsedLeafSku &&
                  shouldShowTreeGridSkuResidualLabel(row, 'produto-compra');
                const displayLabel = row.isCollapsedLeafSku
                  ? String(row.leafGroupLabel || fullLabel).trim() || fullLabel
                  : useResidualLabel
                    ? catalogTreeGridSkuDisplayName(p, row, 'produto-compra', fullLabel)
                    : fullLabel;

                return (
                  <tr key={row.key} className={cn(p38Table.row, 'group')}>
                    <td
                      className={cn(CATALOG_PRODUTO_STICKY_CELL, 'py-1.5 px-2 align-middle')}
                      style={{ left: 0, ...produtoCellStyle }}
                    >
                      <CatalogProdutoCell
                        hierDepth={hierDepth}
                        showIcon
                        produto={p}
                        leadingSlot={<SmartSupplyStatusLed tone={ss.led} showLabel={false} />}
                      >
                        <div className="grid w-full min-w-0 grid-cols-[1fr_auto] items-start gap-x-2">
                          <span
                            className={cn(
                              'min-w-0 whitespace-normal',
                              useResidualLabel ? CATALOG_CHILD_LABEL_CLASS : CATALOG_ROW_DESC_CLASS,
                            )}
                            title={fullLabel}
                          >
                            {displayLabel}
                          </span>
                          {p.codigo_interno ? (
                            <span
                              className="text-[10px] font-mono text-muted-foreground shrink-0 tabular-nums text-right self-start leading-snug"
                              title={p.codigo_interno}
                            >
                              {p.codigo_interno}
                            </span>
                          ) : null}
                        </div>
                      </CatalogProdutoCell>
                    </td>
                    <td className={cn(smartSupplyCell, 'text-right py-2')}>
                      <SmartSupplyCotacaoLed active={emCot} onClick={() => onCotacaoClick?.(p)} />
                    </td>
                    <td className={cn(smartSupplyCell, 'py-2')}>
                      <span className="text-xs text-foreground/90 tabular-nums">
                        {estAp?.quantidade ?? ss.fisico}
                        {estAp?.sigla ? ` ${estAp.sigla}` : ''}
                      </span>
                      {pendAp ? (
                        <span className="block text-[10px] text-amber-600/90 dark:text-amber-400">
                          +{pendAp.quantidade}
                          {pendAp.sigla ? ` ${pendAp.sigla}` : ''} virt
                        </span>
                      ) : null}
                    </td>
                    <td className={cn(smartSupplyCell, p38Table.cellMuted, 'py-2')}>{mediaTxt}</td>
                    <td
                      className={cn(
                        smartSupplyCell,
                        'py-2',
                        pfNeg && 'text-red-600 dark:text-red-400 font-semibold',
                      )}
                    >
                      {formatSmartSupplyPontoFuturoVitrine(p, ss.pontoFuturoBase)}
                    </td>
                    <td className={cn(smartSupplyCell, p38Table.cellAccent, 'py-2')}>
                      {ss.sugestaoCompraBase > 0 ? (
                        <>
                          {sugDisp.quantidade}
                          {sugDisp.sigla ? ` ${sugDisp.sigla}` : ''}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className={cn(smartSupplyCell, 'py-2')}>
                      <Input
                        className={smartSupplyInputClass}
                        placeholder="—"
                        value={qtdAjustada[p.id] ?? ''}
                        onChange={(e) => onQtdAjustadaChange?.(p.id, e.target.value)}
                      />
                    </td>
                  </tr>
                );
                  })}
                  <VirtualPaddingRow height={paddingBottom} produtoWidth={produtoColWidth} />
                </>
              )}
            </tbody>
          </table>
        </div>
      </TooltipProvider>
    </div>
  );
}