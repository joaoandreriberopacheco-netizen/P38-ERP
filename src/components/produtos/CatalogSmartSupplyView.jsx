import React, { useCallback, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { AlertCircle, ClipboardList, RefreshCw } from 'lucide-react';
import { cn } from '@/components/utils';
import SmartSupplyTreeGrid from '@/components/compras/SmartSupplyTreeGrid';
import SmartSupplyCotacaoDialog from '@/components/compras/SmartSupplyCotacaoDialog';
import { useSmartSupplyData } from '@/hooks/useSmartSupplyData';
import {
  produtoSmartSupplyEmAlerta,
  produtoSmartSupplySugestaoEfetiva,
} from '@/lib/smartSupplyMetrics';
import {
  listCotacoesAbertasProduto,
  produtoTemCotacaoAberta,
} from '@/lib/smartSupplyCotacaoIndex';
import { mergeCotacaoItemsByProduct } from '@/lib/cotacaoExpressUtils';
import { buildSnapshotExibicaoComercial, resolveCommercialDisplay } from '@/lib/productUnits';
import { dataHoje } from '@/components/utils/dateUtils';
import { P38_SHELL_DESC } from '@/lib/p38FormTypography';
import { COMPRAS_BTN_PRIMARY, PRODUTOS_ICON_BTN } from '@/components/compras/smartSupplyTheme';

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

/**
 * @deprecated Smart Supply voltou à página `SugestoesCompra` — não usar no catálogo.
 * Vista Smart Supply dentro do catálogo — mesma árvore 7 camadas + colunas de reposição.
 */
export default function CatalogSmartSupplyView({
  catalogProdutos = [],
  estoqueVirtual = true,
  searchTerm = '',
  treeLevel,
  onTreeLevelChange,
  enabled = true,
}) {
  const [somenteAlertas, setSomenteAlertas] = useState(false);
  const [incluirJaEmCotacao, setIncluirJaEmCotacao] = useState(false);
  const [qtdAjustada, setQtdAjustada] = useState({});
  const [cotDialog, setCotDialog] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const { toast } = useToast();

  const {
    produtos,
    salesVelocityMap,
    cotacaoIndex,
    isLoading,
    isEnriching,
    metricsReady,
    isFetching,
    refresh,
    invalidateCotacoes,
  } = useSmartSupplyData({
    estoqueVirtual,
    enabled,
    catalogProdutos,
  });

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

  const candidatosEnvio = useMemo(() => {
    return produtos.filter((p) => {
      const efetiva = produtoSmartSupplySugestaoEfetiva(p, qtdAjustada);
      if (efetiva <= 0) return false;
      if (somenteAlertas && !produtoSmartSupplyEmAlerta(p)) return false;
      if (!incluirJaEmCotacao && produtoTemCotacaoAberta(cotacaoIndex, p.id)) return false;
      return true;
    });
  }, [produtos, qtdAjustada, somenteAlertas, incluirJaEmCotacao, cotacaoIndex]);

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
      await invalidateCotacoes();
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
      await invalidateCotacoes();
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const onRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center flex-none">Carregando Smart Supply…</p>
    );
  }

  return (
    <div
      className="flex flex-col flex-1 min-h-0 overflow-hidden gap-2 w-full min-w-0"
      data-pulse-sensor="catalog.smart-supply"
    >
      <div className={cn(P38_SHELL_DESC, 'flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0 px-3 md:px-0')}>
        <span className="truncate tabular-nums">
          {layoutStats.total.toLocaleString('pt-BR')} SKUs na vista
        </span>
        {layoutStats.abaixoPf > 0 ? (
          <span className="text-red-500 flex-shrink-0 tabular-nums">
            {layoutStats.abaixoPf.toLocaleString('pt-BR')} abaixo do ponto futuro
          </span>
        ) : null}
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1 text-[10px] uppercase tracking-wide',
            somenteAlertas ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground',
          )}
          onClick={() => setSomenteAlertas((v) => !v)}
        >
          <AlertCircle className="w-3 h-3" />
          {somenteAlertas ? 'Só alertas' : 'Todos os SKUs'}
        </button>
        <button
          type="button"
          className={cn(
            'inline-flex items-center gap-1 text-[10px] uppercase tracking-wide',
            incluirJaEmCotacao ? 'text-[#a8942e] dark:text-[#a4ce33]' : 'text-muted-foreground',
          )}
          onClick={() => setIncluirJaEmCotacao((v) => !v)}
        >
          <ClipboardList className="w-3 h-3" />
          {incluirJaEmCotacao ? 'C/ cotação' : 'Sem cotação aberta'}
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn('h-7 w-7 ml-auto flex-shrink-0', PRODUTOS_ICON_BTN)}
          onClick={onRefresh}
          disabled={isFetching}
          title="Atualizar métricas Smart Supply"
        >
          <RefreshCw className={cn('w-3.5 h-3.5 text-muted-foreground', isFetching && 'animate-spin')} />
        </Button>
      </div>

      <div className="flex flex-1 flex-col min-h-0 overflow-hidden w-full gap-1">
        {isEnriching ? (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 px-3 flex-none truncate">
            Carregando vendas e compras — os SKUs já aparecem; LEDs e sugestão atualizam em seguida…
          </p>
        ) : null}
        {!isEnriching && metricsReady && layoutStats.total === 0 && produtos.length > 0 ? (
          <p className="text-[11px] text-muted-foreground px-3 flex-none">
            Nenhum SKU com métrica Smart Supply — experimente <strong>Todos os SKUs</strong>,{' '}
            <strong>Expandir tudo</strong> ou limpar filtros do catálogo.
          </p>
        ) : null}
        <SmartSupplyTreeGrid
          produtos={produtos}
          salesVelocityMap={salesVelocityMap}
          treeLevel={treeLevel}
          onTreeLevelChange={onTreeLevelChange}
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/35 dark:border-white/10 pt-3 px-3 md:px-0 flex-none shrink-0 bg-background z-10">
        <span className={cn(P38_SHELL_DESC, 'tabular-nums')}>
          Lista de compras: <strong className="text-foreground">{candidatosEnvio.length}</strong> item(ns)
          {ignoradosCotacao > 0 ? ` · ${ignoradosCotacao} ignorado(s) (já em cotação)` : ''}
        </span>
        <Button
          className={cn(COMPRAS_BTN_PRIMARY, 'h-10 rounded-xl px-4')}
          disabled={candidatosEnvio.length === 0 || enviando}
          onClick={handleEnviarCotacao}
          data-pulse-sensor="catalog.smart-supply.enviar-cotacao"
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