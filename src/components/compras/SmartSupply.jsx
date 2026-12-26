import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { RefreshCw, AlertCircle, Search, ClipboardList } from 'lucide-react';
import CatalogSearchInput from '@/components/produtos/CatalogSearchInput';
import ProdutosEstoqueVirtualToggle from '@/components/produtos/ProdutosEstoqueVirtualToggle';
import { CatalogCamadasLevelControl } from '@/components/produtos/treegrid/TreeGrid';
import { dataHoje } from '@/components/utils/dateUtils';
import { cn } from '@/components/utils';
import SmartSupplyTreeGrid from '@/components/compras/SmartSupplyTreeGrid';
import SmartSupplyCotacaoDialog from '@/components/compras/SmartSupplyCotacaoDialog';
import { fetchProdutosAtivos } from '@/lib/fetchProdutosAtivos';
import { fetchPedidosVenda90d } from '@/lib/fetchPedidosVenda90d';
import { fetchPedidosCompraParaSugestaoEstoque } from '@/lib/fetchPedidosCompraParaSugestaoEstoque';
import { buildPendenteAprovadoFinanceiroPorProduto } from '@/lib/sugestaoCompraEstoquePendente';
import {
  enrichProdutoSmartSupply,
  produtoSmartSupplyEmAlerta,
  produtoSmartSupplySugestaoEfetiva,
} from '@/lib/smartSupplyMetrics';
import {
  buildCotacoesAbertasPorProduto,
  listCotacoesAbertasProduto,
  produtoTemCotacaoAberta,
} from '@/lib/smartSupplyCotacaoIndex';
import { mergeCotacaoItemsByProduct } from '@/lib/cotacaoExpressUtils';
import { buildCatalogSalesVelocityMap } from '@/lib/catalogSalesVelocity';
import { enrichProdutosCatalogoProdutoCompra } from '@/lib/catalogProdutoCompraHierarchy';
import { buildSnapshotExibicaoComercial, resolveCommercialDisplay } from '@/lib/productUnits';
import { readPortalSupplyBridge } from '@/lib/hierarquiaPortal/portalSupplyBridge';
import { SMART_SUPPLY_SUBTITLE, SMART_SUPPLY_TITLE } from '@/config/smartSupplyFlags';
import { TREE_GRID_EXPAND_ALL_LEVEL } from '@/components/produtos/treegrid/LevelControl';
import {
  COMPRAS_BTN_PRIMARY,
  PRODUTOS_FILTER_OPEN,
  PRODUTOS_FILTER_PANEL,
  PRODUTOS_ICON_BTN,
  PRODUTOS_SEARCH_INPUT,
  PRODUTOS_SEARCH_SHELL,
} from '@/components/compras/smartSupplyTheme';
import { P38_SHELL_DESC } from '@/lib/p38FormTypography';

const SMART_SUPPLY_TREE_LEVEL_KEY = 'smartSupply.treeLevel';

function readSmartSupplyTreeLevel() {
  try {
    const v = parseInt(localStorage.getItem(SMART_SUPPLY_TREE_LEVEL_KEY), 10);
    if (v >= 1 && v <= 7) return v;
    if (v === TREE_GRID_EXPAND_ALL_LEVEL) return v;
    if (v > 7 && v < TREE_GRID_EXPAND_ALL_LEVEL) return 7;
  } catch {
    /* ignore */
  }
  return TREE_GRID_EXPAND_ALL_LEVEL;
}

function buildCotacaoItemFromProduto(produto, qtdBaseEfetiva, qtdSugeridaSistema) {
  const snap = buildSnapshotExibicaoComercial(produto);
  const disp = resolveCommercialDisplay(snap, qtdBaseEfetiva, produto.unidade_principal || 'UN');
  return {
    produto_id: produto.id,
    produto_nome: produto.nome,
    quantidade: disp.quantidade,
    quantidade_base: qtdBaseEfetiva,
    fator_conversao: disp.fator_conversao,
    unidade: disp.unidade,
    observacao: `SMART_SUPPLY|sug_sistema:${qtdSugeridaSistema}|efetiva:${qtdBaseEfetiva}`,
  };
}

export default function SmartSupply() {
  const [produtos, setProdutos] = useState([]);
  const [cotacaoIndex, setCotacaoIndex] = useState(() => new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [somenteAlertas, setSomenteAlertas] = useState(true);
  const [estoqueVirtual, setEstoqueVirtual] = useState(true);
  const [incluirJaEmCotacao, setIncluirJaEmCotacao] = useState(false);
  const [qtdAjustada, setQtdAjustada] = useState({});
  const [cotDialog, setCotDialog] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [treeLevel, setTreeLevel] = useState(readSmartSupplyTreeLevel);
  const [salesVelocityMap, setSalesVelocityMap] = useState(() => ({}));
  const { toast } = useToast();

  const handleTreeLevelChange = useCallback((level) => {
    setTreeLevel(level);
    try {
      localStorage.setItem(SMART_SUPPLY_TREE_LEVEL_KEY, String(level));
    } catch {
      /* ignore */
    }
  }, []);

  const layoutStats = useMemo(() => {
    let total = 0;
    let abaixoPf = 0;
    for (const p of produtos) {
      if (!p?._smartSupply) continue;
      total += 1;
      if (produtoSmartSupplyEmAlerta(p)) abaixoPf += 1;
    }
    return { total, abaixoPf };
  }, [produtos]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [prods, pedidosCtx, cotacoes, pedidos90d] = await Promise.all([
        fetchProdutosAtivos(),
        fetchPedidosCompraParaSugestaoEstoque(base44),
        base44.entities.Cotacao.list('-created_date'),
        fetchPedidosVenda90d(base44),
      ]);
      const pendentePorProduto = buildPendenteAprovadoFinanceiroPorProduto(
        pedidosCtx.pedidosAbertos,
        pedidosCtx.recebidosPorPedidoProduto || {},
        { embarques: pedidosCtx.embarques, pedidosParaEmbarque: pedidosCtx.pedidosTodos },
      );
      const ctx = {
        pendentePorProduto,
        pedidos90d,
        useVirtual: estoqueVirtual,
      };
      const enriched = enrichProdutosCatalogoProdutoCompra(
        (prods || []).map((p) => enrichProdutoSmartSupply(p, ctx)),
      );
      setProdutos(enriched);
      setSalesVelocityMap(buildCatalogSalesVelocityMap(enriched, pedidos90d || []));
      setCotacaoIndex(buildCotacoesAbertasPorProduto(cotacoes));
    } catch (e) {
      console.error(e);
      toast({ title: 'Erro ao carregar SMART SUPPLY', description: e.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [estoqueVirtual, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const bridge = readPortalSupplyBridge();
    if (bridge?.searchTerm) setSearchTerm(bridge.searchTerm);
    if (bridge?.searchTerm) {
      toast({
        title: SMART_SUPPLY_TITLE,
        description: `Continuar reposição: ${bridge.searchTerm}`,
      });
    }
  }, [toast]);

  const candidatosEnvio = useMemo(() => {
    return produtos.filter((p) => {
      const efetiva = produtoSmartSupplySugestaoEfetiva(p, qtdAjustada);
      if (efetiva <= 0) return false;
      if (somenteAlertas && !produtoSmartSupplyEmAlerta(p)) return false;
      if (!incluirJaEmCotacao && produtoTemCotacaoAberta(cotacaoIndex, p.id)) return false;
      const q = String(searchTerm || '').trim().toLowerCase();
      if (q) {
        const hay = [p.nome, p.codigo_interno, ...(p.campo_hierarquico_1 ? [p.campo_hierarquico_1] : [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [produtos, qtdAjustada, somenteAlertas, incluirJaEmCotacao, cotacaoIndex, searchTerm]);

  const ignoradosCotacao = useMemo(() => {
    if (incluirJaEmCotacao) return 0;
    return produtos.filter((p) => {
      const efetiva = produtoSmartSupplySugestaoEfetiva(p, qtdAjustada);
      return efetiva > 0 && produtoSmartSupplyEmAlerta(p) && produtoTemCotacaoAberta(cotacaoIndex, p.id);
    }).length;
  }, [produtos, qtdAjustada, incluirJaEmCotacao, cotacaoIndex]);

  const handleEnviarCotacao = async () => {
    if (candidatosEnvio.length === 0) return;
    setEnviando(true);
    try {
      const all = await base44.entities.Cotacao.list();
      const num =
        (all.length > 0
          ? Math.max(...all.map((c) => parseInt(c.numero?.split('-')[1] || 0, 10)))
          : 0) + 1;

      const itens = candidatosEnvio.map((p) => {
        const sug = Number(p._smartSupply?.sugestaoCompraBase) || 0;
        const efetiva = produtoSmartSupplySugestaoEfetiva(p, qtdAjustada);
        return buildCotacaoItemFromProduto(p, efetiva, sug);
      });

      await base44.entities.Cotacao.create({
        numero: `COT-${String(num).padStart(5, '0')}`,
        titulo: `SMART SUPPLY — ${dataHoje()}`,
        status: 'Rascunho',
        data_abertura: dataHoje(),
        itens,
        fornecedores: [],
      });

      toast({
        title: 'Cotação criada',
        description: `${itens.length} item(ns) · COT-${String(num).padStart(5, '0')}`,
      });
      setQtdAjustada({});
      loadData();
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    } finally {
      setEnviando(false);
    }
  };

  const handleAdicionarRascunho = async (cotResumo) => {
    if (!cotDialog?.produto || !cotResumo?.cotacaoId) return;
    const p = cotDialog.produto;
    const sug = Number(p._smartSupply?.sugestaoCompraBase) || 0;
    const efetiva = produtoSmartSupplySugestaoEfetiva(p, qtdAjustada);
    try {
      const cot = await base44.entities.Cotacao.filter({ id: cotResumo.cotacaoId });
      const current = cot?.[0];
      if (!current) return;
      const incoming = buildCotacaoItemFromProduto(p, efetiva, sug);
      const merged = mergeCotacaoItemsByProduct(current.itens || [], [incoming]);
      await base44.entities.Cotacao.update(current.id, { itens: merged });
      toast({ title: 'Item adicionado', description: current.numero });
      setCotDialog(null);
      loadData();
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const estoqueVirtualFilters = useMemo(() => ({ estoqueVirtual }), [estoqueVirtual]);
  const setEstoqueVirtualFilters = useCallback(
    (updater) => {
      const next = typeof updater === 'function' ? updater(estoqueVirtualFilters) : updater;
      if (next && typeof next.estoqueVirtual === 'boolean') setEstoqueVirtual(next.estoqueVirtual);
    },
    [estoqueVirtualFilters],
  );

  return (
    <div
      className="flex flex-col flex-1 min-h-0 h-full overflow-hidden gap-2 w-full min-w-0 font-din-1451"
      data-pulse-sensor="smart-supply.shell"
    >
      <div className={cn(P38_SHELL_DESC, 'flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0')}>
        <span className="truncate opacity-90 w-full sm:w-auto">{SMART_SUPPLY_SUBTITLE}</span>
        <span className="truncate tabular-nums">
          {layoutStats.total.toLocaleString('pt-BR')} produtos
        </span>
        {layoutStats.abaixoPf > 0 ? (
          <span className="text-red-500 flex-shrink-0 tabular-nums">
            {layoutStats.abaixoPf.toLocaleString('pt-BR')} abaixo do ponto futuro
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5 desktop-layout:gap-2 min-w-0 flex-none">
        <div className={cn('relative w-full min-w-0', PRODUTOS_SEARCH_SHELL)}>
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none desktop-layout:left-3" />
          <CatalogSearchInput
            data-pulse-sensor="smart-supply.search"
            placeholder="Descrição (ex.: cerâmica) — #grupo para produto compra"
            className={PRODUTOS_SEARCH_INPUT}
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 desktop-layout:gap-2 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              'h-10 w-10 flex-shrink-0 rounded-xl',
              PRODUTOS_ICON_BTN,
              somenteAlertas && PRODUTOS_FILTER_OPEN,
              somenteAlertas && 'text-red-600 dark:text-red-400',
            )}
            onClick={() => setSomenteAlertas((v) => !v)}
            title={somenteAlertas ? 'Só alertas — clique para ver todos' : 'Mostrar só alertas de reposição'}
            aria-pressed={somenteAlertas}
          >
            <AlertCircle className={cn('w-4 h-4', somenteAlertas ? 'text-current' : 'text-muted-foreground')} />
          </Button>
          <ProdutosEstoqueVirtualToggle filters={estoqueVirtualFilters} setFilters={setEstoqueVirtualFilters} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              'h-10 w-10 flex-shrink-0 rounded-xl',
              PRODUTOS_ICON_BTN,
              incluirJaEmCotacao && PRODUTOS_FILTER_OPEN,
              incluirJaEmCotacao && 'text-[#a8942e] dark:text-[#a4ce33]',
            )}
            onClick={() => setIncluirJaEmCotacao((v) => !v)}
            title={
              incluirJaEmCotacao
                ? 'Inclui SKUs já em cotação — clique para excluir'
                : 'Excluir SKUs já em cotação aberta'
            }
            aria-pressed={incluirJaEmCotacao}
          >
            <ClipboardList
              className={cn('w-4 h-4', incluirJaEmCotacao ? 'text-current' : 'text-muted-foreground')}
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn('h-10 w-10 flex-shrink-0 rounded-xl', PRODUTOS_ICON_BTN)}
            onClick={loadData}
            disabled={isLoading}
            title="Atualizar árvore"
          >
            <RefreshCw className={cn('w-4 h-4 text-muted-foreground', isLoading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      <div className={cn('flex items-center gap-2 px-3 h-9 min-w-0 flex-none', PRODUTOS_FILTER_PANEL)}>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground flex-shrink-0">
          Camada
        </span>
        <CatalogCamadasLevelControl level={treeLevel} onChange={handleTreeLevelChange} />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center flex-none">Carregando árvore…</p>
      ) : (
        <div className="flex flex-1 flex-col min-h-0 overflow-hidden w-full">
          <SmartSupplyTreeGrid
            produtos={produtos}
            salesVelocityMap={salesVelocityMap}
            treeLevel={treeLevel}
            cotacaoIndex={cotacaoIndex}
            somenteAlertas={somenteAlertas}
            searchTerm={searchTerm}
            qtdAjustada={qtdAjustada}
            onQtdAjustadaChange={(id, v) => setQtdAjustada((prev) => ({ ...prev, [id]: v }))}
            onCotacaoClick={(p) =>
              setCotDialog({
                produto: p,
                cotacoes: listCotacoesAbertasProduto(cotacaoIndex, p.id),
              })
            }
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/35 dark:border-white/10 pt-3 flex-none shrink-0 bg-background z-10">
        <span className={cn(P38_SHELL_DESC, 'tabular-nums')}>
          Lista de compras: <strong className="text-foreground">{candidatosEnvio.length}</strong> item(ns)
          {ignoradosCotacao > 0 ? ` · ${ignoradosCotacao} ignorado(s) (já em cotação)` : ''}
        </span>
        <Button
          className={cn(COMPRAS_BTN_PRIMARY, 'h-10 rounded-xl px-4')}
          disabled={candidatosEnvio.length === 0 || enviando}
          onClick={handleEnviarCotacao}
          data-pulse-sensor="smart-supply.enviar-cotacao"
        >
          Enviar para cotação ({candidatosEnvio.length})
        </Button>
      </div>

      <SmartSupplyCotacaoDialog
        open={!!cotDialog}
        onOpenChange={(o) => !o && setCotDialog(null)}
        produto={cotDialog?.produto}
        cotacoes={cotDialog?.cotacoes || []}
        sugestaoCompraBase={cotDialog?.produto?._smartSupply?.sugestaoCompraBase || 0}
        onAdicionarSugestao={handleAdicionarRascunho}
      />
    </div>
  );
}