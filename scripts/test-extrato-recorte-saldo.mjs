#!/usr/bin/env node
/**
 * Valida âncoras do recorte de extrato (sem Supabase).
 */
import assert from 'node:assert/strict';

const mockStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (mockStorage.has(k) ? mockStorage.get(k) : null),
  setItem: (k, v) => mockStorage.set(k, String(v)),
  removeItem: (k) => mockStorage.delete(k),
};

const mod = await import('../src/lib/extratoRecorteSaldo.js');

const { RECORTE_EXTRATO_SESSAO } = mod;

const contas = [
  { id: 'cg1', nome: 'Caixa Geral', is_caixa_geral: true, ativo: true },
  { id: 'bb1', nome: 'Banco do Brasil', banco: 'BB', ativo: true },
  { id: 'pdv1', nome: 'Caixa PDV', is_caixa_pdv: true, ativo: true },
  { id: 'pg1', nome: 'PagBank', ativo: true },
];

// Stale v1 cache must not override session anchors
mockStorage.set('p38-extrato-recorte-saldos-dia', JSON.stringify({
  [RECORTE_EXTRATO_SESSAO.dia]: {
    cg1: 9606,
    bb1: 90006,
    pg1: 88888,
  },
}));

mod.aplicarRecorteSessaoEmLocalStorage(contas);

const geral = mod.encontrarContaPorRotuloRecorte(contas, 'Caixa Geral');
const bb = mod.encontrarContaPorRotuloRecorte(contas, 'Banco do Brasil');
const pag = mod.encontrarContaPorRotuloRecorte(contas, 'PagBank');
const pdv = mod.encontrarContaPorRotuloRecorte(contas, 'Caixa PDV');

assert.equal(mod.resolverSaldoInicialRecorteExtrato({ conta: geral }), 4354, 'Caixa Geral ancora 4354');
assert.equal(mod.resolverSaldoInicialRecorteExtrato({ conta: bb }), 1049, 'BB ancora 1049');
assert.equal(mod.resolverSaldoInicialRecorteExtrato({ conta: pag }), 0, 'PagBank ancora 0');
assert.equal(mod.resolverSaldoInicialRecorteExtrato({ conta: pdv }), 0, 'Caixa PDV abre o dia zerado');

const saldoComMovs = mod.calcularSaldoAtualRecorteConta(geral, [], []);
assert.equal(saldoComMovs, 4354, 'sem movimentos = só âncora');

const mapaSaldos = mod.calcularSaldosMapaComRecorteExtrato(contas, [], [], {
  mostrarHistoricoAnterior: false,
  dataCorteHistorico: '2026-11-06',
});
assert.equal(mapaSaldos[geral.id], 4354, 'mapa recorte: Geral âncora (não saldo canónico)');
assert.equal(mapaSaldos[bb.id], 1049, 'mapa recorte: BB âncora');
assert.equal(mapaSaldos[pag.id], 0, 'mapa recorte: PagBank âncora');
assert.equal(mapaSaldos[pdv.id], 0, 'mapa recorte: PDV zerado');

const somaRecorte = mod.calcularSaldoCarteiraComRecorte(contas, [], [], {
  mostrarHistoricoAnterior: false,
  dataCorteHistorico: '2026-11-06',
});
assert.equal(somaRecorte, 4354 + 1049 + 0 + 0, 'soma carteira = soma âncoras sem movimentos');

assert.ok(!mockStorage.has('p38-extrato-recorte-saldos-dia'), 'cache v1 removido');

const contasSóNome = [
  { id: 'cg2', nome: 'Caixa Geral', tipo: 'Caixa Físico', ativo: true },
];
assert.equal(
  mod.rotuloRecorteSessaoParaConta(contasSóNome[0]),
  'Caixa Geral',
  'identifica Caixa Geral pelo nome sem flag',
);

// Lançamento noutra conta não deve inflar o saldo recorte do BB
const lancsBarulho = [
  {
    id: 'x1',
    tipo: 'Receita',
    valor: 1620.86,
    status: 'Pago',
    conta_financeira_id: 'cg1',
    data_pagamento: '2026-12-16',
  },
  {
    id: 'x2',
    tipo: 'Receita',
    valor: 20,
    status: 'Pago',
    forma_pagamento: 'PIX',
    conta_financeira_id: 'bb1',
    data_pagamento: '2026-12-16',
  },
];
const bbSaldo = mod.calcularSaldoAtualRecorteConta(bb, lancsBarulho, []);
assert.equal(bbSaldo, 1069, 'BB = ancora 1049 + PIX 20 (ignora receita do Geral)');

console.log('[test-extrato-recorte-saldo] OK');