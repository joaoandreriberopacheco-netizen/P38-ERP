import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { ChevronRight, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  flattenTree,
  mergeAdjacentDuplicateGroupHeaders,
  useCatalogTreeGrid,
  collectSkus,
  catalogProdutosStructureSig,
  resolveExpandedKeysForMasterLevel,
} from '@/components/produtos/treegrid/useTreeGrid';
import { cn } from '@/components/utils';
import {
  CATALOG_CHILD_LABEL_CLASS,
  CATALOG_GROUP_LABEL_CLASS,
  CATALOG_ROW_DESC_CLASS,
  p38Table,
  smartSupplyCell,
  smartSupplyCellText,
  smartSupplyHead,
  smartSupplyInputClass,
} from '@/components/compras/smartSupplyTheme';
import { SmartSupplyCotacaoLed, SmartSupplyStatusLed } from '@/components/compras/SmartSupplyStatusLed';
import { formatCatalogMedia30d } from '@/lib/catalogSalesVelocity';
import { sugestaoProjecaoEstoque30dTexto } from '@/lib/calcularSugestaoCompraVelocidade';
import { formatEstoqueApresentacao, formatQuantidadeCatalogoApresentacao } from '@/lib/productUnits';
import { produtoSmartSupplyEmAlerta } from '@/lib/smartSupplyMetrics';
import { produtoTemCotacaoAberta as cotIndexHas } from '@/lib/smartSupplyCotacaoIndex';

function worstLed(skus) {
  let w = 'white';
  for (const s of skus) {
    const t = s?._smartSupply?.led;
    if (t === 'red') return 'red';
    if (t === 'yellow') w = 'yellow';
  }
  return w;
}

function rollupGroupMetrics(node) {
  const skus = collectSkus(node);
  if (!skus.length) return null;
  let estoque = 0;
  let efetivo = 0;
  let pf = 0;
  let sug = 0;
  let hasPf = false;
  for (const s of skus) {
    const ss = s._smartSupply;
    if (!ss) continue;
    estoque += ss.fisico;
    efetivo += ss.efetivo;
    if (Number.isFinite(ss.pontoFuturoBase)) {
      pf += ss.pontoFuturoBase;
      hasPf = true;
    }
    sug += ss.sugestaoCompraBase;
  }
  return {
    led: worstLed(skus),
    estoque,
    efetivo,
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

  return (
    <div className="flex flex-col flex-1 min-h-0 min-w-0">
      <TooltipProvider>
      <div
        className="flex-1 min-h-0 overflow-auto p38-catalog-table-scroll overscroll-contain [scrollbar-gutter:stable]"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <table className="w-full min-w-[920px] border-collapse">
          <thead className={p38Table.headerSolid}>
            <tr>
              <th className={cn(smartSupplyHead, 'w-9 text-center')} aria-label="Status" />
              <th className={cn(smartSupplyHead, 'w-9 text-center')}>Cot.</th>
              <th className={cn(smartSupplyHead, 'text-left min-w-[220px]')}>Descrição (consolidada)</th>
              <th className={cn(smartSupplyHead, p38Table.headRight, 'w-24')}>Estoque</th>
              <th className={cn(smartSupplyHead, p38Table.headRight, 'w-24')}>Média/dia</th>
              <th className={cn(smartSupplyHead, p38Table.headRight, 'w-28')}>Ponto Futuro</th>
              <th className={cn(smartSupplyHead, p38Table.headRight, 'w-32')}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex items-center justify-end gap-1 cursor-help w-full">
                      Sugestão de compra
                      <Info className="w-3.5 h-3.5 opacity-60" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs font-normal">
                    Equivalente a até 50 dias de venda: cobre o Ponto Futuro (30d) + 20d de colchão.
                    Fórmula: max(0, −PF) + média×20.
                  </TooltipContent>
                </Tooltip>
              </th>
              <th className={cn(smartSupplyHead, p38Table.headRight, 'w-28')}>Qtd ajustada</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isGroup = row.type === 'group';
              const isExpanded = expandedKeys.has(row.key);
              const depth = Math.max(0, (row.level ?? 1) - 1);

              if (isGroup) {
                const agg = rollupGroupMetrics(row.node);
                return (
                  <tr key={row.key} className={p38Table.row}>
                    <td className={cn(smartSupplyCellText, 'text-center')}>
                      {agg ? <SmartSupplyStatusLed tone={agg.led} /> : null}
                    </td>
                    <td />
                    <td className={smartSupplyCellText} style={{ paddingLeft: 8 + depth * 16 }}>
                      <button
                        type="button"
                        className={cn('flex items-center gap-1.5 text-left w-full min-w-0', CATALOG_GROUP_LABEL_CLASS)}
                        onClick={() => handleToggle(row.key)}
                      >
                        <ChevronRight className={cn('w-3.5 h-3.5 shrink-0 transition-transform', isExpanded && 'rotate-90')} />
                        <span className="truncate">{row.label}</span>
                      </button>
                    </td>
                    <td className={cn(smartSupplyCell, p38Table.cellMuted)}>
                      {agg ? agg.estoque.toLocaleString('pt-BR') : '—'}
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
                  ? formatCatalogMedia30d({ mediaDia: ss.mediaDia }) || ss.mediaDia.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
                  : '—';
              const pfNeg = ss.pontoFuturoBase < 0;

              return (
                <tr key={row.key} className={p38Table.row}>
                  <td className={cn(smartSupplyCellText, 'text-center')}>
                    <SmartSupplyStatusLed tone={ss.led} />
                  </td>
                  <td className={cn(smartSupplyCellText, 'text-center')}>
                    <SmartSupplyCotacaoLed active={emCot} onClick={() => onCotacaoClick?.(p)} />
                  </td>
                  <td
                    className={cn(smartSupplyCellText, 'min-w-0 max-w-[1px]')}
                    style={{ paddingLeft: 8 + depth * 16 + 20 }}
                  >
                    <div
                      className={cn(
                        'truncate',
                        depth <= 0 ? CATALOG_ROW_DESC_CLASS : CATALOG_CHILD_LABEL_CLASS,
                      )}
                    >
                      {p.campo_hierarquico_5 || p.nome}
                    </div>
                  </td>
                  <td className={smartSupplyCell}>
                    <span>{estAp?.quantidade ?? ss.fisico}</span>
                    {ss.pendente > 0 ? (
                      <span className="block text-[10px] text-amber-600/90 dark:text-amber-400 font-din-1451">
                        +{ss.pendente} virt
                      </span>
                    ) : null}
                  </td>
                  <td className={cn(smartSupplyCell, p38Table.cellMuted)}>{mediaTxt}</td>
                  <td
                    className={cn(
                      smartSupplyCell,
                      pfNeg && 'text-red-600 dark:text-red-400 font-semibold',
                    )}
                  >
                    {fmtPf(p, ss.pontoFuturoBase)}
                  </td>
                  <td className={cn(smartSupplyCell, p38Table.cellAccent)}>
                    {ss.sugestaoCompraBase > 0 ? (
                      <>
                        {sugDisp.quantidade}
                        {sugDisp.sigla ? ` ${sugDisp.sigla}` : ''}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className={smartSupplyCellText}>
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