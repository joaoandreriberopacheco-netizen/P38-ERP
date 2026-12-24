import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { RefreshCw, AlertCircle } from 'lucide-react';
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
import { buildSnapshotExibicaoComercial, resolveCommercialDisplay } from '@/lib/productUnits';
import { readPortalSupplyBridge } from '@/lib/hierarquiaPortal/portalSupplyBridge';
import { SMART_SUPPLY_TITLE } from '@/config/smartSupplyFlags';
import SmartSupplyLevelControl from '@/components/compras/SmartSupplyLevelControl';
import { TREE_GRID_EXPAND_ALL_LEVEL } from '@/components/produtos/treegrid/LevelControl';
import {
  smartSupplySearchClass,
  smartSupplyShellClass,
  smartSupplyStatsClass,
} from '@/components/compras/smartSupplyTheme';

const SMART_SUPPLY_TREE_LEVEL_KEY = 'smartSupply.treeLevel';

function readSmartSupplyTreeLevel() {
  try {
    const v = parseInt(localStorage.getItem(SMART_SUPPLY_TREE_LEVEL_KEY), 10);
    if (v >= 1 && v <= 4) return v;
    if (v === TREE_GRID_EXPAND_ALL_LEVEL) return v;
  } catch {
    /* ignore */
  }
  return 3;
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
      const enriched = (prods || []).map((p) => enrichProdutoSmartSupply(p, ctx));
      setProdutos(enriched);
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

  return (
    <div
      data-preserve-case="true"
      className={cn(
        'dark flex flex-col gap-3 min-h-0 text-[#c9d1d9]',
        smartSupplyShellClass,
      )}
      style={{ colorScheme: 'dark' }}
      data-pulse-sensor="smart-supply.shell"
    >
      <div className={cn('flex flex-wrap items-baseline gap-x-5 gap-y-1', smartSupplyStatsClass)}>
        <span>
          <span className="text-[#e6edf3] font-semibold">{layoutStats.total.toLocaleString('pt-BR')}</span>
          {' '}
          itens
        </span>
        <span>
          <span className="text-red-400 font-semibold">{layoutStats.abaixoPf.toLocaleString('pt-BR')}</span>
          {' '}
          abaixo do ponto futuro
        </span>
      </div>

      <Input
        placeholder="Buscar na árvore"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className={smartSupplySearchClass}
        data-pulse-sensor="smart-supply.search"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Label className="flex items-center gap-2 text-[12px] text-[#8b949e] cursor-pointer normal-case">
            <Switch checked={somenteAlertas} onCheckedChange={setSomenteAlertas} />
            <AlertCircle className="w-3.5 h-3.5 text-red-500" />
            Só alertas
          </Label>
          <Label className="flex items-center gap-2 text-[12px] text-[#8b949e] cursor-pointer normal-case">
            <Switch checked={estoqueVirtual} onCheckedChange={setEstoqueVirtual} />
            Estoque virtual
          </Label>
          <Label className="flex items-center gap-2 text-[12px] text-[#8b949e] cursor-pointer normal-case">
            <Switch checked={incluirJaEmCotacao} onCheckedChange={setIncluirJaEmCotacao} />
            Incluir já em cotação
          </Label>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-[#8b949e] hover:text-[#e6edf3] hover:bg-white/[0.06]"
            onClick={loadData}
            disabled={isLoading}
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </Button>
        </div>
        <SmartSupplyLevelControl level={treeLevel} onChange={handleTreeLevelChange} />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Carregando árvore…</p>
      ) : (
        <SmartSupplyTreeGrid
          produtos={produtos}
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
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3 mt-2 sticky bottom-0 bg-[#0B0F14]/95 backdrop-blur-sm z-10">
        <span className="text-xs text-[#8b949e] normal-case">
          Lista de compras:{' '}
          <strong className="text-[#e6edf3] font-medium">{candidatosEnvio.length}</strong> item(ns)
          {ignoradosCotacao > 0 ? ` · ${ignoradosCotacao} ignorado(s) (já em cotação)` : ''}
        </span>
        <Button
          className="bg-orange-600 hover:bg-orange-700 text-white"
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