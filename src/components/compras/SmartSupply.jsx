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
  const { toast } = useToast();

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
      className={cn(
        'flex flex-col gap-3 min-h-0',
        'dark:bg-[#0B0F14] dark:rounded-xl dark:p-3',
      )}
      data-pulse-sensor="smart-supply.shell"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Buscar na árvore"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xs h-9 dark:bg-[#161D26] dark:border-[#2A3441]"
        />
        <Label className="flex items-center gap-2 text-xs cursor-pointer">
          <Switch checked={somenteAlertas} onCheckedChange={setSomenteAlertas} />
          <AlertCircle className="w-3.5 h-3.5 text-red-500" />
          Só alertas
        </Label>
        <Label className="flex items-center gap-2 text-xs cursor-pointer">
          <Switch checked={estoqueVirtual} onCheckedChange={setEstoqueVirtual} />
          Estoque virtual
        </Label>
        <Label className="flex items-center gap-2 text-xs cursor-pointer">
          <Switch checked={incluirJaEmCotacao} onCheckedChange={setIncluirJaEmCotacao} />
          Incluir já em cotação
        </Label>
        <Button variant="ghost" size="sm" onClick={loadData} disabled={isLoading}>
          <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Carregando árvore…</p>
      ) : (
        <SmartSupplyTreeGrid
          produtos={produtos}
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 dark:border-[#2A3441] dark:bg-[#1A2230] px-3 py-2 sticky bottom-0">
        <span className="text-xs text-muted-foreground">
          Lista de compras: <strong>{candidatosEnvio.length}</strong> item(ns)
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