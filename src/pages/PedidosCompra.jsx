import { useState, useEffect, useMemo, useRef } from 'react';
import { useCompactShell } from '@/hooks/use-breakpoint';
import { MOBILE_LIST_CHROME_OPTIONS, useScrollChromeVisibility } from '@/hooks/useScrollChromeVisibility';
import { cn } from '@/lib/utils';
import { P38ScrollChromeCollapse } from '@/components/layout/P38ScrollChromeCollapse';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { buildBypassAuthPayload } from '@/components/auth/operacaoAuthFlags';
import { enviarPedidoCompraFinanceiroLote } from '@/lib/enviarPedidoCompraFinanceiro';
import { pedidoLiberadoParaLogistica } from '@/lib/aprovarPedidoCompraFinanceiro';
import { gerarNumeroSequencial } from '@/lib/gerarNumeroSequencial';
import {
  evidenciaAprovacaoFinanceiraProcessada,
  calcValorItensPedidoCompra,
  calcValorTotalPedidoCompra,
  getTotalLinhaPedidoCompra,
} from '@/lib/pedidoCompraFinanceiro';

import { hydratePedidosCompraItensFromSql } from '@/lib/fetchPedidoCompraItens';
import { usePedidosCompraGestaoInicialQuery } from '@/hooks/useP38Entities';
import { p38Keys } from '@/lib/p38QueryConfig';
import { calcularPercentuaisLogistica, embarqueRecepcaoDocumentalCompleta, embarqueTemSaldoPendente } from '@/lib/embarqueLogisticaHelpers';
import { getEmbarqueDataRecebimento, recebimentoMatchesFilter } from '@/lib/embarqueRecebimentoDate';
import {
  buildEmbarqueVirtualNecessidade,
  embarqueExcluidoDeNecessidade,
  embarqueNecessidadeTemItensPendentes,
  isNecessidadeRenderizada,
  pedidoDeveExibirCardNecessidade,
  quantidadePendenteNecessidadePedido,
} from '@/lib/pedidoCompraNecessidade';
import { isEmbarqueSaldoPendente } from '@/lib/embarqueTipoSaldoPendente';
import { compareEmbarquesConsulta, enrichEmbarqueParaConsulta, buildConsultaItensPendentes, calcConsultaValorEmbarque, buildGruposConsultaEmbarques } from '@/lib/consultaComprasEmbarques';
import { calcValorEmbarqueCard, calcValorEmbarcadoPedido } from '@/lib/embarqueValorFinanceiro';
import { pedidoNaoConcluido } from '@/lib/comprasEmbarqueCards';
import {
  FILTRO_COMPRAS_ENCOMENDA_DEFAULT,
  passaFiltroEncomendaPedidoCompra,
} from '@/lib/pedidoCompraEncomenda';
import {
  FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT,
  passaFiltroPagamentoAprovadoPedidoCompra,
} from '@/lib/pedidoCompraFiltroPagamentoAprovado';
import { pedidoPassaFiltroCompetencia } from '@/lib/pedidoCompraCompetencia';
import {
  cardEmbarqueMatchStatusFiltro,
  comparePedidosNoMesmoGrupoEmbarque,
  comprasStatusFiltroExplicitos,
  COMPRAS_STATUS_FILTRO_AGUARDANDO_PGTO,
  normalizeComprasStatusFiltroCodigo,
} from '@/lib/comprasEmbarquesPalette';
import {
  comparePedidosPorDataBase,
  metaGrupoDataBasePedidoCompra,
} from '@/lib/pedidoCompraDataBase';
import {
  comparePedidosPorDataAprovacaoFinanceira,
  metaGrupoDataAprovacaoFinanceiraPedidoCompra,
  pedidoPassaFiltroDataAprovacaoFinanceira,
} from '@/lib/pedidoCompraDataAprovacaoFinanceira';
import {
  comparePedidosPorDataPagamento,
  metaGrupoDataPagamentoPedidoCompra,
  pedidoPassaFiltroDataPagamento,
} from '@/lib/pedidoCompraDataPagamento';
import { omitPedidoCompraEspelho } from '@/lib/omitEspelhoPersist';
import ImportadorNotaFiscal from '@/components/compras/ImportadorNotaFiscal';
import FiltrosCompras from '@/components/compras/FiltrosCompras';
import ListaPedidosCompra from '@/components/compras/ListaPedidosCompra';
import ConsultaComprasPedidos from '@/components/compras/ConsultaComprasPedidos';
import StatusPedidoCompraPicker, { statusPedidoCompraExplicitos } from '@/components/compras/StatusPedidoCompraPicker';
import ComprasNovoPedidoFab from '@/components/compras/ComprasNovoPedidoFab';
import { P38TourFab } from '@/components/ui/p38-tour';
import { CONSULTA_EMBARQUES_TOUR, EMBARQUES_LISTA_TOUR } from '@/components/compras/comprasEmbarquesOnboarding';
import ComprasRelatoriosMenu from '@/components/compras/ComprasRelatoriosMenu';
import ComprasOperacoesMenu from '@/components/compras/ComprasOperacoesMenu';
import EnvioFinanceiroLoteDialog from '@/components/compras/EnvioFinanceiroLoteDialog';
import AtualizarPrecosFiltradosDialog from '@/components/compras/AtualizarPrecosFiltradosDialog';
import PedidoCompraLogisticaDialog from '@/components/compras/PedidoCompraLogisticaDialog';
import PedidosCompraOrganizer from '@/components/compras/PedidosCompraOrganizer';
import ComprasListaResumoPopover, {
  ComprasListaResumoConsulta,
  ComprasListaResumoEmbarques,
  ComprasListaResumoSaldo,
} from '@/components/compras/ComprasListaResumoPopover';
import { GlacialTabsList, GlacialTabsTrigger } from '@/components/ui/GlacialTabs';
import { Package, Receipt, ClipboardList } from 'lucide-react';
import {
  COMPRAS_VIEW_TAB_ACTIVE,
  COMPRAS_VIEW_TAB_BTN,
  COMPRAS_VIEW_TAB_GROUP,
  COMPRAS_VIEW_TAB_IDLE,
} from '@/lib/comprasP38Theme';
import {
  buildPurchaseUnitOptions,
  normalizeUnitCode,
  commercialQuantityFromBase,
  normalizeItemToCanonicalFactorOne,
  getItemCompraExibicaoVitrine,
} from '@/lib/productUnits';
import { toLocalDateKey, formatarSoData, dataHoje } from '@/components/utils/dateUtils';
import {
  FILTRO_COMPRAS_SOMENTE_NAO_CONCLUIDOS_DEFAULT,
  FILTRO_COMPRAS_ULTIMOS_30_DIAS_DEFAULT,
  buildComprasGestaoFetchFilters,
  passaFiltroVisibilidadePedidosCompra,
} from '@/lib/filtroVisibilidadePedidosCompra';
import {
  readComprasGestaoFiltrosNav,
  writeComprasGestaoFiltrosNav,
} from '@/lib/comprasGestaoFiltrosNav';
const toLocalDate = (d) => toLocalDateKey(new Date(d));

const etaMatchesFilter = (embarque, modo, dataRef, inicial, final) => {
  if (!modo) return true;

  const etaKey = embarque?.eta ? toLocalDateKey(embarque.eta) : '';
  if (!etaKey) return false;

  if (modo === 'antes') {
    return !dataRef || etaKey <= dataRef;
  }
  if (modo === 'depois') {
    return !dataRef || etaKey >= dataRef;
  }
  if (modo === 'entre') {
    if (!inicial && !final) return true;
    if (inicial && etaKey < inicial) return false;
    if (final && etaKey > final) return false;
    return true;
  }
  if (modo === 'personalizado') {
    if (!inicial && !final) return true;
    if (inicial && etaKey < inicial) return false;
    if (final && etaKey > final) return false;
    return true;
  }
  return true;
};

const STATUS_EMBARQUE_VIRTUAIS = [
  'Rascunho',
  'Aguardando Pagamento',
  'Aprovado',
  'Despachado',
  'Concluído',
  'Pendente',
];

const normalizeStatusFiltro = (status) => [normalizeComprasStatusFiltroCodigo(status)];

const cardMatchesSearch = (card, searchLower, { includeProdutos = false } = {}) => {
  const embarque = card._embarque;
  if (card.numero?.toLowerCase().includes(searchLower)) return true;
  if (card.fornecedor_nome?.toLowerCase().includes(searchLower)) return true;
  if (embarque?.transportadora_nome?.toLowerCase().includes(searchLower)) return true;
  if (includeProdutos && (card.itens || []).some((item) => item.produto_nome?.toLowerCase().includes(searchLower))) {
    return true;
  }
  return false;
};

const passaFiltrosEmbarqueCard = (
  card,
  {
    search,
    statusSel,
    filtroUltimos30Dias,
    filtroSomenteNaoConcluidos,
    tagsSel,
    dataInicial,
    dataFinal,
    etaFiltroModo,
    etaData,
    etaInicial,
    etaFinal,
    recebimentoInicial,
    recebimentoFinal,
    pagamentoInicial,
    pagamentoFinal,
    aprovacaoFinanceiraInicial,
    aprovacaoFinanceiraFinal,
    competenciasSel = [],
    filtroEncomenda = FILTRO_COMPRAS_ENCOMENDA_DEFAULT,
    filtroPagamentoAprovado = FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT,
    skipSearch = false,
    searchIncludeProdutos = false,
    ocultarPendenteSaldo = false,
  },
) => {
  const searchLower = search.toLowerCase();
  const dataPedido = card.data_emissao || (card.created_date ? toLocalDate(card.created_date) : '');
  const statusExplicitos = statusSel.filter((status) => status !== '__nao_concluido__');
  const statusPaiSel = statusExplicitos.filter((s) => !STATUS_EMBARQUE_VIRTUAIS.includes(s));
  const statusEmbSel = statusExplicitos.filter((s) => STATUS_EMBARQUE_VIRTUAIS.includes(s));
  const embarque = card._embarque;

  if (!skipSearch && search && !cardMatchesSearch(card, searchLower, { includeProdutos: searchIncludeProdutos })) {
    return false;
  }

  if (
    ocultarPendenteSaldo
    && cardEmbarqueMatchStatusFiltro(card._display_status, 'Pendente')
  ) {
    return false;
  }

  const ocultarConcluidos = (filtroSomenteNaoConcluidos || statusSel.includes('__nao_concluido__'))
    && statusExplicitos.length === 0;
  if (!passaFiltroVisibilidadePedidosCompra(card, {
    somenteNaoConcluidos: ocultarConcluidos,
    ultimos30Dias: filtroUltimos30Dias,
    getDataPedido: (item) => {
      if (item._display_status === 'Concluído') {
        return getEmbarqueDataRecebimento(item)
          || item.data_emissao
          || (item.created_date ? toLocalDate(item.created_date) : '');
      }
      return item.data_emissao || (item.created_date ? toLocalDate(item.created_date) : '');
    },
    isConcluido: (item) => item._display_status === 'Concluído',
  })) return false;

  if (statusExplicitos.length > 0) {
    const statusPaiExpandido = statusPaiSel.flatMap(normalizeStatusFiltro);
    const statusEmbExpandido = statusEmbSel.flatMap(normalizeStatusFiltro);
    const matchPai = statusPaiExpandido.includes(card.status) || statusPaiExpandido.includes(card._display_status);
    const matchEmbarque = statusEmbExpandido.some((s) => cardEmbarqueMatchStatusFiltro(card._display_status, s));
    if (!matchPai && !matchEmbarque) return false;
  }

  if (tagsSel.length > 0 && !tagsSel.some((t) => (card.tags || []).includes(t))) return false;
  if (dataInicial && (!dataPedido || dataPedido < dataInicial)) return false;
  if (dataFinal && (!dataPedido || dataPedido > dataFinal)) return false;
  if (!pedidoPassaFiltroCompetencia(card, competenciasSel)) return false;
  if (!etaMatchesFilter(embarque, etaFiltroModo, etaData, etaInicial, etaFinal)) return false;
  if (!recebimentoMatchesFilter(card, recebimentoInicial, recebimentoFinal)) return false;
  if (!pedidoPassaFiltroDataPagamento(card, pagamentoInicial, pagamentoFinal)) return false;
  if (!pedidoPassaFiltroDataAprovacaoFinanceira(card, aprovacaoFinanceiraInicial, aprovacaoFinanceiraFinal)) {
    return false;
  }
  if (!passaFiltroEncomendaPedidoCompra(card, filtroEncomenda)) return false;
  if (!passaFiltroPagamentoAprovadoPedidoCompra(card, filtroPagamentoAprovado)) return false;
  return true;
};

const isSemEtaGrupo = (grupo) => {
  const eta = String(grupo?.orderValue || '').split('|')[0];
  return eta === 'sem-eta' || grupo?.key === 'eta_transportadora:sem-dados';
};

const compareGruposPedidosCompra = (a, b, sortOrder, groupBy) => {
  if (groupBy === 'eta_transportadora') {
    const aSem = isSemEtaGrupo(a);
    const bSem = isSemEtaGrupo(b);
    if (aSem !== bSem) return aSem ? -1 : 1;

    const etaA = String(a.orderValue || '').split('|')[0];
    const etaB = String(b.orderValue || '').split('|')[0];

    if (etaA !== 'sem-eta' && etaB !== 'sem-eta') {
      const dateCmp = sortOrder === 'asc'
        ? etaA.localeCompare(etaB, 'pt-BR')
        : etaB.localeCompare(etaA, 'pt-BR');
      if (dateCmp !== 0) return dateCmp;
    }

    return String(a.orderValue).localeCompare(String(b.orderValue), 'pt-BR');
  }

  if (groupBy === 'data_pagamento' || groupBy === 'data_aprovacao_financeira') {
    const aMissing = a.orderValue === 'sem-data';
    const bMissing = b.orderValue === 'sem-data';
    if (aMissing !== bMissing) return aMissing ? -1 : 1;
  }

  if (sortOrder === 'asc') return String(a.orderValue).localeCompare(String(b.orderValue), 'pt-BR');
  return String(b.orderValue).localeCompare(String(a.orderValue), 'pt-BR');
};

function ComprasViewTabsInline({ activeView, onSelect, dataTour, saldoPendenteAlert = false }) {
  const tabs = [
    { id: 'embarques', label: 'Embarques', icon: Package, tour: 'embarques-tabs' },
    { id: 'saldo', label: 'Saldo a embarcar', icon: ClipboardList, tour: 'saldo-tabs', alert: saldoPendenteAlert },
    { id: 'consulta', label: 'Consulta', icon: Receipt, tour: 'consulta-tabs' },
  ];

  return (
    <div className={COMPRAS_VIEW_TAB_GROUP} data-tour={dataTour}>
      {tabs.map(({ id, label, icon: Icon, tour, alert }) => (
        <button
          key={id}
          type="button"
          className={cn(
            COMPRAS_VIEW_TAB_BTN,
            'relative',
            activeView === id ? COMPRAS_VIEW_TAB_ACTIVE : COMPRAS_VIEW_TAB_IDLE,
          )}
          onClick={() => onSelect(id)}
          aria-label={label}
          aria-pressed={activeView === id}
          data-pulse-sensor={`pedidos-compra.tab-${id}`}
          data-tour={activeView === id ? tour : undefined}
        >
          <span className="relative inline-flex">
            <Icon className="h-4 w-4" />
            {alert && id === 'saldo' ? (
              <span
                className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_0_1px_rgba(255,255,255,0.9)] animate-pulse dark:shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                aria-hidden
              />
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function PedidosCompraPage() {
  const isPhone = useCompactShell();
  const { chromeVisible, scrollRef, scrollEl } = useScrollChromeVisibility(isPhone, MOBILE_LIST_CHROME_OPTIONS);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const filtrosNavInicialRef = useRef(null);
  if (filtrosNavInicialRef.current === null) {
    filtrosNavInicialRef.current = readComprasGestaoFiltrosNav();
  }
  const filtrosNavInicial = filtrosNavInicialRef.current;
  const [filtroUltimos30Dias, setFiltroUltimos30Dias] = useState(filtrosNavInicial.filtroUltimos30Dias);
  const [filtroSomenteNaoConcluidos, setFiltroSomenteNaoConcluidos] = useState(filtrosNavInicial.filtroSomenteNaoConcluidos);
  const [filtroEncomenda, setFiltroEncomenda] = useState(filtrosNavInicial.filtroEncomenda);
  const [filtroPagamentoAprovado, setFiltroPagamentoAprovado] = useState(
    filtrosNavInicial.filtroPagamentoAprovado ?? FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT,
  );
  const comprasFetchFilters = useMemo(
    () => buildComprasGestaoFetchFilters({
      somenteNaoConcluidos: filtroSomenteNaoConcluidos,
      ultimos30Dias: filtroUltimos30Dias,
    }),
    [filtroSomenteNaoConcluidos, filtroUltimos30Dias],
  );
  const gestaoQuery = usePedidosCompraGestaoInicialQuery({ fetchFilters: comprasFetchFilters });
  const [pedidos, setPedidos] = useState([]);
  const [embarques, setEmbarques] = useState([]);
  const [produtosMap, setProdutosMap] = useState({});
  const [search, setSearch] = useState(filtrosNavInicial.search);
  const [statusSel, setStatusSel] = useState(filtrosNavInicial.statusSel);
  const [tagsSel, setTagsSel] = useState(filtrosNavInicial.tagsSel);
  const [dataInicial, setDataInicial] = useState(filtrosNavInicial.dataInicial);
  const [dataFinal, setDataFinal] = useState(filtrosNavInicial.dataFinal);
  const [competenciasSel, setCompetenciasSel] = useState(filtrosNavInicial.competenciasSel ?? []);
  const [etaFiltroModo, setEtaFiltroModo] = useState(filtrosNavInicial.etaFiltroModo);
  const [etaData, setEtaData] = useState(filtrosNavInicial.etaData);
  const [etaInicial, setEtaInicial] = useState(filtrosNavInicial.etaInicial);
  const [etaFinal, setEtaFinal] = useState(filtrosNavInicial.etaFinal);
  const [recebimentoInicial, setRecebimentoInicial] = useState(filtrosNavInicial.recebimentoInicial);
  const [recebimentoFinal, setRecebimentoFinal] = useState(filtrosNavInicial.recebimentoFinal);
  const [pagamentoInicial, setPagamentoInicial] = useState(filtrosNavInicial.pagamentoInicial);
  const [pagamentoFinal, setPagamentoFinal] = useState(filtrosNavInicial.pagamentoFinal);
  const [aprovacaoFinanceiraInicial, setAprovacaoFinanceiraInicial] = useState(
    filtrosNavInicial.aprovacaoFinanceiraInicial,
  );
  const [aprovacaoFinanceiraFinal, setAprovacaoFinanceiraFinal] = useState(
    filtrosNavInicial.aprovacaoFinanceiraFinal,
  );
  const [showImportador, setShowImportador] = useState(false);
  const [selecionadosIds, setSelecionadosIds] = useState([]);
  const [enviandoLote, setEnviandoLote] = useState(false);
  const [modoSelecao, setModoSelecao] = useState(false);
  const [showEnvioDialog, setShowEnvioDialog] = useState(false);
  const [formaPagamentoLote, setFormaPagamentoLote] = useState('Parcelado');
  const [dataPrimeiroVencimentoLote, setDataPrimeiroVencimentoLote] = useState('');
  const [groupBy, setGroupBy] = useState(filtrosNavInicial.groupBy);
  const [sortOrder, setSortOrder] = useState(filtrosNavInicial.sortOrder);
  const [activeView, setActiveView] = useState(filtrosNavInicial.activeView);
  const [showAtualizarPrecosFiltrados, setShowAtualizarPrecosFiltrados] = useState(false);
  const [logisticaDialog, setLogisticaDialog] = useState({
    open: false,
    pedidoId: null,
    embarqueId: null,
    abrirInformarEmbarque: true,
  });

  /** Aba Saldo = mesma lista Embarques, filtro fixo Pendente (regra única pós-desmembramento). */
  useEffect(() => {
    writeComprasGestaoFiltrosNav({
      filtroUltimos30Dias,
      filtroSomenteNaoConcluidos,
      filtroEncomenda,
      filtroPagamentoAprovado,
      search,
      statusSel,
      tagsSel,
      dataInicial,
      dataFinal,
      competenciasSel,
      etaFiltroModo,
      etaData,
      etaInicial,
      etaFinal,
      recebimentoInicial,
      recebimentoFinal,
      pagamentoInicial,
      pagamentoFinal,
      aprovacaoFinanceiraInicial,
      aprovacaoFinanceiraFinal,
      groupBy,
      sortOrder,
      activeView,
    });
  }, [
    filtroUltimos30Dias,
    filtroSomenteNaoConcluidos,
    filtroEncomenda,
    filtroPagamentoAprovado,
    search,
    statusSel,
    tagsSel,
    dataInicial,
    dataFinal,
    competenciasSel,
    etaFiltroModo,
    etaData,
    etaInicial,
    etaFinal,
    recebimentoInicial,
    recebimentoFinal,
    pagamentoInicial,
    pagamentoFinal,
    aprovacaoFinanceiraInicial,
    aprovacaoFinanceiraFinal,
    groupBy,
    sortOrder,
    activeView,
  ]);

  const handleSelectView = (view) => {
    setActiveView(view);
    if (view === 'saldo') {
      setStatusSel((prev) => {
        const extras = prev.filter((s) => s === '__nao_concluido__');
        const explicit = comprasStatusFiltroExplicitos(prev).filter((s) => s !== 'Pendente');
        return ['Pendente', ...extras, ...explicit];
      });
      return;
    }
    if (view === 'embarques') {
      setStatusSel((prev) => {
        const flags = prev.filter((s) => s === '__nao_concluido__');
        const explicit = comprasStatusFiltroExplicitos(prev).filter((s) => s !== 'Pendente');
        return [...flags, ...explicit];
      });
    }
  };

  /** Na aba Saldo o chip «Pendente» é implícito — alinha picker e chips ao que a lista mostra. */
  const statusSelUi = useMemo(() => {
    if (activeView !== 'saldo') return statusSel;
    const flags = statusSel.filter((s) => s === '__nao_concluido__');
    const explicit = comprasStatusFiltroExplicitos(statusSel).filter((s) => s !== 'Pendente');
    return ['Pendente', ...flags, ...explicit];
  }, [activeView, statusSel]);

  const gestaoListaPronta = Boolean(gestaoQuery.data && gestaoQuery.data.isListaParcial === false);

  useEffect(() => {
    if (!gestaoListaPronta) return;
    setProdutosMap(gestaoQuery.data.produtosMap ?? {});
    setPedidos(gestaoQuery.data.pedidos ?? []);
    setEmbarques(gestaoQuery.data.embarques ?? []);
  }, [gestaoQuery.data, gestaoListaPronta]);

  /** Só pintar após vitrine/financeiro — evita flash da lista rápida (status/ filtros errados). */
  const loading = !gestaoListaPronta && (gestaoQuery.isLoading || gestaoQuery.isFetching);

  const loadData = async () => {
    await queryClient.invalidateQueries({ queryKey: p38Keys.pedidosCompraGestaoInicial() });
  };

  useEffect(() => {
    if (!gestaoQuery.error) return;
    console.error('Erro ao carregar dados:', gestaoQuery.error);
    toast.error(gestaoQuery.error?.message || 'Erro ao carregar embarques');
  }, [gestaoQuery.error]);

  const handleSave = async (pedidoData) => {
    const sanitizedDataBase = {
      ...pedidoData,
      valor_total: Number(pedidoData.valor_total) || 0,
    };
    const sanitizedData = omitPedidoCompraEspelho(
      (pedidoNaoConcluido(sanitizedDataBase) && Array.isArray(sanitizedDataBase.itens))
        ? { ...sanitizedDataBase, itens: sanitizedDataBase.itens.map((item) => normalizeItemToCanonicalFactorOne(item, 'custo')) }
        : sanitizedDataBase,
    );

    if (sanitizedData.id) {
      await base44.entities.PedidoCompra.update(sanitizedData.id, sanitizedData);
    } else {
      const { id, ...newPedido } = sanitizedData;
      if (!newPedido.numero) {
        newPedido.numero = await gerarNumeroSequencial('PC');
      }
      await base44.entities.PedidoCompra.create(newPedido);
    }
    await loadData();
  };

  const handleDownloadTemplate = () => {
    navigate('/TemplatesCompra');
  };

  const handleOpenPedido = (pedido) => {
    navigate(`/PedidoCompraDetalhe?id=${pedido.id}${pedido._embarque?.id ? `&embarque=${pedido._embarque.id}` : ''}`);
  };

  const handleAbrirLogisticaCard = (pedido) => {
    if (!pedido?.id) return;
    setLogisticaDialog({
      open: true,
      pedidoId: pedido.id,
      embarqueId: pedido._embarque?.id || null,
      abrirInformarEmbarque: true,
    });
  };

  const handleNovoPedido = () => {
    navigate('/PedidoCompraDetalhe?id=novo');
  };

  const handleImportarPedido = () => {
    navigate('/PedidoCompraDetalhe?id=novo&autoImportador=1');
  };

  const handleToggleSelecao = (pedido) => {
    setSelecionadosIds((prev) => prev.includes(pedido.id)
      ? prev.filter((id) => id !== pedido.id)
      : [...prev, pedido.id]);
  };

  const handleToggleModoSelecao = () => {
    setModoSelecao((prev) => !prev);
    setSelecionadosIds([]);
  };

  const handleAbrirEnvioFinanceiroLote = () => {
    if (!selecionadosIds.length) {
      toast.error('Selecione ao menos um pedido');
      return;
    }
    if (!dataPrimeiroVencimentoLote) {
      setDataPrimeiroVencimentoLote(dataHoje());
    }
    setShowEnvioDialog(true);
  };

  const confirmarEnvioFinanceiroLote = async () => {
    if (!selecionadosIds.length) {
      toast.error('Selecione ao menos um pedido');
      return;
    }

    if (!dataPrimeiroVencimentoLote) {
      toast.error('Informe a data de pagamento ou primeiro vencimento');
      return;
    }

    const pedidosPorId = Object.fromEntries(
      pedidos.filter((p) => selecionadosIds.includes(p.id)).map((p) => [p.id, p]),
    );
    const idsUnicos = [...new Set(selecionadosIds)];

    if (!idsUnicos.length) {
      toast.error('Nenhum pedido válido na seleção');
      return;
    }

    setEnviandoLote(true);
    try {
      const user = await base44.auth.me();
      const authData = await buildBypassAuthPayload(() => base44.auth.me());
      const { enviados, erros } = await enviarPedidoCompraFinanceiroLote({
        base44,
        pedidoIds: idsUnicos,
        pedidosPorId,
        user,
        formaPagamento: formaPagamentoLote,
        dataPrimeiroVencimento: dataPrimeiroVencimentoLote,
        authData,
      });

      setSelecionadosIds([]);
      setModoSelecao(false);
      setShowEnvioDialog(false);

      if (enviados.length) {
        toast.success(`${enviados.length} pedido(s) enviados ao financeiro com conta a pagar criada`);
      }
      if (erros.length) {
        toast.error(
          `${erros.length} pedido(s) não enviados`,
          { description: erros.map((e) => `${e.numero}: ${e.mensagem}`).join(' · ') },
        );
      }

      await loadData();
    } catch (error) {
      console.error(error);
      toast.error(error?.message || 'Erro ao enviar pedidos em lote');
    } finally {
      setEnviandoLote(false);
    }
  };

  const todasTags = useMemo(() => {
    const set = new Set();
    pedidos.forEach(p => (p.tags || []).forEach(t => t && set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [pedidos]);

  const filtrosCompras = useMemo(
    () => ({
      search,
      statusSel,
      filtroUltimos30Dias,
      filtroSomenteNaoConcluidos,
      tagsSel,
      dataInicial,
      dataFinal,
      competenciasSel,
      etaFiltroModo,
      etaData,
      etaInicial,
      etaFinal,
      recebimentoInicial,
      recebimentoFinal,
      pagamentoInicial,
      pagamentoFinal,
      aprovacaoFinanceiraInicial,
      aprovacaoFinanceiraFinal,
      filtroEncomenda,
      filtroPagamentoAprovado,
    }),
    [
      search,
      statusSel,
      filtroUltimos30Dias,
      filtroSomenteNaoConcluidos,
      filtroEncomenda,
      filtroPagamentoAprovado,
      tagsSel,
      dataInicial,
      dataFinal,
      competenciasSel,
      etaFiltroModo,
      etaData,
      etaInicial,
      etaFinal,
      recebimentoInicial,
      recebimentoFinal,
      pagamentoInicial,
      pagamentoFinal,
      aprovacaoFinanceiraInicial,
      aprovacaoFinanceiraFinal,
    ],
  );

  const mostrarPendenteNaListaEmbarques = comprasStatusFiltroExplicitos(statusSel).includes('Pendente');

  const filtrosListaEmbarques = useMemo(
    () => ({
      ...filtrosCompras,
      ocultarPendenteSaldo: activeView === 'embarques' && !mostrarPendenteNaListaEmbarques,
    }),
    [filtrosCompras, activeView, mostrarPendenteNaListaEmbarques],
  );

  const filtrados = useMemo(
    () => embarques.filter((card) => passaFiltrosEmbarqueCard(card, filtrosListaEmbarques)),
    [embarques, filtrosListaEmbarques],
  );

  const filtrosSaldoTab = useMemo(
    () => ({
      ...filtrosCompras,
      statusSel: [
        'Pendente',
        ...statusSel.filter((s) => s === '__nao_concluido__'),
      ],
    }),
    [filtrosCompras, statusSel],
  );

  const saldoFiltrados = useMemo(
    () => embarques.filter((card) => passaFiltrosEmbarqueCard(card, filtrosSaldoTab)),
    [embarques, filtrosSaldoTab],
  );

  const saldoPendenteAlert = saldoFiltrados.length > 0;

  const cardsListaAtiva = activeView === 'saldo' ? saldoFiltrados : filtrados;

  const filtradosSemBusca = useMemo(
    () => embarques.filter((card) => passaFiltrosEmbarqueCard(card, { ...filtrosCompras, skipSearch: true })),
    [embarques, filtrosCompras],
  );

  const calcularValorPendentePedido = (pedido) => {
    const embarques = Array.isArray(pedido._embarques) ? pedido._embarques : [];
    if (!embarques.length) return 0;
    return embarques.reduce((acc, embarque) => {
      const card = { ...pedido, _embarque: embarque, _embarques: embarques };
      return acc + calcConsultaValorEmbarque(card, buildConsultaItensPendentes(card, produtosMap));
    }, 0);
  };

  const pedidosPagosPendentes = useMemo(() => {
    return filtrados.filter((pedido) => {
      const aprovadoFinanceiro =
        pedidoLiberadoParaLogistica(pedido) ||
        pedido._display_status === 'Aprovado';
      const ehNecessidade =
        !!pedido._is_necessidade || isEmbarqueSaldoPendente(pedido._embarque);
      const aindaNaoRecebido = pedido._display_status !== 'Concluído';
      const aindaNaoEhAguardandoPagamento = ehNecessidade || ![
        COMPRAS_STATUS_FILTRO_AGUARDANDO_PGTO,
        'Aguardando Aprovação Financeira',
        'Aguardando Liberação Financeira',
        'Aguardando Liberação',
      ].includes(pedido._display_status);
      return aprovadoFinanceiro && aindaNaoRecebido && aindaNaoEhAguardandoPagamento;
    });
  }, [filtrados]);

  const valorTotal = useMemo(() => {
    return cardsListaAtiva.reduce((acc, pedido) => acc + (pedido._display_valor ?? pedido.valor_total ?? 0), 0);
  }, [cardsListaAtiva]);

  const somaFaltaOperacional = useMemo(() => (
    saldoFiltrados.reduce(
      (acc, card) => acc + Number(card._quantidade_pendente ?? 0),
      0,
    )
  ), [saldoFiltrados]);

  const valorPagoNaoEntregue = useMemo(() => {
    return pedidosPagosPendentes.reduce((acc, pedido) => acc + Number(pedido._display_valor || 0), 0);
  }, [pedidosPagosPendentes]);

  const STATUS_VIRTUAL_CONCLUIDOS = ['Recebido OK', 'Concluído'];

  const grupos = useMemo(() => {
    const getGroupMeta = (pedido, embarque) => {
      if (groupBy === 'fornecedor') {
        const fornecedor = pedido.fornecedor_nome?.trim() || 'Sem fornecedor';
        return { key: `fornecedor:${fornecedor}`, label: fornecedor, orderValue: fornecedor.toLowerCase() };
      }

      if (groupBy === 'status') {
        const status = pedido._display_status || pedido.status || 'Sem status';
        return { key: `status:${status}`, label: status, orderValue: status.toLowerCase() };
      }

      if (groupBy === 'data_pagamento') {
        return metaGrupoDataPagamentoPedidoCompra(pedido);
      }

      if (groupBy === 'data_aprovacao_financeira') {
        return metaGrupoDataAprovacaoFinanceiraPedidoCompra(pedido);
      }

      if (groupBy === 'data_pedido') {
        return metaGrupoDataBasePedidoCompra(pedido);
      }

      const eta = embarque?.eta ? toLocalDate(embarque.eta) : 'sem-eta';
      const transportadora = embarque?.transportadora_nome?.trim() || 'Sem transportadora';
      const semDados = eta === 'sem-eta' && transportadora === 'Sem transportadora';
      return {
        key: semDados ? 'eta_transportadora:sem-dados' : `eta_transportadora:${eta}:${transportadora}`,
        label: semDados ? 'Sem ETA / Sem transportadora' : `${eta === 'sem-eta' ? 'Sem ETA' : formatarSoData(eta)} · ${transportadora}`,
        orderValue: `${eta}|${transportadora.toLowerCase()}`,
        groupDate: semDados || eta === 'sem-eta' ? 'Sem ETA' : formatarSoData(eta),
        groupCarrier: semDados ? 'Sem transportadora' : transportadora,
      };
    };

    const map = {};

    cardsListaAtiva.forEach((pedido) => {
      const embarque = pedido._embarque;
      const meta = getGroupMeta(pedido, embarque);

      if (!map[meta.key]) {
        map[meta.key] = {
          key: meta.key,
          label: meta.label,
          orderValue: meta.orderValue,
          groupDate: meta.groupDate ?? null,
          groupCarrier: meta.groupCarrier ?? null,
          pedidos: [],
        };
      }

      map[meta.key].pedidos.push({
        ...pedido,
        _is_virtual_concluido: STATUS_VIRTUAL_CONCLUIDOS.includes(pedido._display_status),
        valor_pendente_entrega: pedido.status === 'Concluído' ? 0 : calcularValorPendentePedido(pedido)
      });
    });

    return Object.values(map)
      .sort((a, b) => compareGruposPedidosCompra(a, b, sortOrder, groupBy))
      .map((grupo) => {
        const pedidosSort = grupo.pedidos.sort((a, b) => {
          if (groupBy === 'data_pagamento') return comparePedidosPorDataPagamento(a, b, sortOrder);
          if (groupBy === 'data_aprovacao_financeira') {
            return comparePedidosPorDataAprovacaoFinanceira(a, b, sortOrder);
          }
          if (groupBy === 'data_pedido') return comparePedidosPorDataBase(a, b, sortOrder);
          return comparePedidosNoMesmoGrupoEmbarque(a, b);
        });

        return {
          key: grupo.key,
          label: grupo.label,
          groupDate: grupo.groupDate,
          groupCarrier: grupo.groupCarrier,
          pedidos: pedidosSort,
          _total_eta: pedidosSort.reduce((acc, p) => acc + (p._display_valor || 0), 0)
        };
      });
  }, [cardsListaAtiva, groupBy, sortOrder, produtosMap]);

  const hasEtaFilter = etaFiltroModo && (
    (['antes', 'depois'].includes(etaFiltroModo) && etaData) ||
    (etaFiltroModo === 'entre' && (etaInicial || etaFinal)) ||
    (etaFiltroModo === 'personalizado' && (etaInicial || etaFinal))
  );
  const hasActiveFilters = search || tagsSel.length > 0 || dataInicial || dataFinal
    || (competenciasSel || []).length > 0 || hasEtaFilter
    || recebimentoInicial || recebimentoFinal || pagamentoInicial || pagamentoFinal
    || aprovacaoFinanceiraInicial || aprovacaoFinanceiraFinal
    || statusPedidoCompraExplicitos(statusSel).length > 0
    || filtroUltimos30Dias !== FILTRO_COMPRAS_ULTIMOS_30_DIAS_DEFAULT
    || filtroSomenteNaoConcluidos !== FILTRO_COMPRAS_SOMENTE_NAO_CONCLUIDOS_DEFAULT
    || filtroEncomenda !== FILTRO_COMPRAS_ENCOMENDA_DEFAULT
    || filtroPagamentoAprovado !== FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT;

  const pedidosConsulta = useMemo(() => {
    let cards = filtrados;

    if (search) {
      const keysVisiveis = new Set(filtrados.map((card) => card._virtual_key));
      const searchLower = search.toLowerCase();
      const extras = filtradosSemBusca.filter(
        (card) => !keysVisiveis.has(card._virtual_key)
          && cardMatchesSearch(card, searchLower, { includeProdutos: true }),
      );
      if (extras.length) cards = [...filtrados, ...extras];
    }

    return cards
      .map((card) => enrichEmbarqueParaConsulta(card, produtosMap))
      .sort((a, b) => compareEmbarquesConsulta(a, b, sortOrder, groupBy));
  }, [filtrados, filtradosSemBusca, search, sortOrder, groupBy, produtosMap]);

  const gruposConsultaRelatorio = useMemo(
    () => buildGruposConsultaEmbarques(pedidosConsulta, groupBy, sortOrder).map((g) => ({
      key: g.key,
      label: g.label,
      groupDate: g.groupDate,
      groupCarrier: g.groupCarrier,
      pedidos: g.cards,
      _total_eta: g.totalConsulta,
    })),
    [pedidosConsulta, groupBy, sortOrder],
  );

  return (
    <>
    <div
      className={cn(
        'w-full min-w-0 max-w-full font-din-1451 bg-background',
        isPhone
          ? 'flex flex-col h-full min-h-0 overflow-hidden'
          : 'flex flex-col h-full min-h-0 overflow-hidden',
      )}
    >
      {isPhone ? (
        <>
          <P38ScrollChromeCollapse visible={chromeVisible} enabled scrollEl={scrollEl} className="shrink-0">
            <div className="space-y-3 px-4">
              {/* Header */}
              <div className="pb-2 mb-0 flex flex-col gap-2">
                <div className="min-w-0">
                  <p className="min-w-0 truncate text-xl font-medium text-foreground font-din-1451">
                    {activeView === 'consulta'
                      ? 'Consulta de compras'
                      : activeView === 'saldo'
                        ? 'Saldo a embarcar'
                        : 'Embarques'}
                  </p>
                </div>
                {activeView === 'embarques' || activeView === 'consulta' || activeView === 'saldo' ? (
                  <div
                    className="flex items-center gap-2 justify-end flex-nowrap max-w-full overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar"
                    data-tour={activeView === 'consulta' ? 'consulta-relatorios' : 'embarques-operacoes'}
                  >
                    <ComprasListaResumoPopover
                      data-tour={activeView === 'consulta' ? 'consulta-header' : 'embarques-header'}
                      label={
                        activeView === 'consulta'
                          ? 'Resumo da consulta'
                          : activeView === 'saldo'
                            ? 'Resumo do saldo a embarcar'
                            : 'Resumo financeiro dos embarques visíveis'
                      }
                    >
                      {activeView === 'consulta' ? (
                        <ComprasListaResumoConsulta count={pedidosConsulta.length} />
                      ) : activeView === 'saldo' ? (
                        <ComprasListaResumoSaldo count={saldoFiltrados.length} valorTotal={valorTotal} />
                      ) : (
                        <ComprasListaResumoEmbarques
                          count={filtrados.length}
                          valorTotal={valorTotal}
                          valorPagoNaoEntregue={valorPagoNaoEntregue}
                        />
                      )}
                    </ComprasListaResumoPopover>
                    <P38TourFab
                      key={activeView}
                      steps={activeView === 'consulta' ? CONSULTA_EMBARQUES_TOUR : EMBARQUES_LISTA_TOUR}
                      label={activeView === 'consulta' ? 'Tour: Consulta de embarques' : 'Tour: Embarques'}
                    />
                    <ComprasRelatoriosMenu
                      pedidos={activeView === 'consulta' ? pedidosConsulta : activeView === 'saldo' ? saldoFiltrados : filtrados}
                      grupos={activeView === 'consulta' ? gruposConsultaRelatorio : grupos}
                      produtosMap={produtosMap}
                      groupBy={groupBy}
                      sortOrder={sortOrder}
                      filtrosDesc={`Busca: ${search || 'todas'} · Status: ${statusSel.join(', ') || 'todos'} · Tags: ${tagsSel.length || 0} · Período: ${dataInicial || '-'} até ${dataFinal || '-'} · ETA: ${etaFiltroModo || 'todos'}${etaFiltroModo === 'antes' || etaFiltroModo === 'depois' ? ` (${etaData || '-'})` : ''}${etaFiltroModo === 'entre' || etaFiltroModo === 'personalizado' ? ` (${etaInicial || '-'} até ${etaFinal || '-'})` : ''}`}
                      kpis={{
                        totalPedidos: cardsListaAtiva.length,
                        totalGeral: valorTotal,
                        totalEmAberto: cardsListaAtiva.filter(p => ['Rascunho', 'Aguardando Aprovação Financeira', 'Aprovado'].includes(p.status)).reduce((acc, p) => acc + Number(p._display_valor || p.valor_total || 0), 0),
                        totalPagoNaoEntregue: valorPagoNaoEntregue,
                        somaFaltaOperacional,
                        totalValorSaldo: activeView === 'saldo' ? valorTotal : undefined,
                      }}
                    />
                    <ComprasOperacoesMenu
                      onImportarPedido={handleImportarPedido}
                      onImportarNF={() => setShowImportador(true)}
                      onDownloadTemplate={handleDownloadTemplate}
                      onEnviarFinanceiroLote={handleAbrirEnvioFinanceiroLote}
                      onToggleModoSelecao={handleToggleModoSelecao}
                      onAtualizarPrecosFiltrados={() => setShowAtualizarPrecosFiltrados(true)}
                      modoSelecao={modoSelecao}
                      quantidadeSelecionados={selecionadosIds.length}
                      enviandoLote={enviandoLote}
                    />
                    <PedidosCompraOrganizer
                      groupBy={groupBy}
                      sortOrder={sortOrder}
                      onGroupByChange={setGroupBy}
                      onSortOrderToggle={() => setSortOrder((prev) => prev === 'asc' ? 'desc' : 'asc')}
                    />
                    <StatusPedidoCompraPicker
                      statusSel={statusSelUi}
                      onStatusSel={setStatusSel}
                      onFiltroSomenteNaoConcluidos={setFiltroSomenteNaoConcluidos}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </P38ScrollChromeCollapse>

          <div
            ref={scrollRef}
            className="flex-1 min-h-0 min-w-0 p38-stage-panel-scroll overflow-x-hidden touch-pan-y px-4 p38-scroll-pad-fab"
          >
            <div
              className="sticky top-0 z-10 -mx-4 border-b border-border/25 bg-background/95 px-4 pb-2 backdrop-blur-sm"
              data-tour={activeView === 'consulta' ? 'consulta-filtros' : 'embarques-filtros'}
            >
              <FiltrosCompras
                mobileLeading={(
                  <ComprasViewTabsInline
                    activeView={activeView}
                    onSelect={handleSelectView}
                    dataTour={activeView === 'consulta' ? 'consulta-tabs' : 'embarques-tabs'}
                    saldoPendenteAlert={saldoPendenteAlert && activeView !== 'saldo'}
                  />
                )}
                search={search} onSearch={setSearch}
                filtroUltimos30Dias={filtroUltimos30Dias} onFiltroUltimos30Dias={setFiltroUltimos30Dias}
                filtroSomenteNaoConcluidos={filtroSomenteNaoConcluidos} onFiltroSomenteNaoConcluidos={setFiltroSomenteNaoConcluidos}
                filtroEncomenda={filtroEncomenda} onFiltroEncomenda={setFiltroEncomenda}
                filtroPagamentoAprovado={filtroPagamentoAprovado}
                onFiltroPagamentoAprovado={setFiltroPagamentoAprovado}
                statusSel={statusSelUi} onStatusSel={setStatusSel}
                todasTags={todasTags} tagsSel={tagsSel} onTagsSel={setTagsSel}
                dataInicial={dataInicial} onDataInicial={setDataInicial}
                dataFinal={dataFinal} onDataFinal={setDataFinal}
                competenciasSel={competenciasSel} onCompetenciasSel={setCompetenciasSel}
                etaFiltroModo={etaFiltroModo} onEtaFiltroModo={setEtaFiltroModo}
                etaData={etaData} onEtaData={setEtaData}
                etaInicial={etaInicial} onEtaInicial={setEtaInicial}
                etaFinal={etaFinal} onEtaFinal={setEtaFinal}
                recebimentoInicial={recebimentoInicial} onRecebimentoInicial={setRecebimentoInicial}
                recebimentoFinal={recebimentoFinal} onRecebimentoFinal={setRecebimentoFinal}
                pagamentoInicial={pagamentoInicial} onPagamentoInicial={setPagamentoInicial}
                pagamentoFinal={pagamentoFinal} onPagamentoFinal={setPagamentoFinal}
                aprovacaoFinanceiraInicial={aprovacaoFinanceiraInicial}
                onAprovacaoFinanceiraInicial={setAprovacaoFinanceiraInicial}
                aprovacaoFinanceiraFinal={aprovacaoFinanceiraFinal}
                onAprovacaoFinanceiraFinal={setAprovacaoFinanceiraFinal}
                hasActiveFilters={hasActiveFilters}
                onLimparFiltros={() => {
                  setSearch('');
                  setStatusSel(filtroComprasStatusSelInicial());
                  setFiltroUltimos30Dias(FILTRO_COMPRAS_ULTIMOS_30_DIAS_DEFAULT);
                  setFiltroSomenteNaoConcluidos(FILTRO_COMPRAS_SOMENTE_NAO_CONCLUIDOS_DEFAULT);
                  setFiltroEncomenda(FILTRO_COMPRAS_ENCOMENDA_DEFAULT);
                  setFiltroPagamentoAprovado(FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT);
                  setTagsSel([]);
                  setDataInicial('');
                  setDataFinal('');
                  setCompetenciasSel([]);
                  setEtaFiltroModo('');
                  setEtaData('');
                  setEtaInicial('');
                  setEtaFinal('');
                  setRecebimentoInicial('');
                  setRecebimentoFinal('');
                  setPagamentoInicial('');
                  setPagamentoFinal('');
                  setAprovacaoFinanceiraInicial('');
                  setAprovacaoFinanceiraFinal('');
                }}
              />
            </div>
            {activeView === 'embarques' || activeView === 'saldo' ? (
              <div data-tour={activeView === 'saldo' ? 'saldo-lista' : 'embarques-lista'}>
                <ListaPedidosCompra
                  grupos={grupos}
                  loading={loading}
                  onEdit={handleOpenPedido}
                  onAbrirLogistica={handleAbrirLogisticaCard}
                  onDelete={loadData}
                  onDuplicated={loadData}
                  selecionadosIds={selecionadosIds}
                  onToggleSelecao={handleToggleSelecao}
                  modoSelecao={modoSelecao}
                />
              </div>
            ) : loading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40" />
              </div>
            ) : (
              <div data-tour="consulta-tabela">
                <ConsultaComprasPedidos
                  pedidosFiltrados={pedidosConsulta}
                  onVerPedido={handleOpenPedido}
                  groupBy={groupBy}
                  sortOrder={sortOrder}
                  contextLabel="Resumo do período"
                  emptyMessage="Nenhum embarque no período selecionado"
                />
              </div>
            )}
          </div>
        </>
      ) : (
        <>
      <div className="shrink-0 space-y-4 px-4 md:px-6 pt-4 md:pt-6">
      {/* Header */}
      <div className="pb-3 mb-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div
          className="space-y-1.5 min-w-0"
          data-tour={activeView === 'consulta' ? 'consulta-header' : 'embarques-header'}
        >
          <p className="text-xl font-medium text-foreground font-din-1451">
            {activeView === 'consulta'
              ? 'Consulta de compras'
              : activeView === 'saldo'
                ? 'Saldo a embarcar'
                : 'Embarques'}
          </p>
          {activeView === 'consulta' ? (
            <p className="text-sm leading-normal text-foreground/85 font-din-1451">
              {pedidosConsulta.length} embarque{pedidosConsulta.length === 1 ? '' : 's'} no período
            </p>
          ) : activeView === 'saldo' ? (
            <p className="text-sm leading-normal text-foreground/85 font-din-1451">
              {saldoFiltrados.length} embarque{saldoFiltrados.length === 1 ? '' : 's'} pendentes · R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          ) : (
            <>
              <p className="text-sm leading-normal text-foreground/85 font-din-1451">{filtrados.length} embarques visíveis · R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              <p className="text-sm leading-normal text-emerald-600 dark:text-emerald-400">Aprovados financeiramente e ainda não recebidos no filtro: R$ {valorPagoNaoEntregue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </>
          )}
        </div>
        {activeView === 'embarques' || activeView === 'consulta' || activeView === 'saldo' ? (
          <div
            className="flex items-center gap-2 flex-wrap justify-end"
            data-tour={activeView === 'consulta' ? 'consulta-relatorios' : 'embarques-operacoes'}
          >
            <P38TourFab
              key={activeView}
              steps={activeView === 'consulta' ? CONSULTA_EMBARQUES_TOUR : EMBARQUES_LISTA_TOUR}
              label={activeView === 'consulta' ? 'Tour: Consulta de embarques' : activeView === 'saldo' ? 'Tour: Saldo a embarcar' : 'Tour: Embarques'}
            />
            <ComprasRelatoriosMenu
              pedidos={activeView === 'consulta' ? pedidosConsulta : activeView === 'saldo' ? saldoFiltrados : filtrados}
              grupos={activeView === 'consulta' ? gruposConsultaRelatorio : grupos}
              produtosMap={produtosMap}
              groupBy={groupBy}
              sortOrder={sortOrder}
              filtrosDesc={`Busca: ${search || 'todas'} · Status: ${statusSel.join(', ') || 'todos'} · Tags: ${tagsSel.length || 0} · Período: ${dataInicial || '-'} até ${dataFinal || '-'} · ETA: ${etaFiltroModo || 'todos'}${etaFiltroModo === 'antes' || etaFiltroModo === 'depois' ? ` (${etaData || '-'})` : ''}${etaFiltroModo === 'entre' || etaFiltroModo === 'personalizado' ? ` (${etaInicial || '-'} até ${etaFinal || '-'})` : ''}`}
              kpis={{
                totalPedidos: cardsListaAtiva.length,
                totalGeral: valorTotal,
                totalEmAberto: cardsListaAtiva.filter(p => ['Rascunho', 'Aguardando Aprovação Financeira', 'Aprovado'].includes(p.status)).reduce((acc, p) => acc + Number(p._display_valor || p.valor_total || 0), 0),
                totalPagoNaoEntregue: valorPagoNaoEntregue,
                somaFaltaOperacional,
                totalValorSaldo: activeView === 'saldo' ? valorTotal : undefined,
              }}
            />
            <ComprasOperacoesMenu
              onImportarPedido={handleImportarPedido}
              onImportarNF={() => setShowImportador(true)}
              onDownloadTemplate={handleDownloadTemplate}
              onEnviarFinanceiroLote={handleAbrirEnvioFinanceiroLote}
              onToggleModoSelecao={handleToggleModoSelecao}
              onAtualizarPrecosFiltrados={() => setShowAtualizarPrecosFiltrados(true)}
              modoSelecao={modoSelecao}
              quantidadeSelecionados={selecionadosIds.length}
              enviandoLote={enviandoLote}
            />
            <PedidosCompraOrganizer
              groupBy={groupBy}
              sortOrder={sortOrder}
              onGroupByChange={setGroupBy}
              onSortOrderToggle={() => setSortOrder((prev) => prev === 'asc' ? 'desc' : 'asc')}
            />
            <StatusPedidoCompraPicker
              statusSel={statusSelUi}
              onStatusSel={setStatusSel}
              onFiltroSomenteNaoConcluidos={setFiltroSomenteNaoConcluidos}
            />
          </div>
        ) : null}
      </div>

      <div data-tour={activeView === 'consulta' ? 'consulta-tabs' : 'embarques-tabs'}>
      <GlacialTabsList
        className="w-full"
        scrollable
      >
        <GlacialTabsTrigger value="embarques" activeValue={activeView} onSelect={handleSelectView} label="Embarques" icon={Package} pulseSensor="pedidos-compra.tab-embarques" />
        <GlacialTabsTrigger
          value="saldo"
          activeValue={activeView}
          onSelect={handleSelectView}
          label="Saldo a embarcar"
          icon={ClipboardList}
          pulseSensor="pedidos-compra.tab-saldo"
          alertDot={saldoPendenteAlert && activeView !== 'saldo'}
        />
        <GlacialTabsTrigger value="consulta" activeValue={activeView} onSelect={handleSelectView} label="Consulta" icon={Receipt} pulseSensor="pedidos-compra.tab-consulta" />
      </GlacialTabsList>
      </div>

      <div data-tour={activeView === 'consulta' ? 'consulta-filtros' : 'embarques-filtros'}>
      <FiltrosCompras
        search={search} onSearch={setSearch}
        filtroUltimos30Dias={filtroUltimos30Dias} onFiltroUltimos30Dias={setFiltroUltimos30Dias}
        filtroSomenteNaoConcluidos={filtroSomenteNaoConcluidos} onFiltroSomenteNaoConcluidos={setFiltroSomenteNaoConcluidos}
        filtroEncomenda={filtroEncomenda} onFiltroEncomenda={setFiltroEncomenda}
        filtroPagamentoAprovado={filtroPagamentoAprovado}
        onFiltroPagamentoAprovado={setFiltroPagamentoAprovado}
        statusSel={statusSelUi} onStatusSel={setStatusSel}
        todasTags={todasTags} tagsSel={tagsSel} onTagsSel={setTagsSel}
        dataInicial={dataInicial} onDataInicial={setDataInicial}
        dataFinal={dataFinal} onDataFinal={setDataFinal}
        competenciasSel={competenciasSel} onCompetenciasSel={setCompetenciasSel}
        etaFiltroModo={etaFiltroModo} onEtaFiltroModo={setEtaFiltroModo}
        etaData={etaData} onEtaData={setEtaData}
        etaInicial={etaInicial} onEtaInicial={setEtaInicial}
        etaFinal={etaFinal} onEtaFinal={setEtaFinal}
        recebimentoInicial={recebimentoInicial} onRecebimentoInicial={setRecebimentoInicial}
        recebimentoFinal={recebimentoFinal} onRecebimentoFinal={setRecebimentoFinal}
        pagamentoInicial={pagamentoInicial} onPagamentoInicial={setPagamentoInicial}
        pagamentoFinal={pagamentoFinal} onPagamentoFinal={setPagamentoFinal}
        aprovacaoFinanceiraInicial={aprovacaoFinanceiraInicial}
        onAprovacaoFinanceiraInicial={setAprovacaoFinanceiraInicial}
        aprovacaoFinanceiraFinal={aprovacaoFinanceiraFinal}
        onAprovacaoFinanceiraFinal={setAprovacaoFinanceiraFinal}
        hasActiveFilters={hasActiveFilters}
        onLimparFiltros={() => {
          setSearch('');
          setStatusSel(filtroComprasStatusSelInicial());
          setFiltroUltimos30Dias(FILTRO_COMPRAS_ULTIMOS_30_DIAS_DEFAULT);
          setFiltroSomenteNaoConcluidos(FILTRO_COMPRAS_SOMENTE_NAO_CONCLUIDOS_DEFAULT);
          setFiltroEncomenda(FILTRO_COMPRAS_ENCOMENDA_DEFAULT);
          setFiltroPagamentoAprovado(FILTRO_COMPRAS_PAGAMENTO_APROV_DEFAULT);
          setTagsSel([]);
          setDataInicial('');
          setDataFinal('');
          setCompetenciasSel([]);
          setEtaFiltroModo('');
          setEtaData('');
          setEtaInicial('');
          setEtaFinal('');
          setRecebimentoInicial('');
          setRecebimentoFinal('');
          setPagamentoInicial('');
          setPagamentoFinal('');
          setAprovacaoFinanceiraInicial('');
          setAprovacaoFinanceiraFinal('');
        }}
      />
      </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain px-4 md:px-6 pb-4 md:pb-6">
      {activeView === 'embarques' || activeView === 'saldo' ? (
        <div data-tour={activeView === 'saldo' ? 'saldo-lista' : 'embarques-lista'}>
        <ListaPedidosCompra
          grupos={grupos}
          loading={loading}
          onEdit={handleOpenPedido}
          onAbrirLogistica={handleAbrirLogisticaCard}
          onDelete={loadData}
          onDuplicated={loadData}
          selecionadosIds={selecionadosIds}
          onToggleSelecao={handleToggleSelecao}
          modoSelecao={modoSelecao}
        />
        </div>
      ) : loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-border/40" />
        </div>
      ) : (
        <div data-tour="consulta-tabela">
        <ConsultaComprasPedidos
          pedidosFiltrados={pedidosConsulta}
          onVerPedido={handleOpenPedido}
          groupBy={groupBy}
          sortOrder={sortOrder}
          contextLabel="Resumo do período"
          emptyMessage="Nenhum embarque no período selecionado"
        />
        </div>
      )}
      </div>
        </>
      )}
    </div>

      <ImportadorNotaFiscal 
        isOpen={showImportador}
        onClose={() => setShowImportador(false)}
        onSuccess={loadData}
      />

      <ComprasNovoPedidoFab onNovopedido={handleNovoPedido} dataTour="embarques-novo-pedido" />

      <EnvioFinanceiroLoteDialog
        open={showEnvioDialog}
        onOpenChange={setShowEnvioDialog}
        formaPagamento={formaPagamentoLote}
        onFormaPagamentoChange={setFormaPagamentoLote}
        dataPrimeiroVencimento={dataPrimeiroVencimentoLote}
        onDataPrimeiroVencimentoChange={setDataPrimeiroVencimentoLote}
        quantidadeSelecionados={selecionadosIds.length}
        onConfirm={confirmarEnvioFinanceiroLote}
        loading={enviandoLote}
      />

      <AtualizarPrecosFiltradosDialog
        isOpen={showAtualizarPrecosFiltrados}
        onClose={(updated) => {
          setShowAtualizarPrecosFiltrados(false);
          if (updated) loadData();
        }}
        pedidosFiltrados={pedidosConsulta}
      />

      <PedidoCompraLogisticaDialog
        open={logisticaDialog.open}
        onOpenChange={(open) => {
          if (!open) {
            setLogisticaDialog((prev) => ({ ...prev, open: false }));
            return;
          }
          setLogisticaDialog((prev) => ({ ...prev, open: true }));
        }}
        pedidoId={logisticaDialog.pedidoId}
        embarqueContextoId={logisticaDialog.embarqueId}
        abrirInformarEmbarque={logisticaDialog.abrirInformarEmbarque}
        produtosMap={produtosMap}
        onPedidoAtualizado={() => loadData()}
      />

    </>
  );
}