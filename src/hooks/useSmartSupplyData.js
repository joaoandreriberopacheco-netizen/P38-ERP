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

const EMPTY_MAP = new Map();

function enrichList(baseProdutos, comprasCtx, vendas90d, estoqueVirtual) {
  const pendentePorProduto = comprasCtx
    ? buildPendenteAprovadoFinanceiroPorProduto(
      comprasCtx.pedidosAbertos,
      comprasCtx.recebidosPorPedidoProduto || {},
      {
        embarques: comprasCtx.embarques,
        pedidosParaEmbarque: comprasCtx.pedidosTodos,
      },
    )
    : {};

  const ctx = {
    pendentePorProduto,
    pedidos90d: vendas90d || [],
    useVirtual: estoqueVirtual,
  };

  const enriched = enrichProdutosCatalogoProdutoCompra(
    (baseProdutos || []).map((p) => enrichProdutoSmartSupply(p, ctx)),
  );

  return {
    produtos: enriched,
    salesVelocityMap: buildCatalogSalesVelocityMap(enriched, vendas90d || []),
  };
}

/**
 * Dados SMART SUPPLY com cache React Query.
 * Com `catalogProdutos`, enriquece a lista do catálogo (filtros partilhados) em vez de refetch de produtos.
 */
export function useSmartSupplyData({ estoqueVirtual, enabled = true, catalogProdutos = null } = {}) {
  const queryClient = useQueryClient();
  const usesCatalogList = Array.isArray(catalogProdutos);

  const produtosQuery = useProdutosAtivosCompraQuery({ enabled: enabled && !usesCatalogList });
  const comprasQuery = usePedidosCompraSugestaoQuery({ enabled });
  const cotacoesQuery = useCotacoesListQuery({ enabled });
  const vendas90dQuery = usePedidosVenda90dQuery({ enabled });

  const baseProdutos = usesCatalogList ? catalogProdutos : produtosQuery.data;
  const hasProdutos = Array.isArray(baseProdutos);
  const hasVendas90d = vendas90dQuery.data != null;
  const hasComprasCtx = comprasQuery.data != null;
  const hasCotacoes = Array.isArray(cotacoesQuery.data);

  const metricsReady = hasVendas90d && hasComprasCtx;

  const { produtos, salesVelocityMap } = useMemo(() => {
    if (!enabled || !hasProdutos) {
      return { produtos: [], salesVelocityMap: {} };
    }
    if (!metricsReady) {
      const partialCtx = {
        pendentePorProduto: {},
        pedidos90d: [],
        useVirtual: estoqueVirtual,
      };
      const partial = enrichProdutosCatalogoProdutoCompra(
        (baseProdutos || []).map((p) => enrichProdutoSmartSupply(p, partialCtx)),
      );
      partial.forEach((p) => {
        if (p._smartSupply) p._smartSupply.metricsPending = true;
      });
      return { produtos: partial, salesVelocityMap: {} };
    }
    return enrichList(baseProdutos, comprasQuery.data, vendas90dQuery.data, estoqueVirtual);
  }, [
    enabled,
    hasProdutos,
    metricsReady,
    baseProdutos,
    comprasQuery.data,
    vendas90dQuery.data,
    estoqueVirtual,
  ]);

  const cotacaoIndex = useMemo(() => {
    if (!enabled || !hasCotacoes) return EMPTY_MAP;
    return buildCotacoesAbertasPorProduto(cotacoesQuery.data);
  }, [enabled, hasCotacoes, cotacoesQuery.data]);

  const isLoading = enabled && !usesCatalogList && !hasProdutos && produtosQuery.isLoading;

  const isEnriching = enabled && hasProdutos && !metricsReady;

  const isFetching =
    enabled
    && (produtosQuery.isFetching
      || comprasQuery.isFetching
      || cotacoesQuery.isFetching
      || vendas90dQuery.isFetching);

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
    isEnriching,
    metricsReady,
    isFetching,
    refresh,
    invalidateCotacoes,
  };
}