/**
 * Recorte do extrato: saldo inicial informado para um dia (ex.: hoje),
 * com saldo após cada linha calculado a partir dessa âncora.
 */
import { dataHoje } from '@/components/utils/dateUtils';
import { normNomeContaCorte } from '@/lib/corteFinanceiroAbertura';
import { roundToTwoDecimals, sortLancamentosPorCodigo } from '@/lib/financialUtils';
import {
  deltaLancamentoSaldoConta,
  deltaMovimentoCaixaSaldo,
  movimentoParticipaExtrato,
} from '@/lib/saldoContaFinanceira';

const STORAGE_KEY = 'p38-extrato-recorte-saldos-dia';

/** Espelho operacional da sessão (voz) — ver docs/extrato-recorte-saldos-sessao.json */
export const RECORTE_EXTRATO_SESSAO = Object.freeze({
  dia: '2026-12-16',
  contas: Object.freeze({
    'Caixa Geral': 4354,
    'Banco do Brasil': 1049,
    'Caixa PDV': 'inalterada',
  }),
});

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
    /* ignore quota / private mode */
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

/** @returns {number|null} */
export function lerRecorteSaldoInicialDia(contaId, dia = dataHoje()) {
  const hit = entradaMapaDia(lerMapaBruto()[dia], contaId);
  return hit?.modo === 'valor' ? hit.valor : null;
}

export function gravarRecorteSaldoInicialDia(contaId, valor, dia = dataHoje()) {
  if (!contaId || !dia) return;
  const n = roundToTwoDecimals(Number(valor));
  if (!Number.isFinite(n)) return;
  const mapa = lerMapaBruto();
  const diaMap = { ...(mapa[dia] || {}) };
  diaMap[contaId] = n;
  mapa[dia] = diaMap;
  gravarMapa(mapa);
}

export function gravarRecorteInalteradoDia(contaId, dia = dataHoje()) {
  if (!contaId || !dia) return;
  const mapa = lerMapaBruto();
  const diaMap = { ...(mapa[dia] || {}) };
  diaMap[contaId] = MODO_INALTERADA;
  mapa[dia] = diaMap;
  gravarMapa(mapa);
}

/** Encontra conta pelo nome habitual (Caixa Geral, Banco do Brasil, Caixa PDV, …). */
export function encontrarContaPorRotuloRecorte(contas = [], rotulo = '') {
  const alvo = normNomeContaCorte(rotulo);
  if (!alvo) return null;
  const lista = (contas || []).filter((c) => c && c.ativo !== false);
  const porGeral = lista.find((c) => c.is_caixa_geral === true);
  if (alvo.includes('geral') && porGeral) return porGeral;
  const porPdv = lista.find((c) => c.is_caixa_pdv === true);
  if (alvo.includes('pdv') && porPdv) return porPdv;
  const porBrasil = lista.find((c) => normNomeContaCorte(c.nome).includes('brasil'));
  if (alvo.includes('brasil') && porBrasil) return porBrasil;
  return (
    lista.find((c) => normNomeContaCorte(c.nome) === alvo)
    || lista.find((c) => normNomeContaCorte(c.nome).includes(alvo))
    || null
  );
}

function valorSessaoParaConta(conta, dia = dataHoje()) {
  if (!conta || RECORTE_EXTRATO_SESSAO.dia !== dia) return null;
  for (const [rotulo, val] of Object.entries(RECORTE_EXTRATO_SESSAO.contas)) {
    const hit = encontrarContaPorRotuloRecorte([conta], rotulo);
    if (hit?.id === conta.id) return val;
  }
  return null;
}

/** Conta entra no recorte neste dia (sessão operacional ou localStorage). */
export function contaParticipaRecorteExtratoDia(conta, dia = dataHoje()) {
  if (!conta?.id || !dia) return false;
  const ls = entradaMapaDia(lerMapaBruto()[dia], conta.id);
  if (ls) return true;
  const sess = valorSessaoParaConta(conta, dia);
  return sess != null;
}

/**
 * Persiste na sessão do browser os valores acordados (por id de conta).
 */
export function aplicarRecorteSessaoEmLocalStorage(contas = [], dia = RECORTE_EXTRATO_SESSAO.dia) {
  if (!dia || RECORTE_EXTRATO_SESSAO.dia !== dia) return;
  for (const [rotulo, val] of Object.entries(RECORTE_EXTRATO_SESSAO.contas)) {
    const conta = encontrarContaPorRotuloRecorte(contas, rotulo);
    if (!conta?.id) continue;
    const existente = entradaMapaDia(lerMapaBruto()[dia], conta.id);
    if (existente) continue;
    if (val === 'inalterada') gravarRecorteInalteradoDia(conta.id, dia);
    else if (typeof val === 'number' && Number.isFinite(val)) {
      gravarRecorteSaldoInicialDia(conta.id, val, dia);
    }
  }
}

/**
 * Saldo no início do dia para o recorte.
 * @param {number} saldoExtratoInicioDia — saldoAnterior do extrato canónico
 * @returns {number|null}
 */
export function resolverSaldoInicialRecorteExtrato({
  conta,
  dia = dataHoje(),
  saldoExtratoInicioDia = null,
}) {
  if (!conta?.id || !contaParticipaRecorteExtratoDia(conta, dia)) return null;

  const ls = entradaMapaDia(lerMapaBruto()[dia], conta.id);
  if (ls?.modo === 'valor') return ls.valor;
  if (ls?.modo === 'inalterada') {
    return saldoExtratoInicioDia != null && Number.isFinite(saldoExtratoInicioDia)
      ? roundToTwoDecimals(saldoExtratoInicioDia)
      : null;
  }

  const sess = valorSessaoParaConta(conta, dia);
  if (typeof sess === 'number' && Number.isFinite(sess)) return roundToTwoDecimals(sess);
  if (sess === 'inalterada') {
    return saldoExtratoInicioDia != null && Number.isFinite(saldoExtratoInicioDia)
      ? roundToTwoDecimals(saldoExtratoInicioDia)
      : null;
  }
  return null;
}

function deltaItemExtratoConta(item, conta) {
  if (!item || !conta) return 0;
  if (item.origem === 'movimento' || item.conta_id) {
    if (!movimentoParticipaExtrato(item, conta)) return 0;
    return deltaMovimentoCaixaSaldo(item);
  }
  return deltaLancamentoSaldoConta(conta, item);
}

/**
 * Anexa `saldoRecorteApos` em cada item do dia.
 * `saldoInicialDia` = saldo no início do dia, antes da primeira movimentação cronológica.
 */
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

/** Saldo no fim do dia (última linha cronológica), ou abertura se sem movimentos. */
export function saldoRecorteFimDia(items = [], saldoInicialDia, conta) {
  if (saldoInicialDia == null || !Number.isFinite(saldoInicialDia)) return null;
  const comSaldo = anexarSaldoRecorteLinhasExtrato(items, { saldoInicialDia, conta });
  const cronologico = sortLancamentosPorCodigo(comSaldo, 'asc');
  const ultima = cronologico[cronologico.length - 1];
  if (ultima?.saldoRecorteApos != null) return ultima.saldoRecorteApos;
  return roundToTwoDecimals(saldoInicialDia);
}