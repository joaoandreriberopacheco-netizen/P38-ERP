#!/usr/bin/env node
import { requireP38SupabaseScriptClient } from './p38-supabase-script-client.mjs';
import {
  calcularSaldoAtualRecorteConta,
  calcularSaldoCarteiraComRecorte,
  recorteVisualExtratoAtivo,
  rotuloRecorteSessaoParaConta,
} from '../src/lib/extratoRecorteSaldo.js';
import { calcularSaldoContaAposDataCorte } from '../src/lib/saldoContaFinanceira.js';
import { dataHoje } from '../src/components/utils/dateUtils.jsx';

const { entities } = requireP38SupabaseScriptClient();
const opts = { mostrarHistoricoAnterior: false, dataCorteHistorico: '2026-11-06' };

const [contas, lancs, movs] = await Promise.all([
  entities.ContasFinanceiras.list(),
  entities.LancamentoFinanceiro.list(),
  entities.MovimentosCaixa.list(),
]);

const ativas = contas.filter((c) => c.ativo !== false);
console.log('dataHoje', dataHoje(), 'recorteAtivo', recorteVisualExtratoAtivo());

for (const c of ativas) {
  const rotulo = rotuloRecorteSessaoParaConta(c);
  const rec = calcularSaldoAtualRecorteConta(c, lancs, movs, opts);
  const canon = calcularSaldoContaAposDataCorte(c, lancs, movs, opts.dataCorteHistorico);
  if (rotulo || Math.abs(canon) > 100) {
    console.log(
      [c.nome, rotulo || '-', `rec=${rec}`, `canon=${canon.toFixed(2)}`].join(' | '),
    );
  }
}

const visiveis = ativas.filter((c) => {
  const r = rotuloRecorteSessaoParaConta(c);
  return r === 'Caixa Geral' || r === 'Banco do Brasil' || r === 'PagBank';
});

const somaRec = calcularSaldoCarteiraComRecorte(visiveis, lancs, movs, opts);
const somaCanon = visiveis.reduce(
  (acc, c) => acc + calcularSaldoContaAposDataCorte(c, lancs, movs, opts.dataCorteHistorico),
  0,
);
console.log('3 contas recorte', somaRec, 'canon', somaCanon.toFixed(2));