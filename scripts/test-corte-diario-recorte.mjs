#!/usr/bin/env node
import assert from 'node:assert/strict';
import { montarCorteDiarioConta } from '../src/lib/corteDiarioMapa.js';
import { RECORTE_EXTRATO_SESSAO } from '../src/lib/extratoRecorteSaldo.js';

const dia = RECORTE_EXTRATO_SESSAO.dia;
const bb = { id: 'bb1', nome: 'Banco do Brasil', banco: 'BB', ativo: true };
const geral = { id: 'cg1', nome: 'Caixa Geral', is_caixa_geral: true, ativo: true };
const opts = { mostrarHistoricoAnterior: false, dataCorteHistorico: '2026-11-06' };

const lancs = [
  {
    id: 'pix',
    tipo: 'Receita',
    valor: 20,
    status: 'Pago',
    forma_pagamento: 'PIX',
    conta_financeira_id: 'bb1',
    data_pagamento: dia,
  },
  {
    id: 'geral-extra',
    tipo: 'Receita',
    valor: 999,
    status: 'Pago',
    conta_financeira_id: 'cg1',
    data_pagamento: dia,
  },
];

const palitoBb = montarCorteDiarioConta({
  conta: bb,
  lancamentos: lancs,
  movimentos: [],
  todosLancamentos: lancs,
  contasById: { bb1: bb, cg1: geral },
  dataInicio: dia,
  dataFim: dia,
  ...opts,
});

assert.equal(palitoBb.saldoInicial, 1049, 'BB abre com ancora 1049');
assert.equal(palitoBb.saldoFinal, 1069, 'BB fecha com PIX 20');
assert.equal(palitoBb.entradas.length, 1, 'só PIX no palito BB');

console.log('[test-corte-diario-recorte] OK');