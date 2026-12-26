import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { p38Keys } from '@/lib/p38QueryConfig';
import {
  useCotacoesListQuery,
  usePedidosCompraSugestaoQuery,
  usePedidosVenda90dQuery,
  useProdutosAtivosCompraQuery,
} from '@/hooks/useP38Entities';
import { buildPendenteAprovadoFinanceiroPorProduto } from '@/lib/sugestaoCompraEstoquePendente';
import { enrichProdutoSmartSupply } from '@/lib/smartSupplyMetrics';
import { buildCotacoesAbertasPorProduto } from '@/lib/smartSupplyCotacaoIndex';
import { buildCatalogSalesVelocityMap } from '@/lib/catalogSalesVelocity';
import { enrichProdutosCatalogoProdutoCompra } from '@/lib/catalogProdutoCompraHierarchy';

function bundleReady(prods, pedidosCtx, cotacoes, pedidos90d) {
  return Array.isArray(prods) && pedidosCtx != null && Array.isArray(cotacoes) && pedidos90d != null;
}

/**
 * Dados SMART SUPPLY com cache React Query (mesmas chaves que catálogo/dashboard onde possível).
 */
export function useSmartSupplyData({ estoqueVirtual }) {
  const queryClient = useQueryClient();
  const produtosQuery = useProdutosAtivosCompraQuery();
  const comprasQuery = usePedidosCompraSugestaoQuery();
  const cotacoesQuery = useCotacoesListQuery();
  const vendas90dQuery = usePedidosVenda90dQuery();

  const ready = bundleReady(
    produtosQuery.data,
    comprasQuery.data,
    cotacoesQuery.data,
    vendas90dQuery.data,
  );

  const { produtos, salesVelocityMap, cotacaoIndex } = useMemo(() => {
    if (!ready) {
      return {
        produtos: [],
        salesVelocityMap: {},
        cotacaoIndex: new Map(),
      };
    }

    const pedidosCtx = comprasQuery.data;
    const pendentePorProduto = buildPendenteAprovadoFinanceiroPorProduto(
      pedidosCtx.pedidosAbertos,
      pedidosCtx.recebidosPorPedidoProduto || {},
      {
        embarques: pedidosCtx.embarques,
        pedidosParaEmbarque: pedidosCtx.pedidosTodos,
      },
    );
    const ctx = {
      pendentePorProduto,
      pedidos90d: vendas90dQuery.data,
      useVirtual: estoqueVirtual,
    };
    const enriched = enrichProdutosCatalogoProdutoCompra(
      (produtosQuery.data || []).map((p) => enrichProdutoSmartSupply(p, ctx)),
    );
    return {
      produtos: enriched,
      salesVelocityMap: buildCatalogSalesVelocityMap(enriched, vendas90dQuery.data || []),
      cotacaoIndex: buildCotacoesAbertasPorProduto(cotacoesQuery.data),
    };
  }, [
    ready,
    comprasQuery.data,
    produtosQuery.data,
    vendas90dQuery.data,
    cotacoesQuery.data,
    estoqueVirtual,
  ]);

  const isLoading =
    !ready
    && (produtosQuery.isLoading
      || comprasQuery.isLoading
      || cotacoesQuery.isLoading
      || vendas90dQuery.isLoading);

  const isFetching =
    produtosQuery.isFetching
    || comprasQuery.isFetching
    || cotacoesQuery.isFetching
    || vendas90dQuery.isFetching;

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: p38Keys.produtosAtivosCompra() }),
      queryClient.invalidateQueries({ queryKey: p38Keys.pedidosCompraSugestao() }),
      queryClient.invalidateQueries({ queryKey: [...p38Keys.all, 'cotacao', 'list'] }),
      queryClient.invalidateQueries({ queryKey: p38Keys.pedidosVenda90d() }),
    ]);
  }, [queryClient]);

  const invalidateCotacoes = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: p38Keys.cotacoes() });
  }, [queryClient]);

  return {
    produtos,
    salesVelocityMap,
    cotacaoIndex,
    isLoading,
    isFetching,
    refresh,
    invalidateCotacoes,
  };
}