import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  flattenTree,
  mergeAdjacentDuplicateGroupHeaders,
  useCatalogTreeGrid,
  collectSkus,
  catalogProdutosStructureSig,
  resolveExpandedKeysForMasterLevel,
  aggregateEstoqueDisplay,
} from '@/components/produtos/treegrid/useTreeGrid';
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
  catalogProdutoColStyle,
} from '@/lib/catalogProdutoColumnLayout';
import { formatCatalogMedia30d } from '@/lib/catalogSalesVelocity';
import { sugestaoProjecaoEstoque30dTexto } from '@/lib/calcularSugestaoCompraVelocidade';
import { formatEstoqueApresentacao, formatQuantidadeCatalogoApresentacao } from '@/lib/productUnits';
import { produtoSmartSupplyEmAlerta } from '@/lib/smartSupplyMetrics';
import { produtoTemCotacaoAberta as cotIndexHas } from '@/lib/smartSupplyCotacaoIndex';

const PRODUTO_WIDTH = CATALOG_PRODUTO_COL_MIN;
const produtoCellStyle = catalogProdutoColStyle(PRODUTO_WIDTH);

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

function rollupGroupMetrics(node) {
  const skus = collectSkus(node);
  if (!skus.length) return null;
  let pf = 0;
  let sug = 0;
  let hasPf = false;
  let criticos = 0;
  for (const s of skus) {
    const ss = s._smartSupply;
    if (!ss) continue;
    if (ss.led === 'red') criticos += 1;
    if (Number.isFinite(ss.pontoFuturoBase)) {
      pf += ss.pontoFuturoBase;
      hasPf = true;
    }
    sug += ss.sugestaoCompraBase;
  }
  return {
    led: worstLed(skus),
    criticos,
    estoqueDisplay: rollupGroupEstoqueVitrine(skus),
    pontoFuturoBase: hasPf ? pf : null,
    sugestaoCompraBase: sug,
    skus,
  };
}

function fmtPf(produto, base) {
  if (!Number.isFinite(base)) return '—';
  return sugestaoProjecaoEstoque30dTexto({ projecao_estoque_30d_base: base, estoque_atual: 0, produto });
}

export default function SmartSupplyTreeGrid({
  produtos = [],
  cotacaoIndex,
  somenteAlertas,
  searchTerm,
  qtdAjustada = {},
  onQtdAjustadaChange,
  onCotacaoClick,
  treeLevel = 3,
}) {
  const tree = useCatalogTreeGrid(produtos, { groupByCategory: false });
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const structureSig = useMemo(
    () => catalogProdutosStructureSig(produtos, { groupByCategory: false }),
    [produtos],
  );

  useEffect(() => {
    setExpandedKeys(resolveExpandedKeysForMasterLevel(tree, treeLevel, false));
  }, [tree, treeLevel, structureSig]);

  const rows = useMemo(() => {
    let flat = flattenTree(tree, expandedKeys, '', 0, 'az', { groupByCategory: false });
    flat = mergeAdjacentDuplicateGroupHeaders(flat);
    const q = String(searchTerm || '').trim().toLowerCase();
    return flat.filter((row) => {
      if (row.type === 'group') return true;
      const p = row.produto;
      if (!p?._smartSupply) return false;
      if (somenteAlertas && !produtoSmartSupplyEmAlerta(p)) return false;
      if (q) {
        const hay = [
          p.nome,
          p.codigo_interno,
          p.campo_hierarquico_1,
          p.campo_hierarquico_2,
          p.campo_hierarquico_3,
          p.campo_hierarquico_4,
          p.campo_hierarquico_5,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tree, expandedKeys, somenteAlertas, searchTerm]);

  const handleToggle = useCallback((key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const headMetric = cn(p38Table.head, p38Table.headRight, CATALOG_ROW_LABEL_CLASS, 'py-2 whitespace-nowrap');

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full w-full min-w-0 font-din-1451 overflow-hidden">
      <TooltipProvider>
        <div
          className="flex-1 min-h-0 overflow-x-auto overflow-y-auto p38-catalog-table-scroll overscroll-y-contain touch-pan-y [overflow-anchor:none] [scrollbar-gutter:stable]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <table
            style={{
              tableLayout: 'fixed',
              borderCollapse: 'separate',
              borderSpacing: 0,
              width: PRODUTO_WIDTH + 56 + 96 * 4 + 108,
              minWidth: '100%',
            }}
          >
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
              {rows.map((row) => {
                const isGroup = row.type === 'group';
                const isExpanded = expandedKeys.has(row.key);
                const isPrimeiroNivel = row.level === 1;
                const hierDepth = catalogTreeHierDepth(row.level);

                if (isGroup) {
                  const agg = rollupGroupMetrics(row.node);
                  return (
                    <tr
                      key={row.key}
                      className={cn(p38Table.row, p38Table.rowInteractive, 'select-none')}
                      onClick={() => handleToggle(row.key)}
                    >
                      <td
                        className={cn(CATALOG_PRODUTO_STICKY_CELL, 'py-2 px-2 align-top')}
                        style={{ left: 0, ...produtoCellStyle }}
                      >
                        <CatalogProdutoCell
                          hierDepth={hierDepth}
                          showChevron
                          isExpanded={isExpanded}
                          showIcon={false}
                          leadingSlot={
                            agg?.led ? <SmartSupplyStatusLed tone={agg.led} showLabel={false} /> : null
                          }
                        >
                          <div className="flex items-start gap-1 min-w-0 w-full">
                            <span className={cn(CATALOG_GROUP_LABEL_CLASS, 'flex-1 min-w-0')}>{row.label}</span>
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
                        {agg?.estoqueDisplay && agg.estoqueDisplay.mode !== 'empty' ? (
                          <>
                            <span className="text-xs text-foreground/90 tabular-nums">
                              {agg.estoqueDisplay.quantidade.toLocaleString('pt-BR', {
                                maximumFractionDigits: 2,
                              })}
                              {agg.estoqueDisplay.mode !== 'mixed' && agg.estoqueDisplay.sigla
                                ? ` ${agg.estoqueDisplay.sigla}`
                                : ''}
                            </span>
                            {agg.estoqueDisplay.mode === 'mixed' ? (
                              <span className="block text-[10px] text-muted-foreground">un. base (mistura)</span>
                            ) : null}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className={cn(smartSupplyCell, p38Table.cellMuted)}>—</td>
                      <td
                        className={cn(
                          smartSupplyCell,
                          agg?.pontoFuturoBase < 0 && 'text-red-600 dark:text-red-400 font-semibold',
                        )}
                      >
                        {agg && Number.isFinite(agg.pontoFuturoBase)
                          ? agg.pontoFuturoBase.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
                          : '—'}
                      </td>
                      <td className={cn(smartSupplyCell, p38Table.cellAccent)}>
                        {agg && agg.sugestaoCompraBase > 0
                          ? agg.sugestaoCompraBase.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
                          : '—'}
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
                const mediaTxt =
                  ss.mediaDia > 0
                    ? formatCatalogMedia30d({ mediaDia: ss.mediaDia }) ||
                      ss.mediaDia.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
                    : '—';
                const pfNeg = ss.pontoFuturoBase < 0;
                const label = p.campo_hierarquico_5 || p.nome;

                return (
                  <tr key={row.key} className={cn(p38Table.row, 'group')}>
                    <td
                      className={cn(CATALOG_PRODUTO_STICKY_CELL, 'py-2 px-2 align-top')}
                      style={{ left: 0, ...produtoCellStyle }}
                    >
                      <CatalogProdutoCell
                        hierDepth={hierDepth}
                        showIcon
                        produto={p}
                        leadingSlot={<SmartSupplyStatusLed tone={ss.led} showLabel={false} />}
                      >
                        <span className={isPrimeiroNivel ? CATALOG_ROW_DESC_CLASS : CATALOG_CHILD_LABEL_CLASS}>
                          {label}
                        </span>
                        {p.codigo_interno ? (
                          <span className="text-[10px] font-mono text-muted-foreground break-all leading-tight">
                            {p.codigo_interno}
                          </span>
                        ) : null}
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
                      {ss.pendente > 0 ? (
                        <span className="block text-[10px] text-amber-600/90 dark:text-amber-400">
                          +{ss.pendente} virt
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
                      {fmtPf(p, ss.pontoFuturoBase)}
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
            </tbody>
          </table>
        </div>
      </TooltipProvider>
    </div>
  );
}