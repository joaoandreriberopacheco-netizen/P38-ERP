import React, { useMemo, useState, useCallback } from 'react';
import { ChevronRight, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  flattenTree,
  mergeAdjacentDuplicateGroupHeaders,
  useCatalogTreeGrid,
  collectSkus,
  TREE_GRID_EXPAND_ALL_LEVEL,
} from '@/components/produtos/treegrid/useTreeGrid';
import { cn } from '@/components/utils';
import { p38Table } from '@/lib/p38TableSurfaces';
import { formatCatalogMedia30d } from '@/lib/catalogSalesVelocity';
import { sugestaoProjecaoEstoque30dTexto } from '@/lib/calcularSugestaoCompraVelocidade';
import { formatEstoqueApresentacao, formatQuantidadeCatalogoApresentacao } from '@/lib/productUnits';
import { produtoSmartSupplyEmAlerta } from '@/lib/smartSupplyMetrics';
import { produtoTemCotacaoAberta as cotIndexHas } from '@/lib/smartSupplyCotacaoIndex';

const LED_CLASS = {
  red: 'bg-red-500 shadow-[0_0_0_3px_rgba(239,68,68,0.35)]',
  yellow: 'bg-yellow-400 shadow-[0_0_0_3px_rgba(250,204,21,0.35)]',
  white: 'bg-muted-foreground/20 border border-muted-foreground/30',
};

function SupplyStatusLed({ tone }) {
  return (
    <span
      className={cn('inline-block w-2.5 h-2.5 rounded-full shrink-0', LED_CLASS[tone] || LED_CLASS.white)}
      aria-hidden
    />
  );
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

  const expandedForLevel = useMemo(() => {
    if (treeLevel >= TREE_GRID_EXPAND_ALL_LEVEL) {
      const keys = new Set();
      const walk = (node, prefix = '') => {
        for (const [key, child] of Object.entries(node)) {
          if (key === '_rootSkus' || key === '_agg') continue;
          const path = prefix ? `${prefix}\x00${key}` : key;
          keys.add(path);
          if (child && typeof child === 'object') walk(child, path);
        }
      };
      walk(tree);
      return keys;
    }
    return expandedKeys;
  }, [tree, treeLevel, expandedKeys]);

  const rows = useMemo(() => {
    let flat = flattenTree(tree, expandedForLevel, '', 0, 'az', { groupByCategory: false });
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
  }, [tree, expandedForLevel, somenteAlertas, searchTerm]);

  const handleToggle = useCallback((key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  return (
    <TooltipProvider>
      <div className="rounded-xl border border-border/50 dark:border-[#2A3441] bg-card dark:bg-[#12181F] overflow-auto max-h-[min(70vh,720px)]">
        <table className="w-full text-xs min-w-[960px]">
          <thead className={cn(p38Table.headerSolid, 'sticky top-0 z-10')}>
            <tr className="border-b border-border/40">
              <th className="w-10 p-2" aria-label="Status" />
              <th className="w-10 p-2 text-center">Cot.</th>
              <th className="text-left p-2 min-w-[200px]">Descrição (consolidada)</th>
              <th className="text-right p-2 w-24">Estoque</th>
              <th className="text-right p-2 w-24">Média/dia</th>
              <th className="text-right p-2 w-28">Ponto Futuro</th>
              <th className="text-right p-2 w-28">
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
              <th className="text-right p-2 w-28">Qtd ajustada</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isGroup = row.type === 'group';
              const isExpanded = expandedForLevel.has(row.key);
              const depth = Math.max(0, (row.level ?? 1) - 1);

              if (isGroup) {
                const agg = rollupGroupMetrics(row.node);
                return (
                  <tr key={row.key} className="border-b border-border/30 hover:bg-muted/20">
                    <td className="p-2 text-center">
                      {agg ? <SupplyStatusLed tone={agg.led} /> : null}
                    </td>
                    <td />
                    <td className="p-2" style={{ paddingLeft: 8 + depth * 16 }}>
                      <button
                        type="button"
                        className="flex items-center gap-1.5 text-left font-medium uppercase tracking-wide"
                        onClick={() => handleToggle(row.key)}
                      >
                        <ChevronRight className={cn('w-3.5 h-3.5 transition-transform', isExpanded && 'rotate-90')} />
                        {row.label}
                      </button>
                    </td>
                    <td className="p-2 text-right tabular-nums text-muted-foreground">—</td>
                    <td className="p-2 text-right text-muted-foreground">—</td>
                    <td className="p-2 text-right text-muted-foreground">—</td>
                    <td className="p-2 text-right text-muted-foreground">—</td>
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
                <tr key={row.key} className="border-b border-border/20 hover:bg-muted/15 h-9">
                  <td className="p-2 text-center">
                    <SupplyStatusLed tone={ss.led} />
                  </td>
                  <td className="p-2 text-center">
                    {emCot ? (
                      <button
                        type="button"
                        onClick={() => onCotacaoClick?.(p)}
                        className="w-2.5 h-2.5 rounded-full bg-amber-500 hover:ring-2 ring-amber-500/40"
                        aria-label="Ver cotações abertas"
                      />
                    ) : (
                      <span className="text-muted-foreground/30">·</span>
                    )}
                  </td>
                  <td className="p-2 min-w-0" style={{ paddingLeft: 8 + depth * 16 + 20 }}>
                    <div className="truncate text-muted-foreground">
                      {p.campo_hierarquico_5 || p.nome}
                    </div>
                  </td>
                  <td className="p-2 text-right tabular-nums">
                    <span>{estAp?.quantidade ?? ss.fisico}</span>
                    {ss.pendente > 0 ? (
                      <span className="block text-[10px] text-amber-600/90 dark:text-amber-400">
                        +{ss.pendente} virt
                      </span>
                    ) : null}
                  </td>
                  <td className="p-2 text-right tabular-nums">{mediaTxt}</td>
                  <td
                    className={cn(
                      'p-2 text-right tabular-nums font-medium',
                      pfNeg && 'text-red-600 dark:text-red-400',
                    )}
                  >
                    {fmtPf(p, ss.pontoFuturoBase)}
                  </td>
                  <td className="p-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                    {ss.sugestaoCompraBase > 0 ? (
                      <>
                        {sugDisp.quantidade}
                        {sugDisp.sigla ? ` ${sugDisp.sigla}` : ''}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-2">
                    <Input
                      className="h-7 text-right text-xs tabular-nums ml-auto w-20"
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
  );
}