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

assert.ok(!mockStorage.has('p38-extrato-recorte-saldos-dia'), 'cache v1 removido');

const contasSóNome = [
  { id: 'cg2', nome: 'Caixa Geral', tipo: 'Caixa Físico', ativo: true },
];
assert.equal(
  mod.rotuloRecorteSessaoParaConta(contasSóNome[0]),
  'Caixa Geral',
  'identifica Caixa Geral pelo nome sem flag',
);

console.log('[test-extrato-recorte-saldo] OK');