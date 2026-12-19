import { base44 } from '@/api/base44Client';
import { inicioDiaSistemaISO, fimDiaSistemaISO, dataHoje } from '@/components/utils/dateUtils';
import { roundToTwoDecimals } from '@/lib/financialUtils';
import { filterPedidosVendaElegiblesKpi } from '@/lib/pedidoVendaEligibility';
import { readHomeKpi } from '@/lib/p38AnotacaoApi';
import { fetchCffpVendasContextForPedidos } from '@/lib/fetchProdutosAtivos';
import { buildCffpVendasContextFromProdutos } from '@/lib/produtoEstoqueCffpFlags';
import { hydratePedidosVendaItensFromSql } from '@/lib/fetchPedidoVendaItens';
import {
  resumoVendasEstoqueCffpPorProduto,
  somarEstoqueCffpNasVendas,
  somarReceitaLojaNasVendas,
} from '@/lib/vendaEstoqueCffp';

const PEDIDO_VENDA = () => base44.entities.PedidoVenda;

function somarVendasHojeSemCffp(pedidos = []) {
  const vendasHoje = filterPedidosVendaElegiblesKpi(pedidos);
  const valorVendasHoje = roundToTwoDecimals(
    vendasHoje.reduce((s, p) => s + (Number(p.valor_total ?? p.total ?? 0) || 0), 0),
  );
  return {
    vendasHoje: vendasHoje.length,
    valorVendasHoje,
    valorVendasCffp: 0,
    resumoVendasCffp: [],
    temCatalogoCffp: false,
  };
}

async function somarVendasHojeComCffp(pedidos = []) {
  const vendasHoje = filterPedidosVendaElegiblesKpi(pedidos);
  if (!vendasHoje.length) {
    return {
      vendasHoje: 0,
      valorVendasHoje: 0,
      valorVendasCffp: 0,
      resumoVendasCffp: [],
      temCatalogoCffp: false,
    };
  }

  const hydrated = await hydratePedidosVendaItensFromSql(base44, vendasHoje);
  const ctx = await fetchCffpVendasContextForPedidos(hydrated).catch(
    () => buildCffpVendasContextFromProdutos([]),
  );

  let valorVendasHoje = somarReceitaLojaNasVendas(hydrated, ctx);
  let valorVendasCffp = somarEstoqueCffpNasVendas(hydrated, ctx);
  const resumoVendasCffp = resumoVendasEstoqueCffpPorProduto(hydrated, ctx);

  const brutoHoje = somarVendasHojeSemCffp(pedidos).valorVendasHoje;
  if (
    vendasHoje.length > 0
    && brutoHoje > 0.009
    && valorVendasHoje < 0.009
    && valorVendasCffp < 0.009
  ) {
    valorVendasHoje = brutoHoje;
  }

  return {
    vendasHoje: vendasHoje.length,
    valorVendasHoje,
    valorVendasCffp,
    resumoVendasCffp,
    temCatalogoCffp: Boolean(ctx?.temCatalogoCffp || ctx?.nomesCffp?.size > 0),
  };
}

async function loadPedidosVendasDoDia(dateKey) {
  return PEDIDO_VENDA().filter({
    created_date: {
      $gte: inicioDiaSistemaISO(dateKey),
      $lte: fimDiaSistemaISO(dateKey),
    },
  });
}

/** Vendas do dia civil (Tabatinga) — totais da loja sem CFFP (itens rateados). */
export async function fetchHomeVendasHoje(dateKey) {
  const key = dateKey || dataHoje();
  const hoje = dataHoje();
  let pedidosHoje = [];

  try {
    pedidosHoje = await loadPedidosVendasDoDia(key);
    const totais = await somarVendasHojeComCffp(pedidosHoje);

    if (key !== hoje) {
      const fromSupabase = await readHomeKpi(key);
      if (fromSupabase) {
        return {
          dateKey: key,
          ...fromSupabase,
          ...totais,
          source: fromSupabase.source || 'anotacao',
        };
      }
    }

    return {
      dateKey: key,
      ...totais,
      source: 'live_cffp',
    };
  } catch (err) {
    console.error('[fetchHomeVendasHoje]', err);
    if (!Array.isArray(pedidosHoje) || !pedidosHoje.length) {
      try {
        pedidosHoje = await loadPedidosVendasDoDia(key);
      } catch {
        pedidosHoje = [];
      }
    }
    return {
      dateKey: key,
      ...somarVendasHojeSemCffp(pedidosHoje),
      source: 'live_fallback',
    };
  }
}

/** Contagem de vendas aguardando pagamento no caixa (aviso opcional na Home). */
export async function fetchPedidosAguardandoCaixaCount() {
  const pedidos = await PEDIDO_VENDA().filter({ status: 'Aguardando Caixa' });
  return Array.isArray(pedidos) ? pedidos.length : 0;
}

/** @deprecated Use fetchHomeVendasHoje — mantido para invalidação legada. */
export async function fetchHomeKpis(dateKey) {
  const [vendas, pedidosPendentes] = await Promise.all([
    fetchHomeVendasHoje(dateKey),
    fetchPedidosAguardandoCaixaCount(),
  ]);
  return { ...vendas, pedidosPendentes };
}
