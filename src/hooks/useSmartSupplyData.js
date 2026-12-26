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

/**
 * Dados SMART SUPPLY com cache React Query (mesmas chaves que catálogo/dashboard onde possível).
 * Árvore aparece assim que os produtos chegam; vendas/compras/cotações enriquecem em seguida.
 */
export function useSmartSupplyData({ estoqueVirtual }) {
  const queryClient = useQueryClient();
  const produtosQuery = useProdutosAtivosCompraQuery();
  const comprasQuery = usePedidosCompraSugestaoQuery();
  const cotacoesQuery = useCotacoesListQuery();
  const vendas90dQuery = usePedidosVenda90dQuery();

  const hasProdutos = Array.isArray(produtosQuery.data);
  const hasVendas90d = vendas90dQuery.data != null;
  const hasComprasCtx = comprasQuery.data != null;

  const { produtos, salesVelocityMap, cotacaoIndex } = useMemo(() => {
    if (!hasProdutos) {
      return {
        produtos: [],
        salesVelocityMap: {},
        cotacaoIndex: EMPTY_MAP,
      };
    }

    const pendentePorProduto = hasComprasCtx
      ? buildPendenteAprovadoFinanceiroPorProduto(
        comprasQuery.data.pedidosAbertos,
        comprasQuery.data.recebidosPorPedidoProduto || {},
        {
          embarques: comprasQuery.data.embarques,
          pedidosParaEmbarque: comprasQuery.data.pedidosTodos,
        },
      )
      : {};

    const ctx = {
      pendentePorProduto,
      pedidos90d: hasVendas90d ? vendas90dQuery.data : [],
      useVirtual: estoqueVirtual,
    };

    const enriched = enrichProdutosCatalogoProdutoCompra(
      (produtosQuery.data || []).map((p) => enrichProdutoSmartSupply(p, ctx)),
    );

    const pedidos90d = hasVendas90d ? vendas90dQuery.data || [] : [];
    const salesVelocityMap = hasVendas90d
      ? buildCatalogSalesVelocityMap(enriched, pedidos90d)
      : {};

    const cotacaoIndex = Array.isArray(cotacoesQuery.data)
      ? buildCotacoesAbertasPorProduto(cotacoesQuery.data)
      : EMPTY_MAP;

    return { produtos: enriched, salesVelocityMap, cotacaoIndex };
  }, [
    hasProdutos,
    hasComprasCtx,
    hasVendas90d,
    comprasQuery.data,
    produtosQuery.data,
    vendas90dQuery.data,
    cotacoesQuery.data,
    estoqueVirtual,
  ]);

  const isLoading = !hasProdutos && produtosQuery.isLoading;

  const isEnriching =
    hasProdutos
    && (!hasVendas90d || !hasComprasCtx || !Array.isArray(cotacoesQuery.data))
    && (comprasQuery.isFetching || vendas90dQuery.isFetching || cotacoesQuery.isFetching);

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
    isEnriching,
    isFetching,
    refresh,
    invalidateCotacoes,
  };
}