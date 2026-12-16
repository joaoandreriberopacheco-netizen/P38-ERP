/**
 * Recorte do extrato: a partir de uma data, oculta histórico anterior (só UI)
 * e ancora saldo inicial por conta no dia de abertura do recorte.
 */
import { format, subDays } from 'date-fns';
import { dataHoje, toLocalDateKey } from '@/components/utils/dateUtils';
import { getDataAncoraFluxoKey } from '@/lib/lancamentoFinanceiroStatus';
import { normNomeContaCorte, textoClassificacaoContaCorte } from '@/lib/corteFinanceiroAbertura';
import { roundToTwoDecimals, sortLancamentosPorCodigo } from '@/lib/financialUtils';
import {
  calcularSaldoContaAposDataCorte,
  calcularSaldoContaFinanceira,
  deltaLancamentoSaldoConta,
  deltaMovimentoCaixaSaldo,
  filtrarLancamentosDaConta,
  filtrarMovimentosDaConta,
  getDataMovimentoCaixa,
  idsMovimentosComLancamentoFinanceiro,
  movimentoParticipaExtrato,
  totaisEntradaSaidaMovimentos,
} from '@/lib/saldoContaFinanceira';
const STORAGE_KEY = 'p38-extrato-recorte-saldos-dia-v3';
const LEGACY_STORAGE_KEY = 'p38-extrato-recorte-saldos-dia';

/** Espelho operacional — ver docs/extrato-recorte-saldos-sessao.json */
export const RECORTE_EXTRATO_SESSAO = Object.freeze({
  dia: '2026-12-16',
  contas: Object.freeze({
    'Caixa Geral': 4354,
    'Banco do Brasil': 1049,
    'Caixa PDV': 0,
    PagBank: 0,
  }),
});

export const DIA_INICIO_RECORTE_EXTRATO = RECORTE_EXTRATO_SESSAO.dia;

const MODO_INALTERADA = '__inalterada__';

function lerMapaBruto() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function gravarMapa(mapa) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    /* ignore */
  }
}

function entradaMapaDia(diaMap, contaId) {
  if (!diaMap || !contaId) return null;
  const v = diaMap[contaId];
  if (v === MODO_INALTERADA) return { modo: 'inalterada' };
  if (v == null || v === '') return null;
  const n = Number(v);
  if (Number.isFinite(n)) return { modo: 'valor', valor: roundToTwoDecimals(n) };
  return null;
}

/** Recorte visual/lógico activo (a partir do dia de início). */
export function recorteVisualExtratoAtivo(diaRef = dataHoje()) {
  if (!DIA_INICIO_RECORTE_EXTRATO || !diaRef) return false;
  return diaRef >= DIA_INICIO_RECORTE_EXTRATO;
}

/** @returns {number|null} */
export function lerRecorteSaldoInicialDia(contaId, dia = DIA_INICIO_RECORTE_EXTRATO) {
  const hit = entradaMapaDia(lerMapaBruto()[dia], contaId);
  return hit?.modo === 'valor' ? hit.valor : null;
}

export function gravarRecorteSaldoInicialDia(contaId, valor, dia = DIA_INICIO_RECORTE_EXTRATO) {
  if (!contaId || !dia) return;
  const n = roundToTwoDecimals(Number(valor));
  if (!Number.isFinite(n)) return;
  const mapa = lerMapaBruto();
  const diaMap = { ...(mapa[dia] || {}) };
  diaMap[contaId] = n;
  mapa[dia] = diaMap;
  gravarMapa(mapa);
}

export function gravarRecorteInalteradoDia(contaId, dia = DIA_INICIO_RECORTE_EXTRATO) {
  if (!contaId || !dia) return;
  const mapa = lerMapaBruto();
  const diaMap = { ...(mapa[dia] || {}) };
  diaMap[contaId] = MODO_INALTERADA;
  mapa[dia] = diaMap;
  gravarMapa(mapa);
}

/** Rótulo da sessão (não usar valor `alvo` do corte 06/11 — vários alvos são 0). */
function rotuloRecorteHeuristica(conta) {
  const nome = textoClassificacaoContaCorte(conta);
  const isGeral = conta.is_caixa_geral === true;
  const isPdv = conta.is_caixa_pdv === true;

  if (isGeral || (nome.includes('geral') && nome.includes('caixa'))) return 'Caixa Geral';
  if (isPdv || nome.includes('gaveta') || (nome.includes('pdv') && nome.includes('caixa')) || nome === 'caixa pdv') {
    return 'Caixa PDV';
  }
  if (nome.includes('brasil') || (nome.includes('banco') && nome.includes('brasil'))) return 'Banco do Brasil';
  if (nome.includes('pagbank') || (nome.includes('pag') && nome.includes('bank'))) return 'PagBank';
  return null;
}

export function rotuloRecorteSessaoParaConta(conta) {
  if (!conta) return null;
  const rotulo = rotuloRecorteHeuristica(conta);
  if (!rotulo || !(rotulo in RECORTE_EXTRATO_SESSAO.contas)) return null;
  return rotulo;
}

export function encontrarContaPorRotuloRecorte(contas = [], rotulo = '') {
  if (!rotulo) return null;
  const lista = (contas || []).filter((c) => c && c.ativo !== false);
  return lista.find((c) => rotuloRecorteSessaoParaConta(c) === rotulo) || null;
}

function valorSessaoParaConta(conta) {
  const rotulo = rotuloRecorteSessaoParaConta(conta);
  if (!rotulo) return null;
  return RECORTE_EXTRATO_SESSAO.contas[rotulo];
}

/** Conta das quatro do recorte (Geral, BB, PDV, PagBank). */
export function contaListadaNoRecorte(conta) {
  return valorSessaoParaConta(conta) != null;
}

/** @deprecated use contaListadaNoRecorte */
export function contaParticipaRecorteExtratoDia(conta, _dia = dataHoje()) {
  return contaListadaNoRecorte(conta) && recorteVisualExtratoAtivo();
}

export function passaVisibilidadeRecorteData(dataKeyYmd, conta = null) {
  if (!recorteVisualExtratoAtivo() || !dataKeyYmd) return true;
  if (dataKeyYmd >= DIA_INICIO_RECORTE_EXTRATO) return true;
  if (conta && contaListadaNoRecorte(conta)) return false;
  return true;
}

/** Fluxo geral: oculta lançamentos antes do dia de início do recorte. */
export function passaVisibilidadeRecorteFluxo(dataKeyYmd) {
  if (!recorteVisualExtratoAtivo() || !dataKeyYmd) return true;
  return dataKeyYmd >= DIA_INICIO_RECORTE_EXTRATO;
}

/** Remove cache legado (valores manuais/stale na v1). */
export function limparCacheRecorteExtratoLegado() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Sincroniza o dia da sessão no localStorage a partir do código (sem preservar valores antigos do dia).
 */
export function aplicarRecorteSessaoEmLocalStorage(contas = [], dia = RECORTE_EXTRATO_SESSAO.dia) {
  if (!dia) return;
  limparCacheRecorteExtratoLegado();
  const mapa = lerMapaBruto();
  const diaMap = {};
  for (const [rotulo, val] of Object.entries(RECORTE_EXTRATO_SESSAO.contas)) {
    const conta = encontrarContaPorRotuloRecorte(contas, rotulo);
    if (!conta?.id) continue;
    if (val === 'inalterada') diaMap[conta.id] = MODO_INALTERADA;
    else if (typeof val === 'number' && Number.isFinite(val)) {
      diaMap[conta.id] = roundToTwoDecimals(val);
    }
  }
  mapa[dia] = diaMap;
  gravarMapa(mapa);
}

export function resolverSaldoInicialRecorteExtrato({
  conta,
  saldoExtratoInicioDia = null,
  diaAnchor = DIA_INICIO_RECORTE_EXTRATO,
}) {
  if (!conta?.id) return null;
  const rotulo = rotuloRecorteSessaoParaConta(conta);
  if (!rotulo || !(rotulo in RECORTE_EXTRATO_SESSAO.contas)) return null;

  const sess = RECORTE_EXTRATO_SESSAO.contas[rotulo];
  if (typeof sess === 'number' && Number.isFinite(sess)) {
    return roundToTwoDecimals(sess);
  }

  const ls = entradaMapaDia(lerMapaBruto()[diaAnchor], conta.id);

  const saldoInalterada = saldoExtratoInicioDia != null && Number.isFinite(saldoExtratoInicioDia)
    ? roundToTwoDecimals(saldoExtratoInicioDia)
    : null;
  if (ls?.modo === 'inalterada' && saldoInalterada != null) return saldoInalterada;
  if (sess === 'inalterada' && saldoInalterada != null) return saldoInalterada;
  return null;
}

function dataKeyMovimentoGenerico(mov) {
  if (mov?.origem === 'movimento' || mov?.conta_id) {
    const raw = getDataMovimentoCaixa(mov);
    return raw ? toLocalDateKey(raw) : null;
  }
  return getDataAncoraFluxoKey(mov);
}

function montarMovimentosExtratoConta(conta, lancamentos = [], movimentosCaixa = []) {
  const lancamentosConta = filtrarLancamentosDaConta(conta, lancamentos);
  const movimentosConta = filtrarMovimentosDaConta(conta?.id, movimentosCaixa);
  const movimentosJaNoFinanceiro = idsMovimentosComLancamentoFinanceiro(lancamentosConta, movimentosConta);
  return [
    ...lancamentosConta.map((l) => ({ ...l, origem: 'lancamento' })),
    ...movimentosConta
      .filter((m) => !movimentosJaNoFinanceiro.has(String(m.id)))
      .filter((m) => !(m.tipo === 'Reforço' && m.lancamento_financeiro_id))
      .map((m) => ({ ...m, origem: 'movimento' })),
  ].filter((mov) => movimentoParticipaExtrato(mov, conta));
}

function diaAnteriorYmd(diaYmd) {
  const [y, m, d] = String(diaYmd).split('-').map(Number);
  return format(subDays(new Date(y, m - 1, d), 1), 'yyyy-MM-dd');
}

/** Líquido da conta entre dias inclusivos (após filtro de recorte visual). */
export function liquidoRecorteContaNoIntervalo(
  conta,
  lancamentos = [],
  movimentosCaixa = [],
  diaInicio,
  diaFim,
) {
  const todos = montarMovimentosExtratoConta(conta, lancamentos, movimentosCaixa);
  const noIntervalo = todos.filter((m) => {
    const k = dataKeyMovimentoGenerico(m);
    if (!k || k < diaInicio || k > diaFim) return false;
    return passaVisibilidadeRecorteData(k, conta);
  });
  const { entradas, saidas } = totaisEntradaSaidaMovimentos(noIntervalo, conta, {
    contasSel: conta?.id ? [conta.id] : null,
    todosLancamentos: lancamentos,
  });
  return roundToTwoDecimals(entradas - saidas);
}

function liquidoContaDesdeDia(
  conta,
  lancamentos = [],
  movimentosCaixa = [],
  diaInicio = DIA_INICIO_RECORTE_EXTRATO,
) {
  return liquidoRecorteContaNoIntervalo(
    conta,
    lancamentos,
    movimentosCaixa,
    diaInicio,
    '9999-12-31',
  );
}

/** Saldo ao fim do dia civil (cadeia do recorte de extrato). */
export function saldoRecorteFimDoDia(conta, diaYmd, lancs = [], movs = [], optsCorte = {}) {
  if (!recorteVisualExtratoAtivo() || !rotuloRecorteSessaoParaConta(conta)) return null;
  if (!diaYmd || diaYmd < DIA_INICIO_RECORTE_EXTRATO) return null;
  const saldoAntes = saldoCanonicoAntesRecorte(conta, lancs, movs, optsCorte);
  const ancora = resolverSaldoInicialRecorteExtrato({ conta, saldoExtratoInicioDia: saldoAntes });
  if (ancora == null) return null;
  const liquido = liquidoRecorteContaNoIntervalo(
    conta,
    lancs,
    movs,
    DIA_INICIO_RECORTE_EXTRATO,
    diaYmd,
  );
  return roundToTwoDecimals(ancora + liquido);
}

/** Saldo no instante anterior às movimentações do dia (abertura do palito T). */
export function saldoRecorteInicioDoDia(conta, diaYmd, lancs = [], movs = [], optsCorte = {}) {
  if (!recorteVisualExtratoAtivo() || !rotuloRecorteSessaoParaConta(conta)) return null;
  if (!diaYmd || diaYmd < DIA_INICIO_RECORTE_EXTRATO) return null;
  if (diaYmd === DIA_INICIO_RECORTE_EXTRATO) {
    const saldoAntes = saldoCanonicoAntesRecorte(conta, lancs, movs, optsCorte);
    return resolverSaldoInicialRecorteExtrato({ conta, saldoExtratoInicioDia: saldoAntes });
  }
  return saldoRecorteFimDoDia(conta, diaAnteriorYmd(diaYmd), lancs, movs, optsCorte);
}

/**
 * Saldo canónico no instante anterior ao primeiro movimento do dia de abertura do recorte.
 */
export function saldoCanonicoAntesRecorte(
  conta,
  lancs = [],
  movs = [],
  { mostrarHistoricoAnterior = false, dataCorteHistorico = null } = {},
) {
  const saldoAtual = !mostrarHistoricoAnterior && dataCorteHistorico
    ? calcularSaldoContaAposDataCorte(conta, lancs, movs, dataCorteHistorico)
    : calcularSaldoContaFinanceira(conta, lancs, movs);
  const liquidoDesde = liquidoContaDesdeDia(conta, lancs, movs);
  return roundToTwoDecimals(saldoAtual - liquidoDesde);
}

function saldoCanonicoFallbackConta(conta, lancs, movs, optsCorte) {
  if (!optsCorte.mostrarHistoricoAnterior && optsCorte.dataCorteHistorico) {
    return calcularSaldoContaAposDataCorte(conta, lancs, movs, optsCorte.dataCorteHistorico);
  }
  return calcularSaldoContaFinanceira(conta, lancs, movs);
}

/** Saldo actual para exibição com recorte (âncora da sessão + movimentos desde o dia de início). */
export function calcularSaldoAtualRecorteConta(
  conta,
  lancs = [],
  movs = [],
  optsCorte = {},
) {
  if (!recorteVisualExtratoAtivo()) return null;
  const rotulo = rotuloRecorteSessaoParaConta(conta);
  if (!rotulo || !(rotulo in RECORTE_EXTRATO_SESSAO.contas)) return null;

  const sess = RECORTE_EXTRATO_SESSAO.contas[rotulo];
  let saldoInicial = null;
  if (typeof sess === 'number' && Number.isFinite(sess)) {
    saldoInicial = roundToTwoDecimals(sess);
  } else if (sess === 'inalterada') {
    const saldoAntes = saldoCanonicoAntesRecorte(conta, lancs, movs, optsCorte);
    saldoInicial = resolverSaldoInicialRecorteExtrato({
      conta,
      saldoExtratoInicioDia: saldoAntes,
    });
  }
  if (saldoInicial == null) return null;

  const liquido = liquidoContaDesdeDia(conta, lancs, movs);
  return roundToTwoDecimals(saldoInicial + liquido);
}

export function calcularSaldoCarteiraComRecorte(
  contas = [],
  lancs = [],
  movs = [],
  optsCorte = {},
) {
  const mapa = calcularSaldosMapaComRecorteExtrato(contas, lancs, movs, optsCorte);
  if (!mapa) return null;
  return roundToTwoDecimals(
    contas.reduce((acc, c) => acc + (mapa[c.id] ?? 0), 0),
  );
}

/**
 * Mapa id → saldo para lista de contas: recorte nas 4 contas da sessão, canónico nas demais.
 */
export function calcularSaldosMapaComRecorteExtrato(
  contas = [],
  lancs = [],
  movs = [],
  optsCorte = {},
) {
  if (!recorteVisualExtratoAtivo()) return null;
  const map = {};
  const lista = contas || [];

  for (const rotulo of Object.keys(RECORTE_EXTRATO_SESSAO.contas)) {
    const contaSessao = encontrarContaPorRotuloRecorte(lista, rotulo);
    if (!contaSessao?.id) continue;
    const rec = calcularSaldoAtualRecorteConta(contaSessao, lancs, movs, optsCorte);
    if (rec != null) map[contaSessao.id] = rec;
  }

  for (const conta of lista) {
    if (map[conta.id] != null) continue;
    const rec = calcularSaldoAtualRecorteConta(conta, lancs, movs, optsCorte);
    if (rec != null) {
      map[conta.id] = rec;
      continue;
    }
  }

  for (const conta of lista) {
    if (map[conta.id] != null) continue;
    map[conta.id] = saldoCanonicoFallbackConta(conta, lancs, movs, optsCorte);
  }
  return map;
}

function deltaItemExtratoConta(item, conta) {
  if (!item || !conta) return 0;
  if (item.origem === 'movimento' || item.conta_id) {
    if (!movimentoParticipaExtrato(item, conta)) return 0;
    return deltaMovimentoCaixaSaldo(item);
  }
  return deltaLancamentoSaldoConta(conta, item);
}

export function anexarSaldoRecorteLinhasExtrato(items = [], { saldoInicialDia, conta }) {
  if (saldoInicialDia == null || !Number.isFinite(saldoInicialDia) || !items.length) {
    return items;
  }
  const cronologico = sortLancamentosPorCodigo(items, 'asc');
  let saldo = roundToTwoDecimals(saldoInicialDia);
  const saldoPorId = new Map();
  for (const item of cronologico) {
    saldo = roundToTwoDecimals(saldo + deltaItemExtratoConta(item, conta));
    const key = String(item.id ?? item.codigo_lancamento ?? '');
    if (key) saldoPorId.set(key, saldo);
  }
  return items.map((item) => {
    const key = String(item.id ?? item.codigo_lancamento ?? '');
    const saldoRecorteApos = key ? saldoPorId.get(key) : undefined;
    return saldoRecorteApos != null ? { ...item, saldoRecorteApos } : item;
  });
}

export function saldoRecorteFimDia(items = [], saldoInicialDia, conta) {
  if (saldoInicialDia == null || !Number.isFinite(saldoInicialDia)) return null;
  const comSaldo = anexarSaldoRecorteLinhasExtrato(items, { saldoInicialDia, conta });
  const cronologico = sortLancamentosPorCodigo(comSaldo, 'asc');
  const ultima = cronologico[cronologico.length - 1];
  if (ultima?.saldoRecorteApos != null) return ultima.saldoRecorteApos;
  return roundToTwoDecimals(saldoInicialDia);
}

/**
 * Aplica saldo do recorte por dia (>= dia início), encadeando dia a dia.
 * @returns {Map<string, { saldoInicial, saldoFinal }>}
 */
export function montarCadeiaRecortePorDia(
  diasExibicao = [],
  conta,
  normalizarItemsDia,
  { saldoCanonicoInicioRecorte = null } = {},
) {
  const map = new Map();
  if (!conta || !contaListadaNoRecorte(conta) || !recorteVisualExtratoAtivo()) return map;
  const ordenados = [...(diasExibicao || [])]
    .filter((d) => d.dia >= DIA_INICIO_RECORTE_EXTRATO)
    .sort((a, b) => a.dia.localeCompare(b.dia));
  let carry = null;
  for (const diaData of ordenados) {
    const ancoraInalterada = saldoCanonicoInicioRecorte != null && Number.isFinite(saldoCanonicoInicioRecorte)
      ? roundToTwoDecimals(saldoCanonicoInicioRecorte)
      : roundToTwoDecimals(diaData.saldoAnterior);
    const saldoInicial = carry ?? resolverSaldoInicialRecorteExtrato({
      conta,
      saldoExtratoInicioDia: ancoraInalterada,
    });
    if (saldoInicial == null) continue;
    const items = normalizarItemsDia(diaData) || [];
    const fim = items.length
      ? saldoRecorteFimDia(items, saldoInicial, conta)
      : roundToTwoDecimals(saldoInicial);
    map.set(diaData.dia, { saldoInicial, saldoFinal: fim ?? saldoInicial });
    carry = fim ?? saldoInicial;
  }
  return map;
}