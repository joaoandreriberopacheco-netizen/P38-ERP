import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { format, subDays } from 'date-fns';
import { roundToTwoDecimals } from '@/lib/financialUtils';
import { dateRangeFinanceiroCurto, diaBalanceteFromFiltros } from '@/lib/periodoFinanceiro';
import {
  fetchLancamentosFinanceirosPeriodo,
  fetchLancamentosProgramadosFluxo,
  fetchMovimentosCaixaPeriodo,
  intervaloFetchFluxoPadrao,
  intervaloProgramadasFluxo,
  mergeLancamentosFluxo,
} from '@/lib/fetchLancamentosFinanceirosFluxo';
import {
  calcularKpisFluxoPeriodo,
  calcularSaldosAposDataCorte,
  calcularSaldosTodasContas,
  contaUsaRegraCaixaPDV,
  getDataMovimentoCaixa,
  getSaldoExibicaoConta,
  lancamentoPertenceContasSelecionadas,
} from '@/lib/saldoContaFinanceira';
import { reconciliarSaldoCaixaPDVSemTurnoAberto, backfillLancamentosMovimentosCaixaPDV } from '@/lib/contaDestinoCaixaPDV';
import { sincronizarSaldosContasFinanceiras } from '@/lib/sincronizarSaldoContasFinanceiras';
import { montarGruposFluxoCaixa, prepararGruposFluxoComSaldoAcumulado } from '@/lib/gruposMovimentacaoConta';
import {
  aplicarRecorteSessaoEmLocalStorage,
  calcularSaldoCarteiraComRecorte,
  passaVisibilidadeRecorteFluxo,
} from '@/lib/extratoRecorteSaldo';
import {
  getDataAncoraFluxoKey,
  isLancamentoCancelado,
  isLancamentoRealizadoFluxo,
} from '@/lib/lancamentoFinanceiroStatus';
import { dataHoje, formatarSoData, toLocalDateKey } from '@/components/utils/dateUtils';
import { Plus, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Printer } from 'lucide-react';
import FluxoCaixaPrintDialog from './FluxoCaixaPrintDialog';
import CorteDiarioDialog from './corte-diario/CorteDiarioDialog';
import { gerarExtratoFluxoCaixa } from '@/functions/gerarExtratoFluxoCaixa';
import NovoLancamentoDialog from './NovoLancamentoDialog';
import LancamentoDetalheDialog from './LancamentoDetalheDialog';
import FiltrosFluxoCaixa, { PERIODO_LABELS } from './fluxo/FiltrosFluxoCaixa';
import FinanceiroPillTabs from './fluxo/FinanceiroPillTabs';
import FinanceiroAbaIconTabs from './fluxo/FinanceiroAbaIconTabs';
import FinanceiroListaMeta, { FinanceiroSummaryChip } from './fluxo/FinanceiroListaMeta';
import KpiFluxoBar from './fluxo/KpiFluxoBar';
import ContasSaldoPicker from './fluxo/ContasSaldoPicker';
import ListaLancamentos from './fluxo/ListaLancamentos';
import { formatFinanceiroGrupoLabel } from './fluxo/FinanceiroListaShared';
import {
  FLUXO_EXTRATO_MOBILE_V8,
  P38_FINANCEIRO_FILTROS_BAR,
} from './fluxo/financeiroP38';
import FluxoExtratoMobileShell from './fluxo/FluxoExtratoMobileShell';
import {
  GestaoContasEmbedded,
  GestaoContasKpis,
  GestaoContasPane,
} from './GestaoContasFinanceiras';
import P38ModuleLoadingOverlay from '@/components/ui/P38ModuleLoadingOverlay';
import ConciliacaoBancaria from './ConciliacaoBancaria';
import PagamentoLoteDialog from './PagamentoLoteDialog';
import FluxoToggleProgramadas from './fluxo/FluxoToggleProgramadas';
import TipoFiltroBar from './fluxo/TipoFiltroBar';
import { FinanceiroToolbarIcon } from './fluxo/FinanceiroToolbarIcon';
import { TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/components/utils';
import { P38_PAGE_TITLE } from '@/lib/p38FormTypography';
import { passaFiltroTiposLancamento, filtrarGruposPorTipo } from '@/lib/filtroTipoFinanceiro';
import {
  DIRECAO_FLUXO_TODAS,
  filtrarGruposPorDirecao,
  labelDirecaoFluxoSelecionada,
} from '@/lib/filtroDirecaoFluxoCaixa';
import usePagamentoLoteFluxo from './fluxo/usePagamentoLoteFluxo';
import { CONCILIACAO_LOTE_TAMANHO } from '@/lib/conciliacaoEmLote';
import { EXIBIR_UI_CONCILIACAO_FINANCEIRO } from '@/lib/financeiroConciliacaoUiFlags';
import { consumirArquivoLancamentoTorreDoBridge, temFluxoLancamentoTorreAtivo, concluirFluxoTorreCompartilhamento } from '@/lib/torreLancamentoBridge';
import { uploadAnexoParaLancamentoFinanceiro } from '@/lib/uploadAnexoReferencia';
import { useCompactShell } from '@/hooks/use-breakpoint';
import { MOBILE_LIST_CHROME_OPTIONS, useScrollChromeVisibility } from '@/hooks/useScrollChromeVisibility';
import { P38ScrollChromeCollapse } from '@/components/layout/P38ScrollChromeCollapse';
import {
  calcularKpisProgramadas,
  calcularSaldoPrevisto,
  contarItensGrupos,
  filtrarProgramadasFluxo,
  mesclarProgramadasNosGrupos,
} from '@/lib/fluxoUnificado';
import { lerPreferenciasFluxoUnificado, gravarPreferenciasFluxoUnificado } from '@/lib/fluxoUnificadoPreferencias';
import {
  gravarPreferenciasSaldoContas,
  lerPreferenciasSaldoContas,
  migrarPreferenciasSaldoLegadoFluxo,
  sanitizarPreferenciasSaldoContas,
} from '@/lib/preferenciasSaldoContas';
import {
  contasSelPadraoGestaoCaixas,
  gravarPreferenciasCaixasContas,
  lerPreferenciasCaixasContas,
} from '@/lib/preferenciasCaixasContas';
import { consolidarTransferenciasListaFluxo } from '@/lib/gruposMovimentacaoConta';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DATA_CORTE_HISTORICO_PADRAO,
  contasIdsFiltroFluxoPadrao,
  contasOpcoesSeletorContasFinanceiro,
  contasSelEfetivoFluxo,
  contasSelEquivaleFiltroFluxoPadrao,
  contasSelModoTodasContas,
  gravarPreferenciasCorteHistorico,
  isContaOcultaSaldoPadrao,
  isContaTransicao,
  lerPreferenciasCorteHistorico,
  passaFiltroCorteHistorico,
} from '@/lib/filtroDataFinanceiro';
import {
  lancamentoPassaBuscaFluxo,
  contasMatchBuscaFluxo,
  contasSelEfetivasFluxo,
  contasVisiveisFluxo,
  idsFiltroContasFluxo,
} from '@/lib/buscaFluxoCaixa';

/** Só Contas e Fluxo — Folha, Budgets e Planejamento têm páginas próprias no menu. */
const ABAS_FINANCEIRO = [
  { value: 'caixas', label: 'Caixas e Bancos', shortLabel: 'Contas' },
  { value: 'fluxo', label: 'Fluxo de Caixa', shortLabel: 'Fluxo' },
];

const ABA_LEGACY_PAGE = {
  folha: 'FolhaPrevisao',
  budgets: 'Budgets',
  planejamento: 'PlanejamentoFinanceiro',
  agefin: 'PlanejamentoFinanceiro',
};

const ABAS_URL_VALIDAS = new Set(['caixas', 'fluxo']);
function parseDateKey(dateKey) {
  return new Date(`${dateKey}T12:00:00-05:00`);
}

const dateRange = dateRangeFinanceiroCurto;

const FAB_ITEMS = [
  { tipo: 'Receita', icon: ArrowDownLeft, label: 'Receita' },
  { tipo: 'Despesa', icon: ArrowUpRight, label: 'Despesa' },
  { tipo: 'Transferência', icon: ArrowRightLeft, label: 'Transf.' },
];

function abaFinanceiroInicial() {
  if (typeof window === 'undefined') return 'fluxo';
  const abaUrl = new URLSearchParams(window.location.search).get('aba');
  if (abaUrl && ABAS_URL_VALIDAS.has(abaUrl)) return abaUrl;
  return 'fluxo';
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ExecucaoOrcamentaria() {
  const navigate = useNavigate();
  const location = useLocation();
  const [lancs, setLancs] = useState([]);
  const [movimentos, setMovimentos] = useState([]);
  /** Base completa para saldo da carteira (período filtrado não basta). */
  const [lancsSaldo, setLancsSaldo] = useState([]);
  const [movsSaldo, setMovsSaldo] = useState([]);
  const [contas, setContas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [periodo, setPeriodo] = useState('tudo');
  const [cs, setCs] = useState('');
  const [ce, setCe] = useState('');
  const [contasSel, setContasSel] = useState([]);
  const [contasSaldoSel, setContasSaldoSel] = useState([]);
  /** Aba Caixas: Geral, BB e PagBank por defeito (sem Caixa PDV; independente do Fluxo). */
  const [contasSelCaixas, setContasSelCaixas] = useState([]);
  const [tiposSel, setTiposSel] = useState([]);
  const [statusSel, setStatusSel] = useState([]);
  const [pendentes, setPendentes] = useState(false);
  const [cmvOnly, setCmvOnly] = useState(false);
  const [direcaoFluxo, setDirecaoFluxo] = useState(DIRECAO_FLUXO_TODAS);
  const [fabOpen, setFabOpen] = useState(false);
  const [novoTipo, setNovoTipo] = useState('Despesa');
  const [detalhe, setDetalhe] = useState(null);
  const [editando, setEditando] = useState(null);
  const [conciliacaoConta, setConciliacaoConta] = useState(null);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [showCorteDiario, setShowCorteDiario] = useState(false);
  const [printFilterState, setPrintFilterState] = useState({
    periodo: 'hoje',
    customStart: '',
    customEnd: '',
    contasSel: [],
  });
  const [corteDiarioInitial, setCorteDiarioInitial] = useState(null);
  const [aba, setAba] = useState(abaFinanceiroInicial);
  const [mostrarProgramadas, setMostrarProgramadas] = useState(
    () => lerPreferenciasFluxoUnificado().mostrarProgramadas,
  );
  const [showNovoFluxo, setShowNovoFluxo] = useState(false);
  const [origemTorre, setOrigemTorre] = useState(() => temFluxoLancamentoTorreAtivo());
  const [ordemLancamentos, setOrdemLancamentos] = useState('desc');
  const [urlDescricao, setUrlDescricao] = useState('');
  const [urlValor, setUrlValor] = useState('');
  const [urlReferenciaId, setUrlReferenciaId] = useState('');
  const [urlReferenciaTipo, setUrlReferenciaTipo] = useState('');
  const [mostrarHistoricoAnterior, setMostrarHistoricoAnterior] = useState(
    () => lerPreferenciasCorteHistorico().mostrarHistoricoAnterior,
  );
  const [dataCorteHistorico, setDataCorteHistorico] = useState(
    () => lerPreferenciasCorteHistorico().dataCorte || DATA_CORTE_HISTORICO_PADRAO,
  );

  const atualizarCorteHistorico = useCallback((mostrar, dataCorte) => {
    setMostrarHistoricoAnterior(mostrar);
    setDataCorteHistorico(dataCorte);
    gravarPreferenciasCorteHistorico(mostrar, dataCorte);
  }, []);

  /** Carteira (ícone) e filtro de movimentos partilham o mesmo estado. */
  const atualizarSelecaoContasFluxo = useCallback((ids) => {
    setContasSel(ids);
    setContasSaldoSel(ids);
    gravarPreferenciasSaldoContas(ids);
  }, []);

  const atualizarSelecaoContasSaldo = useCallback((ids) => {
    setContasSaldoSel(ids);
    gravarPreferenciasSaldoContas(ids);
  }, []);

  const atualizarSelecaoContasCaixas = useCallback((ids) => {
    setContasSelCaixas(ids);
    gravarPreferenciasCaixasContas(ids);
  }, []);

  const { s: ds, e: de } = useMemo(() => dateRange(periodo, cs, ce), [periodo, cs, ce]);

  const isCompactShell = useCompactShell();
  const fluxoExtratoMobile = isCompactShell && aba === 'fluxo' && FLUXO_EXTRATO_MOBILE_V8;
  const contasExtratoMobile = isCompactShell && aba === 'caixas' && FLUXO_EXTRATO_MOBILE_V8;
  const financeiroMobileV8 = fluxoExtratoMobile || contasExtratoMobile;
  const [fluxoExtratoSearchVisible, setFluxoExtratoSearchVisible] = useState(false);
  const [fluxoExtratoFiltrosOpen, setFluxoExtratoFiltrosOpen] = useState(false);
  /** Sempre true nesta rota — Layout usa overflow-hidden no desktop (DESKTOP_FULL_HEIGHT_PAGES). */
  const usesStageScroll = true;
  const headerChromeCollapse = isCompactShell && !financeiroMobileV8;
  const { chromeVisible, scrollRef, scrollEl } = useScrollChromeVisibility(
    headerChromeCollapse,
    MOBILE_LIST_CHROME_OPTIONS,
  );

  useEffect(() => {
    if (!isCompactShell || !scrollEl) return;
    scrollEl.scrollTop = 0;
  }, [aba, isCompactShell, scrollEl]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const abaParam = params.get('aba');
    const legacyPage = abaParam ? ABA_LEGACY_PAGE[abaParam] : null;
    if (legacyPage) {
      params.delete('aba');
      const qs = params.toString();
      navigate(`${createPageUrl(legacyPage)}${qs ? `?${qs}` : ''}`, { replace: true });
      return;
    }
    if (abaParam && ABAS_URL_VALIDAS.has(abaParam)) {
      setAba(abaParam);
    }
  }, [location.search, navigate]);

  useEffect(() => {
    // Ler params de URL e abrir dialog ou seletor de tipo (atalho PWA ?novo=1)
    const params = new URLSearchParams(window.location.search);
    const desc = params.get('descricao');
    const valor = params.get('valor');
    const refId = params.get('referencia_id');
    const refTipo = params.get('referencia_tipo');
    const tipo = params.get('tipo');
    const novoAtalho = params.get('novo');

    if (novoAtalho === '1' || novoAtalho === 'true') {
      if (params.get('torre_anexo') === '1' || temFluxoLancamentoTorreAtivo()) {
        setOrigemTorre(true);
      }
      // Atalho PWA (?novo=1): ir para fluxo e abrir picker Receita/Despesa/Transferência
      setAba('fluxo');
      if (tipo && FAB_ITEMS.some((item) => item.tipo === tipo)) {
        setNovoTipo(tipo);
        setShowNovoFluxo(true);
      } else {
        setFabOpen(true);
      }
    } else if (desc) {
      setUrlDescricao(desc);
      setShowNovoFluxo(true);
    }

    if (valor) setUrlValor(valor);
    if (refId) setUrlReferenciaId(refId);
    if (refTipo) setUrlReferenciaTipo(refTipo);
    if (tipo && novoAtalho !== '1' && novoAtalho !== 'true') setNovoTipo(tipo);

    const abaManter = params.get('aba');
    const qsLimpo = new URLSearchParams();
    if (abaManter && ABAS_URL_VALIDAS.has(abaManter)) {
      qsLimpo.set('aba', abaManter);
    }
    const path = window.location.pathname;
    const suffix = qsLimpo.toString() ? `?${qsLimpo.toString()}` : '';
    window.history.replaceState(window.history.state, '', `${path}${suffix}`);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cts = await base44.entities.ContasFinanceiras.list();
        if (cancelled) return;
        setContas(cts);
        aplicarRecorteSessaoEmLocalStorage(cts);
        const ativas = cts.filter((c) => c.ativo !== false);
        const brutos = migrarPreferenciasSaldoLegadoFluxo(lerPreferenciasSaldoContas(), ativas);
        const restaurar = sanitizarPreferenciasSaldoContas(brutos, ativas);
        setContasSel(restaurar);
        setContasSaldoSel(restaurar);
        const prefsCaixas = lerPreferenciasCaixasContas(ativas).filter((id) => ativas.some((c) => c.id === id));
        const padraoCaixas = contasSelPadraoGestaoCaixas(ativas);
        setContasSelCaixas(prefsCaixas.length ? prefsCaixas : padraoCaixas);
        if (!prefsCaixas.length && padraoCaixas.length) {
          gravarPreferenciasCaixasContas(padraoCaixas);
        }
      } catch (error) {
        console.error('[Fluxo de Caixa] Erro ao carregar contas:', error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const carregarBaseSaldos = useCallback(async () => {
    const [lancsFull, movsFull] = await Promise.all([
      base44.entities.LancamentoFinanceiro.list(),
      base44.entities.MovimentosCaixa.list(),
    ]);
    return { lancsFull, movsFull };
  }, []);

  const carregarDadosPeriodo = useCallback(async ({ ds: dsParam, de: deParam, corteHistorico } = {}) => {
    const { dataInicio, dataFim } = intervaloFetchFluxoPadrao(dsParam, deParam);
    const progIntervalo = intervaloProgramadasFluxo(corteHistorico ?? dataCorteHistorico);

    const [realizados, programados, movs] = await Promise.all([
      fetchLancamentosFinanceirosPeriodo({ dataInicio, dataFim }),
      fetchLancamentosProgramadosFluxo(progIntervalo),
      fetchMovimentosCaixaPeriodo({ dataInicio, dataFim }),
    ]);

    return {
      lancs: mergeLancamentosFluxo(realizados, programados),
      movimentos: movs,
    };
  }, [dataCorteHistorico]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      carregarDadosPeriodo({ ds, de, corteHistorico: dataCorteHistorico }),
      carregarBaseSaldos(),
    ])
      .then(([{ lancs: ls, movimentos: movs }, { lancsFull, movsFull }]) => {
        if (!cancelled) {
          setLancs(ls);
          setMovimentos(movs);
          setLancsSaldo(lancsFull);
          setMovsSaldo(movsFull);
        }
      })
      .catch((error) => {
        console.error('[Fluxo de Caixa] Erro ao carregar período:', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ds, de, dataCorteHistorico, carregarDadosPeriodo, carregarBaseSaldos]);

  useEffect(() => {
    if (!showNovoFluxo) return;
    setFabOpen(false);
  }, [showNovoFluxo]);

  const syncCaixaPDVMaintenance = async (cts, movs, lancamentosIniciais) => {
    let lancamentos = lancamentosIniciais;
    let changed = false;
    const pdvContas = cts.filter((c) => contaUsaRegraCaixaPDV(c));

    const backfill = await backfillLancamentosMovimentosCaixaPDV(base44, cts);
    if (backfill) {
      changed = true;
      lancamentos = await base44.entities.LancamentoFinanceiro.list('-data_vencimento');
    }

    for (const conta of pdvContas) {
      const reconciliou = await reconciliarSaldoCaixaPDVSemTurnoAberto(
        base44,
        conta,
        cts,
        lancamentos,
        movs,
      );
      if (reconciliou) {
        changed = true;
        lancamentos = await base44.entities.LancamentoFinanceiro.list('-data_vencimento');
      }
    }

    if (changed) {
      setLancs(lancamentos);
    }
  };

  const loadContasEManutencao = async () => {
    setLoading(true);
    try {
      const cts = await base44.entities.ContasFinanceiras.list();
      setContas(cts);

      const { lancs: ls, movimentos: movs } = await carregarDadosPeriodo({
        ds,
        de,
        corteHistorico: dataCorteHistorico,
      });
      setLancs(ls);
      setMovimentos(movs);

      await syncCaixaPDVMaintenance(cts, movs, ls);
      const refreshed = await carregarDadosPeriodo({
        ds,
        de,
        corteHistorico: dataCorteHistorico,
      });
      const contaIds = cts.filter((c) => c.ativo !== false).map((c) => c.id);
      const [lancsCompletos, movsCompletos] = await Promise.all([
        base44.entities.LancamentoFinanceiro.list(),
        base44.entities.MovimentosCaixa.list(),
      ]);
      await sincronizarSaldosContasFinanceiras(base44, {
        contas: cts,
        lancamentos: lancsCompletos,
        movimentos: movsCompletos,
        contaIds,
      });
      const cts2 = await base44.entities.ContasFinanceiras.list();
      setLancs(refreshed.lancs);
      setMovimentos(refreshed.movimentos);
      setLancsSaldo(lancsCompletos);
      setMovsSaldo(movsCompletos);
      setContas(cts2);
      return { cts: cts2, ls: refreshed.lancs, movs: refreshed.movimentos };
    } catch (error) {
      console.error('[Fluxo de Caixa] Erro ao recarregar:', error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const load = async () => loadContasEManutencao();

  /** Recarrega lista do período sem bloquear a UI com manutenção pesada de saldos. */
  const recarregarAposSalvar = useCallback(async () => {
    try {
      const [{ lancs: ls, movimentos: movs }, { lancsFull, movsFull }] = await Promise.all([
        carregarDadosPeriodo({ ds, de, corteHistorico: dataCorteHistorico }),
        carregarBaseSaldos(),
      ]);
      setLancs(ls);
      setMovimentos(movs);
      setLancsSaldo(lancsFull);
      setMovsSaldo(movsFull);
      void (async () => {
        try {
          const cts = await base44.entities.ContasFinanceiras.list();
          const contaIds = cts.filter((c) => c.ativo !== false).map((c) => c.id);
          await sincronizarSaldosContasFinanceiras(base44, {
            contas: cts,
            lancamentos: lancsFull,
            movimentos: movsFull,
            contaIds,
          });
          const cts2 = await base44.entities.ContasFinanceiras.list();
          setContas(cts2);
        } catch (err) {
          console.warn('[Fluxo de Caixa] sync saldos em background:', err);
        }
      })();
    } catch (error) {
      console.error('[Fluxo de Caixa] Erro ao recarregar após salvar:', error);
    }
  }, [ds, de, dataCorteHistorico, carregarDadosPeriodo, carregarBaseSaldos]);

  const contasById = useMemo(
    () => Object.fromEntries(contas.map((c) => [c.id, c])),
    [contas],
  );

  const contasAtivas = useMemo(
    () => contas.filter((c) => c.ativo !== false),
    [contas],
  );

  useEffect(() => {
    if (!contasAtivas.length) return;
    setContasSel((prev) => {
      const next = sanitizarPreferenciasSaldoContas(prev, contasAtivas);
      if (next.length !== prev.length) gravarPreferenciasSaldoContas(next);
      return next;
    });
    setContasSaldoSel((prev) => {
      const next = sanitizarPreferenciasSaldoContas(prev, contasAtivas);
      if (next.length !== prev.length) gravarPreferenciasSaldoContas(next);
      return next;
    });
  }, [contasAtivas]);

  const contasBuscaFluxo = useMemo(
    () => contasMatchBuscaFluxo(search, contasAtivas),
    [search, contasAtivas],
  );

  const contasSelBusca = useMemo(
    () => contasSelEfetivasFluxo(contasSel, contasAtivas, contasBuscaFluxo),
    [contasSel, contasAtivas, contasBuscaFluxo],
  );

  const contasFiltroIds = useMemo(
    () => idsFiltroContasFluxo(contasSel, contasSelBusca, contasAtivas),
    [contasSel, contasSelBusca, contasAtivas],
  );

  const contasVisiveisSaldo = useMemo(
    () => contasVisiveisFluxo(contasSel, contasAtivas, contasSelBusca),
    [contasSel, contasAtivas, contasSelBusca],
  );

  const filtrados = useMemo(() => lancs.filter(l => {
    if (isLancamentoCancelado(l) && !statusSel.includes('Cancelado')) return false;
    if (!isLancamentoRealizadoFluxo(l)) return false;
    const dataKey = getDataAncoraFluxoKey(l);
    if ((ds || de) && !dataKey) return false;
    if (ds && dataKey < ds) return false;
    if (de && dataKey > de) return false;
    if (!passaFiltroCorteHistorico(dataKey, { mostrarHistoricoAnterior, dataCorte: dataCorteHistorico })) return false;
    if (!passaVisibilidadeRecorteFluxo(dataKey)) return false;
    if (contasFiltroIds.length && !lancamentoPertenceContasSelecionadas(l, contasFiltroIds, contasById)) return false;
    if (!passaFiltroTiposLancamento(l, tiposSel)) return false;
    if (statusSel.length && !statusSel.includes(l.status)) return false;
    if (pendentes && l.status_conciliacao !== 'Pendente') return false;
    if (cmvOnly && !l.is_custo_mercadoria) return false;
    if (search && !lancamentoPassaBuscaFluxo(l, search, contasAtivas, contasById)) return false;
    return true;
  }), [lancs, ds, de, contasFiltroIds, contasById, contasAtivas, tiposSel, statusSel, pendentes, cmvOnly, search, mostrarHistoricoAnterior, dataCorteHistorico]);

  const movimentosFiltrados = useMemo(() => movimentos.filter((m) => {
    if (contasFiltroIds.length && !contasFiltroIds.includes(m.conta_id)) return false;
    const dataKey = getDataMovimentoCaixa(m) ? toLocalDateKey(getDataMovimentoCaixa(m)) : null;
    if ((ds || de) && !dataKey) return false;
    if (ds && dataKey < ds) return false;
    if (de && dataKey > de) return false;
    if (!passaFiltroCorteHistorico(dataKey, { mostrarHistoricoAnterior, dataCorte: dataCorteHistorico })) return false;
    if (!passaVisibilidadeRecorteFluxo(dataKey)) return false;
    if (!passaFiltroTiposLancamento(m, tiposSel)) return false;
    return true;
  }), [movimentos, ds, de, contasFiltroIds, mostrarHistoricoAnterior, dataCorteHistorico, tiposSel]);

  const lancsParaSaldo = lancsSaldo.length ? lancsSaldo : lancs;
  const movsParaSaldo = movsSaldo.length ? movsSaldo : movimentos;
  const precisaBaseCarteiraSaldo = !mostrarHistoricoAnterior && !!dataCorteHistorico;
  const baseCarteiraSaldoDisponivel = lancsSaldo.length > 0;
  const saldosCarteiraProntos = !loading && (!precisaBaseCarteiraSaldo || baseCarteiraSaldoDisponivel);
  const lancsParaSaldoCarteira = baseCarteiraSaldoDisponivel
    ? lancsSaldo
    : (precisaBaseCarteiraSaldo ? [] : lancs);
  const movsParaSaldoCarteira = baseCarteiraSaldoDisponivel
    ? movsSaldo
    : (precisaBaseCarteiraSaldo ? [] : movimentos);

  const kpis = useMemo(() => {
    const baseKpis = calcularKpisFluxoPeriodo(
      filtrados,
      movimentosFiltrados,
      lancs,
      contasById,
      contasFiltroIds,
    );
    if (!saldosCarteiraProntos) {
      return { ...baseKpis, saldoContas: null };
    }
    const saldosMap = !mostrarHistoricoAnterior && dataCorteHistorico
      ? calcularSaldosAposDataCorte(contasVisiveisSaldo, lancsParaSaldoCarteira, movsParaSaldoCarteira, dataCorteHistorico)
      : calcularSaldosTodasContas(contasVisiveisSaldo, lancsParaSaldoCarteira, movsParaSaldoCarteira);
    const saldoCarteiraRecorte = calcularSaldoCarteiraComRecorte(
      contasVisiveisSaldo,
      lancsParaSaldoCarteira,
      movsParaSaldoCarteira,
      { mostrarHistoricoAnterior, dataCorteHistorico },
    );
    const saldoContas = saldoCarteiraRecorte != null
      ? saldoCarteiraRecorte
      : contasVisiveisSaldo.reduce(
        (acc, c) => acc + getSaldoExibicaoConta(c, saldosMap),
        0,
      );
    return {
      ...baseKpis,
      saldoContas: roundToTwoDecimals(saldoContas),
    };
  }, [
    filtrados,
    movimentosFiltrados,
    lancs,
    contasById,
    contasVisiveisSaldo,
    contasFiltroIds,
    lancsParaSaldoCarteira,
    movsParaSaldoCarteira,
    mostrarHistoricoAnterior,
    dataCorteHistorico,
    saldosCarteiraProntos,
  ]);

  const grupos = useMemo(() => {
    const hStr = dataHoje();
    const oStr = format(subDays(parseDateKey(hStr), 1), 'yyyy-MM-dd');

    const base = montarGruposFluxoCaixa({
      lancamentos: filtrados,
      movimentos: movimentosFiltrados,
      todosLancamentos: lancs,
      contas,
      contasSel: contasFiltroIds,
      contasById,
      formatGrupoLabel: formatFinanceiroGrupoLabel,
      hStr,
      oStr,
      ordemLancamentos,
    });

    return prepararGruposFluxoComSaldoAcumulado({
      grupos: base,
      saldoContasAtual: kpis.saldoContas,
      lancamentos: lancs,
      movimentos,
      todosLancamentos: lancs,
      contas,
      contasSel: contasFiltroIds,
      contasById,
      mostrarHistoricoAnterior,
      dataCorteHistorico,
    });
  }, [
    filtrados,
    movimentosFiltrados,
    lancs,
    contas,
    contasFiltroIds,
    contasById,
    ordemLancamentos,
    kpis.saldoContas,
    movimentos,
    mostrarHistoricoAnterior,
    dataCorteHistorico,
  ]);

  const programadasFiltradas = useMemo(() => filtrarProgramadasFluxo(lancs, {
    contasSel: contasFiltroIds,
    contasById,
    contasAtivas,
    tiposSel,
    cmvOnly,
    search,
    mostrarHistoricoAnterior,
    dataCorteHistorico,
  }), [lancs, contasFiltroIds, contasById, contasAtivas, tiposSel, cmvOnly, search, mostrarHistoricoAnterior, dataCorteHistorico]);

  const programadasLista = useMemo(
    () => consolidarTransferenciasListaFluxo(programadasFiltradas, { movimentos }),
    [programadasFiltradas, movimentos],
  );

  const kpisProgramadas = useMemo(
    () => calcularKpisProgramadas(programadasFiltradas),
    [programadasFiltradas],
  );

  const saldoPrevisto = useMemo(
    () => calcularSaldoPrevisto(kpis.saldoContas, kpisProgramadas),
    [kpis.saldoContas, kpisProgramadas],
  );

  const gruposExibicao = useMemo(() => {
    const hStr = dataHoje();
    const oStr = format(subDays(parseDateKey(hStr), 1), 'yyyy-MM-dd');
    const comProgramadas = !mostrarProgramadas
      ? grupos
      : mesclarProgramadasNosGrupos(grupos, programadasLista, ordemLancamentos, { movimentos }).map((g) => ({
        ...g,
        label: g.label || (g.k === 'sem-data' ? 'Sem data' : formatFinanceiroGrupoLabel(g.k, hStr, oStr)),
      }));
    return filtrarGruposPorDirecao(
      filtrarGruposPorTipo(comProgramadas, tiposSel),
      direcaoFluxo,
    );
  }, [grupos, mostrarProgramadas, programadasLista, ordemLancamentos, movimentos, tiposSel, direcaoFluxo]);

  const lote = usePagamentoLoteFluxo({
    programadas: programadasLista,
    contas: contasAtivas,
    movimentos,
    reload: load,
  });

  const totalPend = useMemo(() => lancs.filter(l => l.status_conciliacao === 'Pendente').length, [lancs]);
  const filtroContasDesviouPadrao = contasAtivas.length > 0
    && !contasSelEquivaleFiltroFluxoPadrao(contasSel, contasAtivas);
  const hasActiveFilters = tiposSel.length > 0 || filtroContasDesviouPadrao || statusSel.length > 0 || pendentes || cmvOnly || !!direcaoFluxo || mostrarHistoricoAnterior || !!search;

  const abrirConciliacao = useCallback((conta) => {
    if (conta === null) {
      setConciliacaoConta({ id: null, nome: 'Todas as contas' });
      return;
    }
    setConciliacaoConta(conta);
  }, []);

  const periodoLabel = useMemo(() => {
    if (periodo === 'tudo') return 'Todo o período';
    if (periodo === 'hoje') return 'Hoje';
    if (periodo === 'ontem') return 'Ontem';
    if (periodo === 'semana') return 'Esta semana';
    if (periodo === 'mes') return 'Este período';
    if (periodo === 'periodo' && cs && ce) return `${formatarSoData(cs)} até ${formatarSoData(ce)}`;
    return 'Período atual';
  }, [periodo, cs, ce]);

  const contasSelecionadasLabel = useMemo(() => {
    if (contasSelModoTodasContas(contasSel, contasAtivas)) return 'Todas as contas';
    if (contasSelEquivaleFiltroFluxoPadrao(contasSel, contasAtivas)) return 'Contas operacionais';
    if (contasSel.length === 1) {
      return contas.find((conta) => conta.id === contasSel[0])?.nome || '1 conta';
    }
    if (contasSel.length > 1) return `${contasSel.length} contas`;
    return 'Contas operacionais';
  }, [contas, contasSel, contasAtivas]);

  const buildGruposComFiltros = useCallback(({
    periodoFiltro,
    csFiltro,
    ceFiltro,
    contasSelFiltro,
    tiposSelFiltro = [],
    statusSelFiltro = [],
    pendentesFiltro = false,
    cmvOnlyFiltro = false,
    searchFiltro = '',
  }) => {
    const { s: dsF, e: deF } = dateRange(periodoFiltro, csFiltro, ceFiltro);
    const contasBuscaF = searchFiltro
      ? contasMatchBuscaFluxo(searchFiltro, contasAtivas)
      : contasAtivas;
    const contasSelBuscaF = contasSelEfetivasFluxo(contasSelFiltro, contasAtivas, contasBuscaF);
    const contasFiltroIdsF = idsFiltroContasFluxo(contasSelFiltro, contasSelBuscaF, contasAtivas);
    const contasVisiveisF = contasVisiveisFluxo(contasSelFiltro, contasAtivas, contasSelBuscaF);

    const filtradosF = lancs.filter((l) => {
      if (isLancamentoCancelado(l) && !statusSelFiltro.includes('Cancelado')) return false;
      if (!isLancamentoRealizadoFluxo(l)) return false;
      const dataKey = getDataAncoraFluxoKey(l);
      if ((dsF || deF) && !dataKey) return false;
      if (dsF && dataKey < dsF) return false;
      if (deF && dataKey > deF) return false;
      if (!passaFiltroCorteHistorico(dataKey, { mostrarHistoricoAnterior, dataCorte: dataCorteHistorico })) return false;
      if (!passaVisibilidadeRecorteFluxo(dataKey)) return false;
      if (contasFiltroIdsF.length && !lancamentoPertenceContasSelecionadas(l, contasFiltroIdsF, contasById)) return false;
      if (!passaFiltroTiposLancamento(l, tiposSelFiltro)) return false;
      if (statusSelFiltro.length && !statusSelFiltro.includes(l.status)) return false;
      if (pendentesFiltro && l.status_conciliacao !== 'Pendente') return false;
      if (cmvOnlyFiltro && !l.is_custo_mercadoria) return false;
      if (searchFiltro && !lancamentoPassaBuscaFluxo(l, searchFiltro, contasAtivas, contasById)) return false;
      return true;
    });

    const movimentosFiltradosF = movimentos.filter((m) => {
      if (contasFiltroIdsF.length && !contasFiltroIdsF.includes(m.conta_id)) return false;
      const dataKey = getDataMovimentoCaixa(m) ? toLocalDateKey(getDataMovimentoCaixa(m)) : null;
      if ((dsF || deF) && !dataKey) return false;
      if (dsF && dataKey < dsF) return false;
      if (deF && dataKey > deF) return false;
      if (!passaFiltroCorteHistorico(dataKey, { mostrarHistoricoAnterior, dataCorte: dataCorteHistorico })) return false;
      if (!passaVisibilidadeRecorteFluxo(dataKey)) return false;
      if (!passaFiltroTiposLancamento(m, tiposSelFiltro)) return false;
      return true;
    });

    const kpisF = (() => {
      const baseKpis = calcularKpisFluxoPeriodo(
        filtradosF,
        movimentosFiltradosF,
        lancs,
        contasById,
        contasFiltroIdsF,
      );
      const saldosMap = !mostrarHistoricoAnterior && dataCorteHistorico
        ? calcularSaldosAposDataCorte(contasVisiveisF, lancsParaSaldo, movsParaSaldo, dataCorteHistorico)
        : calcularSaldosTodasContas(contasVisiveisF, lancsParaSaldo, movsParaSaldo);
      const saldoCarteiraRecorte = calcularSaldoCarteiraComRecorte(
        contasVisiveisF,
        lancsParaSaldo,
        movsParaSaldo,
        { mostrarHistoricoAnterior, dataCorteHistorico },
      );
      const saldoContas = saldoCarteiraRecorte != null
        ? saldoCarteiraRecorte
        : contasVisiveisF.reduce(
          (acc, c) => acc + getSaldoExibicaoConta(c, saldosMap),
          0,
        );
      return { ...baseKpis, saldoContas: roundToTwoDecimals(saldoContas) };
    })();

    const hStr = dataHoje();
    const oStr = format(subDays(parseDateKey(hStr), 1), 'yyyy-MM-dd');
    const baseGrupos = montarGruposFluxoCaixa({
      lancamentos: filtradosF,
      movimentos: movimentosFiltradosF,
      todosLancamentos: lancs,
      contas,
      contasSel: contasFiltroIdsF,
      contasById,
      formatGrupoLabel: formatFinanceiroGrupoLabel,
      hStr,
      oStr,
      ordemLancamentos,
    });
    const gruposF = prepararGruposFluxoComSaldoAcumulado({
      grupos: baseGrupos,
      saldoContasAtual: kpisF.saldoContas,
      lancamentos: lancs,
      movimentos,
      todosLancamentos: lancs,
      contas,
      contasSel: contasFiltroIdsF,
      contasById,
      mostrarHistoricoAnterior,
      dataCorteHistorico,
    });

    return { grupos: gruposF, kpis: kpisF, ds: dsF, de: deF, contasSelFiltro };
  }, [
    lancs,
    movimentos,
    lancsParaSaldo,
    movsParaSaldo,
    contas,
    contasAtivas,
    contasById,
    contasBuscaFluxo,
    ordemLancamentos,
    mostrarHistoricoAnterior,
    dataCorteHistorico,
  ]);

  const abrirMenuRelatorios = useCallback(() => {
    setFabOpen(false);
    setPrintFilterState({
      periodo,
      customStart: cs,
      customEnd: ce,
      contasSel: contasSelEfetivoFluxo(contasSel, contasAtivas),
    });
    setShowPrintDialog(true);
  }, [periodo, cs, ce, contasSel, contasAtivas]);

  const abrirBalanceteDiario = useCallback((filters) => {
    const dia = diaBalanceteFromFiltros(filters);
    setCorteDiarioInitial({
      dia,
      contasSel: filters?.contasSel,
    });
    setShowCorteDiario(true);
  }, []);

  const handlePrintExtratoLista = useCallback(async ({
    periodo: periodoPrint,
    customStart: csPrint,
    customEnd: cePrint,
    contasSel: contasSelPrint,
  }) => {
    const { grupos: gruposPrint, kpis: kpisPrint, ds: dsP, de: deP } = buildGruposComFiltros({
      periodoFiltro: periodoPrint,
      csFiltro: csPrint,
      ceFiltro: cePrint,
      contasSelFiltro: contasSelPrint,
    });

    const partes = [];
    if (dsP === deP && dsP) partes.push(dsP);
    else if (dsP && deP) partes.push(`${dsP} até ${deP}`);
    else partes.push('Todo o período');
    if (contasSelPrint?.length) {
      partes.push(
        contasSelPrint.length === contasAtivas.length
          ? 'Todas as contas'
          : `${contasSelPrint.length} conta(s)`,
      );
    }

    const response = await gerarExtratoFluxoCaixa({
      grupos: gruposPrint,
      filtros_desc: partes.join(' · '),
      kpis: kpisPrint,
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ExtratoFluxoCaixa.pdf';
    link.click();
    window.URL.revokeObjectURL(url);
  }, [buildGruposComFiltros, contasAtivas.length]);

  const caixasAtiva = aba === 'caixas';
  const contasSaldoOpcoes = useMemo(
    () => contasAtivas.filter((c) => !isContaTransicao(c) && !isContaOcultaSaldoPadrao(c)),
    [contasAtivas],
  );
  /** Painel carteira: todas as operacionais, incluindo PP/PJ (ocultas só no saldo/lista por defeito). */
  const contasPickerFluxoOpcoes = useMemo(
    () => contasOpcoesSeletorContasFinanceiro(contasAtivas),
    [contasAtivas],
  );

  const financeiroShared = useMemo(
    () => ({
      lancs,
      movimentos,
      lancsSaldo,
      movsSaldo,
      contas,
      contasAtivas,
      loading,
      reload: load,
      contasSel: contasSelCaixas,
      contasSaldoSel: contasSelCaixas,
      atualizarSelecaoContasFluxo: atualizarSelecaoContasCaixas,
      atualizarContasSaldoSel: atualizarSelecaoContasCaixas,
      contasSaldoOpcoes,
      contasPickerOpcoes: contasPickerFluxoOpcoes,
      mostrarHistoricoAnterior,
      dataCorteHistorico,
      atualizarCorteHistorico,
    }),
    [
      lancs,
      movimentos,
      lancsSaldo,
      movsSaldo,
      contas,
      contasAtivas,
      loading,
      contasSelCaixas,
      atualizarSelecaoContasCaixas,
      contasSaldoOpcoes,
      contasPickerFluxoOpcoes,
      mostrarHistoricoAnterior,
      dataCorteHistorico,
      atualizarCorteHistorico,
    ],
  );

  const abasPrincipais = ABAS_FINANCEIRO;

  const handleToggleProgramadas = useCallback((next) => {
    setMostrarProgramadas(next);
    gravarPreferenciasFluxoUnificado({ mostrarProgramadas: next });
    if (!next) lote.sairModoLote();
  }, [lote.sairModoLote]);

  const fluxoMetaChips = isCompactShell ? (
    <>
      {periodo !== 'mes' && (
        <FinanceiroSummaryChip>{PERIODO_LABELS[periodo] || periodo}</FinanceiroSummaryChip>
      )}
      {contas.length > 0 && contasSel.length > 0 && contasSel.length < contas.length && (
        <FinanceiroSummaryChip>
          {contasSel.length} conta{contasSel.length > 1 ? 's' : ''}
        </FinanceiroSummaryChip>
      )}
      {tiposSel.length > 0 && (
        <FinanceiroSummaryChip>{tiposSel.join(', ')}</FinanceiroSummaryChip>
      )}
      {statusSel.length > 0 && (
        <FinanceiroSummaryChip>{statusSel.length} status</FinanceiroSummaryChip>
      )}
      {EXIBIR_UI_CONCILIACAO_FINANCEIRO && pendentes && (
        <FinanceiroSummaryChip>Conciliação</FinanceiroSummaryChip>
      )}
      {cmvOnly && <FinanceiroSummaryChip>CMV</FinanceiroSummaryChip>}
      {labelDirecaoFluxoSelecionada(direcaoFluxo) && (
        <FinanceiroSummaryChip>{labelDirecaoFluxoSelecionada(direcaoFluxo)}</FinanceiroSummaryChip>
      )}
      {mostrarHistoricoAnterior && (
        <FinanceiroSummaryChip>Histórico completo</FinanceiroSummaryChip>
      )}
    </>
  ) : (
    <>
      {mostrarProgramadas && (
        <FinanceiroSummaryChip className="text-amber-700 dark:text-amber-400">
          Com programadas
        </FinanceiroSummaryChip>
      )}
      {periodo !== 'mes' && (
        <FinanceiroSummaryChip>{PERIODO_LABELS[periodo] || periodo}</FinanceiroSummaryChip>
      )}
      {contas.length > 0 && contasSel.length > 0 && contasSel.length < contas.length && (
        <FinanceiroSummaryChip>
          {contasSel.length} conta{contasSel.length > 1 ? 's' : ''}
        </FinanceiroSummaryChip>
      )}
      {tiposSel.length > 0 && (
        <FinanceiroSummaryChip>{tiposSel.join(', ')}</FinanceiroSummaryChip>
      )}
      {statusSel.length > 0 && (
        <FinanceiroSummaryChip>{statusSel.length} status</FinanceiroSummaryChip>
      )}
      {EXIBIR_UI_CONCILIACAO_FINANCEIRO && pendentes && (
        <FinanceiroSummaryChip>Conciliação</FinanceiroSummaryChip>
      )}
      {cmvOnly && <FinanceiroSummaryChip>CMV</FinanceiroSummaryChip>}
      {labelDirecaoFluxoSelecionada(direcaoFluxo) && (
        <FinanceiroSummaryChip>{labelDirecaoFluxoSelecionada(direcaoFluxo)}</FinanceiroSummaryChip>
      )}
      {mostrarHistoricoAnterior && (
        <FinanceiroSummaryChip>Histórico completo</FinanceiroSummaryChip>
      )}
    </>
  );

  const financeiroHeaderInner = (
    <div className="flex flex-col gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {isCompactShell ? (
          <FinanceiroAbaIconTabs
            value={aba}
            onChange={setAba}
            items={abasPrincipais}
            className="shrink-0"
          />
        ) : null}
        <h1
          className={cn(P38_PAGE_TITLE, 'min-w-0 flex-1 truncate text-lg md:text-2xl font-glacial leading-none')}
          data-pulse-sensor="fluxo-caixa.titulo"
        >
          Financeiro
        </h1>
        {isCompactShell ? (
          <TooltipProvider delayDuration={300}>
            <div className="flex shrink-0 items-center gap-1.5">
              {aba === 'fluxo' && !fluxoExtratoMobile && (
                <div className="flex shrink-0 items-center gap-0.5 no-pdf-capture overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar">
                  <ContasSaldoPicker
                    variant="icon"
                    contas={contasPickerFluxoOpcoes}
                    sel={contasSel}
                    onSel={atualizarSelecaoContasFluxo}
                    modoFluxo
                    contasTodasParaMarcar={contasAtivas}
                  />
                  <TipoFiltroBar sel={tiposSel} onSel={setTiposSel} />
                  <FinanceiroToolbarIcon
                    label="Relatórios — balancete e extrato"
                    onClick={abrirMenuRelatorios}
                  >
                    <Printer className="w-4 h-4 text-foreground/90" />
                  </FinanceiroToolbarIcon>
                </div>
              )}
            </div>
          </TooltipProvider>
        ) : (
          (aba === 'fluxo' || caixasAtiva) && (
            <TooltipProvider delayDuration={300}>
              <div className="flex shrink-0 items-center gap-0.5 no-pdf-capture overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar">
                <ContasSaldoPicker
                  variant="icon"
                  contas={contasPickerFluxoOpcoes}
                  sel={contasSel}
                  onSel={atualizarSelecaoContasFluxo}
                  modoFluxo
                  contasTodasParaMarcar={contasAtivas}
                />
                {aba === 'fluxo' && (
                  <>
                    <TipoFiltroBar sel={tiposSel} onSel={setTiposSel} />
                    <FinanceiroToolbarIcon
                      label="Relatórios — balancete e extrato"
                      onClick={abrirMenuRelatorios}
                    >
                      <Printer className="w-4 h-4 text-foreground/90" />
                    </FinanceiroToolbarIcon>
                  </>
                )}
              </div>
            </TooltipProvider>
          )
        )}
      </div>

      {aba === 'fluxo' && !fluxoExtratoMobile && (
        <div className="relative min-w-0">
          <P38ModuleLoadingOverlay
            open={loading}
            message="Carregando saldos e movimentações…"
          />
          <div className={cn(loading && 'pointer-events-none select-none opacity-25')}>
            <KpiFluxoBar
              kpis={kpis}
              periodoLabel={periodoLabel}
              mostrarProgramadas={mostrarProgramadas}
              saldoPrevisto={saldoPrevisto}
              aReceber={kpisProgramadas.aReceber}
              aPagar={kpisProgramadas.aPagar}
              saldosCarteiraProntos={saldosCarteiraProntos}
            />
          </div>
        </div>
      )}

      {!isCompactShell && (
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-3">
          <FinanceiroPillTabs
            stretch
            compact
            value={aba}
            onChange={setAba}
            items={abasPrincipais}
            className="md:w-auto md:shrink-0"
          />
        </div>
      )}

      {caixasAtiva && !contasExtratoMobile && <GestaoContasKpis />}
    </div>
  );

  const fluxoLoteBanner = lote.modoSelecaoLote ? (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border/40 bg-card/60 p-3 dark:border-white/10 dark:bg-[#26262e]/80">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Pagamento em lote</p>
          <p className="truncate text-xs text-muted-foreground">
            {lote.lancamentosSelecionados.length} de {lote.idsSelecionaveis.length} programada(s) selecionada(s)
          </p>
          {lote.lancamentosSelecionados.length > CONCILIACAO_LOTE_TAMANHO && (
            <p className="text-[10px] text-muted-foreground">
              Serão processados em {Math.ceil(lote.lancamentosSelecionados.length / CONCILIACAO_LOTE_TAMANHO)} lotes de {CONCILIACAO_LOTE_TAMANHO}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={lote.handleSelecionarTodos}
            disabled={lote.idsSelecionaveis.length === 0}
            className="h-9 rounded-xl px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary/80 disabled:opacity-40"
          >
            {lote.todosSelecionados ? 'Limpar tudo' : 'Selecionar filtradas'}
          </button>
          <button
            type="button"
            onClick={() => lote.setShowPagamentoLote(true)}
            disabled={lote.lancamentosSelecionados.length === 0}
            className="h-9 shrink-0 rounded-xl bg-[#4a5240] px-4 text-sm font-medium text-white disabled:opacity-40 dark:bg-[#a4ce33] dark:text-[#1f1d22]"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const fluxoFiltrosBar = (
    <>
      <FluxoToggleProgramadas
        checked={mostrarProgramadas}
        onCheckedChange={handleToggleProgramadas}
      />

      <FiltrosFluxoCaixa
        search={search}
        onSearch={setSearch}
        periodo={periodo}
        onPeriodo={setPeriodo}
        customStart={cs}
        customEnd={ce}
        onCustom={(k, v) => (k === 'start' ? setCs(v) : setCe(v))}
        contas={contasAtivas}
        contasSel={contasSel}
        onContasSel={atualizarSelecaoContasFluxo}
        statusSel={statusSel}
        onStatusSel={setStatusSel}
        pendentes={pendentes}
        onPendentes={setPendentes}
        cmvOnly={cmvOnly}
        onCmvOnly={setCmvOnly}
        direcaoFluxo={direcaoFluxo}
        onDirecaoFluxo={setDirecaoFluxo}
        onOpenConciliacao={abrirConciliacao}
        conciliacaoPendente={totalPend}
        ordemLancamentos={ordemLancamentos}
        onOrdemLancamentosChange={setOrdemLancamentos}
        mostrarHistoricoAnterior={mostrarHistoricoAnterior}
        dataCorteHistorico={dataCorteHistorico}
        onMostrarHistoricoAnterior={(v) => atualizarCorteHistorico(v, dataCorteHistorico)}
        onDataCorteHistorico={(v) => atualizarCorteHistorico(mostrarHistoricoAnterior, v || DATA_CORTE_HISTORICO_PADRAO)}
      />

      <FinanceiroListaMeta
        total={contarItensGrupos(gruposExibicao)}
        totalLabel={contarItensGrupos(gruposExibicao) === 1 ? 'lançamento' : 'lançamentos'}
        hasActiveFilters={hasActiveFilters}
        onLimparFiltros={() => {
          setPeriodo('mes');
          setCs('');
          setCe('');
          setTiposSel([]);
          atualizarSelecaoContasFluxo([]);
          setStatusSel([]);
          setPendentes(false);
          setCmvOnly(false);
          setDirecaoFluxo(DIRECAO_FLUXO_TODAS);
          setSearch('');
        }}
        summaryChips={fluxoMetaChips}
        extraActions={mostrarProgramadas ? (
          <button
            type="button"
            onClick={lote.entrarModoPagarLote}
            className={`rounded-full px-2 py-0.5 text-[10px] transition-colors ${lote.modoSelecaoLote ? 'bg-[#4a5240] text-white dark:bg-[#a4ce33] dark:text-[#1f1d22]' : 'bg-secondary/80 text-muted-foreground dark:bg-[#383e47]'}`}
          >
            {lote.modoSelecaoLote ? 'Cancelar lote' : 'Pagar em lote'}
          </button>
        ) : null}
      />

      {fluxoLoteBanner}
    </>
  );

  const fluxoLista = (
    <ListaLancamentos
      grupos={gruposExibicao}
      loading={false}
      extratoMobile={fluxoExtratoMobile}
      emSelecao={lote.modoSelecaoLote}
      selecionados={lote.selectedIds}
      onToggleSelecionado={lote.handleToggleSelecionado}
      onRow={(l) => {
        if (l.origem === 'movimento') return;
        setDetalhe(l);
      }}
      contasSel={contasFiltroIds}
    />
  );

  const fluxoDialogs = (
    <>
      <PagamentoLoteDialog
        open={lote.showPagamentoLote}
        onOpenChange={lote.setShowPagamentoLote}
        contas={contasAtivas}
        contaId={lote.contaLoteId}
        setContaId={lote.setContaLoteId}
        dataPagamento={lote.dataPagamentoLote}
        setDataPagamento={lote.setDataPagamentoLote}
        selecionados={lote.lancamentosSelecionados}
        onConfirm={lote.handleConfirmarPagamentoLote}
        loading={lote.processingLote}
        progresso={lote.progressoLote}
        tamanhoLote={CONCILIACAO_LOTE_TAMANHO}
      />

      {detalhe && (
        <LancamentoDetalheDialog
          lancamento={detalhe}
          onClose={() => setDetalhe(null)}
          onEdit={(l) => {
            setDetalhe(null);
            setEditando(l);
            setShowNovoFluxo(true);
          }}
          onSaved={async () => {
            await recarregarAposSalvar();
            setDetalhe(null);
          }}
        />
      )}
    </>
  );

  return (
    <GestaoContasEmbedded active={caixasAtiva} shared={financeiroShared}>
    <div
      className={cn(
        'w-full min-w-0 max-w-full font-din-1451',
        usesStageScroll
          ? 'flex h-full min-h-0 flex-col overflow-hidden'
          : 'space-y-3 pb-[var(--p38-scroll-pad-below-nav)]',
      )}
    >
      {/* Header unificado — título, KPIs do fluxo, abas */}
      {isCompactShell ? (
        headerChromeCollapse ? (
          <P38ScrollChromeCollapse visible={chromeVisible} enabled scrollEl={scrollEl} className="shrink-0">
            <div className="min-w-0 max-w-full space-y-2 px-4 pb-2">
              {financeiroHeaderInner}
            </div>
          </P38ScrollChromeCollapse>
        ) : !financeiroMobileV8 ? (
          <div className="min-w-0 max-w-full space-y-2 px-4 pb-2">{financeiroHeaderInner}</div>
        ) : null
      ) : (
        <div className="min-w-0 max-w-full space-y-2">
          {financeiroHeaderInner}
        </div>
      )}

      {fluxoExtratoMobile && (
        <>
          <div className="flex min-h-0 flex-1 flex-col">
          <FluxoExtratoMobileShell
            className="min-h-0 flex-1"
            scrollRef={scrollRef}
            scrollEl={scrollEl}
            aba={aba}
            onAbaChange={setAba}
            abasItems={abasPrincipais}
            saldo={kpis.saldoContas}
            saldoPronto={saldosCarteiraProntos}
            search={search}
            onSearch={setSearch}
            searchVisible={fluxoExtratoSearchVisible}
            onBusca={() => setFluxoExtratoSearchVisible((v) => !v)}
            onRelatorios={abrirMenuRelatorios}
            onExportar={() => setShowPrintDialog(true)}
            onFiltros={() => setFluxoExtratoFiltrosOpen((v) => !v)}
            loading={loading}
            filtrosPanel={
              fluxoExtratoFiltrosOpen ? (
                <FiltrosFluxoCaixa
                  hideBar
                  filtersOpen
                  onFiltersOpenChange={setFluxoExtratoFiltrosOpen}
                  search={search}
                  onSearch={setSearch}
                  periodo={periodo}
                  onPeriodo={setPeriodo}
                  customStart={cs}
                  customEnd={ce}
                  onCustom={(k, v) => (k === 'start' ? setCs(v) : setCe(v))}
                  contas={contasAtivas}
                  contasSel={contasSel}
                  onContasSel={atualizarSelecaoContasFluxo}
                  statusSel={statusSel}
                  onStatusSel={setStatusSel}
                  pendentes={pendentes}
                  onPendentes={setPendentes}
                  cmvOnly={cmvOnly}
                  onCmvOnly={setCmvOnly}
                  direcaoFluxo={direcaoFluxo}
                  onDirecaoFluxo={setDirecaoFluxo}
                  onOpenConciliacao={abrirConciliacao}
                  conciliacaoPendente={totalPend}
                  ordemLancamentos={ordemLancamentos}
                  onOrdemLancamentosChange={setOrdemLancamentos}
                  mostrarHistoricoAnterior={mostrarHistoricoAnterior}
                  dataCorteHistorico={dataCorteHistorico}
                  onMostrarHistoricoAnterior={(v) => atualizarCorteHistorico(v, dataCorteHistorico)}
                  onDataCorteHistorico={(v) => atualizarCorteHistorico(mostrarHistoricoAnterior, v || DATA_CORTE_HISTORICO_PADRAO)}
                />
              ) : null
            }
          >
            <P38ModuleLoadingOverlay
              open={loading}
              message="Carregando lançamentos e saldos…"
            />
            {fluxoLista}
            {fluxoLoteBanner}
            <FinanceiroListaMeta
              total={contarItensGrupos(gruposExibicao)}
              totalLabel={contarItensGrupos(gruposExibicao) === 1 ? 'lançamento' : 'lançamentos'}
              hasActiveFilters={hasActiveFilters}
              onLimparFiltros={() => {
                setPeriodo('mes');
                setCs('');
                setCe('');
                setTiposSel([]);
                atualizarSelecaoContasFluxo([]);
                setStatusSel([]);
                setPendentes(false);
                setCmvOnly(false);
                setDirecaoFluxo(DIRECAO_FLUXO_TODAS);
                setSearch('');
              }}
              summaryChips={fluxoMetaChips}
            />
          </FluxoExtratoMobileShell>
          </div>
          {fluxoDialogs}
        </>
      )}

      {aba === 'fluxo' && usesStageScroll && !fluxoExtratoMobile && (
        <>
          <div className={cn('space-y-2 px-4 md:px-6', P38_FINANCEIRO_FILTROS_BAR)}>
            {fluxoFiltrosBar}
          </div>
          <div
            key={`fluxo-scroll-${aba}`}
            ref={scrollRef}
            className="relative z-0 flex-1 min-h-0 min-w-0 p38-stage-panel-scroll overflow-x-hidden touch-pan-y p38-scroll-pad-fab md:px-2"
          >
            <P38ModuleLoadingOverlay
              open={loading}
              message="Carregando lançamentos e saldos…"
            />
            <div className={cn(loading && 'pointer-events-none select-none opacity-25')}>
              {fluxoLista}
            </div>
          </div>
          {fluxoDialogs}
        </>
      )}

      {(aba === 'fluxo' || fabOpen || showNovoFluxo) && (
        <>
          {fabOpen && !showNovoFluxo && !showPrintDialog && !showCorteDiario && aba === 'fluxo' && (
            <div className="fixed inset-0 z-[54] bg-muted/55 backdrop-blur-[2px]" onClick={() => setFabOpen(false)} />
          )}
          {aba === 'fluxo' && (
            <div className="fixed right-4 z-[55] flex flex-col items-end gap-2 p38-bottom-fab1 lg:right-6">
              {fabOpen && FAB_ITEMS.map(({ tipo, icon: Icon, label }) => (
                <button key={tipo}
                  type="button"
                  onClick={() => {
                    setFabOpen(false);
                    setNovoTipo(tipo);
                    setShowNovoFluxo(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium shadow-lg whitespace-nowrap active:scale-95 transition-transform">
                  <Icon className="w-4 h-4" />{label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFabOpen(o => !o)}
                data-pulse-sensor="fluxo-caixa.fab"
                className={`w-[52px] h-[52px] rounded-full flex items-center justify-center shadow-xl active:scale-95 transition-all ${fabOpen ? 'bg-[#383e47] rotate-45' : 'bg-[#4a5240] dark:bg-[#a4ce33]'}`}>
                <Plus className={`w-6 h-6 ${fabOpen ? 'text-white' : 'text-white dark:text-[#1f1d22]'}`} />
              </button>
            </div>
          )}
        </>
      )}

      <NovoLancamentoDialog
        open={showNovoFluxo}
        lancamentoExistente={editando}
        origemTorre={origemTorre}
        tipoInicial={novoTipo}
        descricaoInicial={urlDescricao}
        valorInicial={urlValor}
        referenciaId={urlReferenciaId}
        referenciaTipo={urlReferenciaTipo}
        onClose={() => {
          if (origemTorre && !editando) {
            concluirFluxoTorreCompartilhamento();
            return;
          }
          setShowNovoFluxo(false);
          setEditando(null);
          setFabOpen(false);
          setOrigemTorre(false);
          setUrlDescricao('');
          setUrlValor('');
          setUrlReferenciaId('');
          setUrlReferenciaTipo('');
        }}
        onSaved={async (lancamentoSalvo) => {
          setEditando(null);
          void recarregarAposSalvar();
          const fromTorre = consumirArquivoLancamentoTorreDoBridge();
          const ids = Array.isArray(lancamentoSalvo?.ids)
            ? lancamentoSalvo.ids.filter(Boolean)
            : lancamentoSalvo?.id
              ? [lancamentoSalvo.id]
              : [];
          if (!fromTorre?.file || ids.length === 0) {
            return { anexoAnexado: false };
          }
          try {
            for (const lancamentoId of ids) {
              await uploadAnexoParaLancamentoFinanceiro(base44, {
                file: fromTorre.file,
                lancamentoId,
                descricao: lancamentoSalvo?.descricao || '',
                tipoDocumento: fromTorre.tipoDocumento || 'Comprovante',
                origem: 'torre_novo_lancamento',
              });
            }
            return { anexoAnexado: true };
          } catch (e) {
            console.warn('[Torre→Lançamento] falha ao anexar comprovante:', e);
            return { anexoAnexado: false };
          }
        }}
      />

      {aba === 'fluxo' && EXIBIR_UI_CONCILIACAO_FINANCEIRO && (
        <>
          <Dialog open={conciliacaoConta != null} onOpenChange={(open) => !open && setConciliacaoConta(null)}>
            <DialogContent className="flex h-[min(85dvh,90vh)] max-h-[min(85dvh,90vh)] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-0 overflow-hidden border-border/40 p-0 dark:border-border/40 dark:bg-muted">
              <DialogHeader className="shrink-0 px-6 pb-3 pt-6">
                <DialogTitle className="text-foreground">Conciliação em lote — {conciliacaoConta?.nome || 'Todas as contas'}</DialogTitle>
              </DialogHeader>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-4 md:px-6 md:pb-6">
                <ConciliacaoBancaria
                  contaId={conciliacaoConta?.id || null}
                  contaNome={conciliacaoConta?.nome || 'Todas as contas'}
                  onClose={() => setConciliacaoConta(null)}
                  onConciliado={() => {
                    load();
                    setConciliacaoConta(null);
                  }}
                />
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}

      {caixasAtiva && (
        <div
          className={cn(
            usesStageScroll && 'flex min-h-0 flex-1 flex-col overflow-hidden',
          )}
        >
          <GestaoContasPane
            key={`caixas-scroll-${aba}`}
            mobileShell={usesStageScroll}
            extratoMobileV8={contasExtratoMobile}
            listScrollRef={usesStageScroll ? scrollRef : null}
            scrollEl={scrollEl}
            aba={aba}
            onAbaChange={setAba}
            abasItems={abasPrincipais}
          />
        </div>
      )}

      <FluxoCaixaPrintDialog
        open={showPrintDialog}
        onOpenChange={setShowPrintDialog}
        initialFilters={printFilterState}
        contas={contasAtivas}
        onBalanceteDiario={abrirBalanceteDiario}
        onExtratoPdf={handlePrintExtratoLista}
      />
      <CorteDiarioDialog
        open={showCorteDiario}
        onOpenChange={(next) => {
          setShowCorteDiario(next);
          if (!next) setCorteDiarioInitial(null);
        }}
        contas={contas}
        lancamentos={lancs}
        movimentos={movimentos}
        initialDia={corteDiarioInitial?.dia ?? dataHoje()}
        initialContasSel={corteDiarioInitial?.contasSel ?? contasSel}
        abrirDiretoNoMapa={!!corteDiarioInitial}
        mostrarHistoricoAnterior={mostrarHistoricoAnterior}
        dataCorteHistorico={dataCorteHistorico}
      />
    </div>
    </GestaoContasEmbedded>
  );
}