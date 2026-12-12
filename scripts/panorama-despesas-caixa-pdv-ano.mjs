#!/usr/bin/env node
/**
 * Panorama de despesas realizadas na conta Caixa PDV (ano civil).
 * Uso: node scripts/panorama-despesas-caixa-pdv-ano.mjs [--ano=2026] [--json]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';
import {
  classificarDespesaGavetaPdv,
  consolidarPorCategoria,
  isMovimentoInternoPdv,
} from './lib/classificarDespesaGavetaPdv.mjs';

const ano = Number(process.argv.find((a) => a.startsWith('--ano='))?.slice(6) || '2026');
const asJson = process.argv.includes('--json');

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function dataRef(l) {
  return (l.data_pagamento || l.data_vencimento || l.data_lancamento || '').slice(0, 10);
}

function isPago(l) {
  return l.status === 'Pago' || !!l.data_pagamento;
}

function isPdvConta(conta) {
  if (!conta) return false;
  if (conta.is_caixa_pdv === true) return true;
  if (String(conta.tipo || '') === 'Caixa PDV') return true;
  return /caixa\s*pdv/i.test(String(conta.nome || ''));
}

function isDespesaPdvCaixa(l) {
  const obs = String(l.observacoes || '');
  return obs.includes('Despesa registrada via PDV Caixa');
}

async function fetchAll(supabase, table, select, build) {
  const page = 1000;
  let from = 0;
  const rows = [];
  for (;;) {
    let q = supabase.from(table).select(select).range(from, from + page - 1);
    if (build) q = build(q);
    const { data, error } = await q;
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...data);
    if (data.length < page) break;
    from += page;
  }
  return rows;
}

async function main() {
  const supabase = requireP38SupabaseAdmin();
  const ini = `${ano}-01-01`;
  const fim = `${ano + 1}-01-01`;

  const contas = await fetchAll(supabase, 'contas_financeiras', 'id,nome,tipo,is_caixa_pdv,ativo');
  const pdvContas = contas.filter(isPdvConta);
  const pdvIds = new Set(pdvContas.map((c) => c.id));

  const despesas = await fetchAll(
    supabase,
    'lancamento_financeiro',
    'id,tipo,valor,categoria,descricao,conta_financeira_id,conta_financeira_nome,data_pagamento,data_vencimento,data_lancamento,status,observacoes,turno_caixa_id,tags',
    (q) => q.eq('tipo', 'Despesa').neq('status', 'Cancelado'),
  );

  const noAno = despesas.filter((l) => {
    if (!isPago(l)) return false;
    const d = dataRef(l);
    return d >= ini && d < fim;
  });

  const naContaPdv = noAno.filter((l) => pdvIds.has(l.conta_financeira_id));
  const viaObsPdv = noAno.filter((l) => isDespesaPdvCaixa(l));
  const viaObsForaConta = viaObsPdv.filter((l) => !pdvIds.has(l.conta_financeira_id));
  const movimentoInterno = naContaPdv.filter(isMovimentoInternoPdv);
  const operacionais = naContaPdv.filter((l) => !isMovimentoInternoPdv(l));
  const operacionaisViaPdv = operacionais.filter(isDespesaPdvCaixa);
  const operacionaisSemRotulo = operacionais.filter((l) => !isDespesaPdvCaixa(l));

  function agg(rows, keyFn) {
    const map = new Map();
    for (const l of rows) {
      const k = keyFn(l);
      const cur = map.get(k) || { qtd: 0, total: 0 };
      cur.qtd += 1;
      cur.total += Number(l.valor) || 0;
      map.set(k, cur);
    }
    return [...map.entries()]
      .map(([label, v]) => ({ label, qtd: v.qtd, total: round2(v.total) }))
      .sort((a, b) => b.total - a.total);
  }

  const porMes = agg(operacionais, (l) => dataRef(l).slice(0, 7)).sort((a, b) =>
    String(a.label).localeCompare(String(b.label)),
  );
  const porCategoria = agg(operacionais, (l) => (l.categoria || '').trim() || '(sem categoria)');
  const porMesOperacional = porMes;
  const porMesInterno = agg(movimentoInterno, (l) => dataRef(l).slice(0, 7)).sort((a, b) =>
    String(a.label).localeCompare(String(b.label)),
  );
  const topLinhas = [...operacionais]
    .sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0))
    .slice(0, 25)
    .map((l) => ({
      data: dataRef(l),
      valor: round2(l.valor),
      categoria: l.categoria,
      descricao: l.descricao,
      conta: l.conta_financeira_nome,
    }));

  const porDescricao = agg(operacionaisViaPdv, (l) => (l.descricao || '').trim().toLowerCase().slice(0, 80)).slice(
    0,
    30,
  );
  const semRotuloDescricao = agg(operacionaisSemRotulo, (l) =>
    (l.descricao || '').trim().toLowerCase().slice(0, 80),
  ).slice(0, 20);

  const totalOp = round2(operacionais.reduce((s, l) => s + (Number(l.valor) || 0), 0));
  const porCategoriaNegocio = consolidarPorCategoria(operacionais).map((row) => ({
    ...row,
    percentual: totalOp > 0 ? round2((row.total / totalOp) * 100) : 0,
  }));
  const diversos = operacionais.filter((l) => classificarDespesaGavetaPdv(l) === 'Diversos (revisar)');
  const diversosTop = agg(diversos, (l) => (l.descricao || '').trim().toLowerCase().slice(0, 80)).slice(0, 25);

  const report = {
    geradoEm: new Date().toISOString(),
    ano,
    contasCaixaPdv: pdvContas.map((c) => ({ id: c.id, nome: c.nome, ativo: c.ativo })),
    resumo: {
      despesasNaContaPdvBruto: {
        qtd: naContaPdv.length,
        total: round2(naContaPdv.reduce((s, l) => s + (Number(l.valor) || 0), 0)),
      },
      movimentoInternoTransferencias: {
        qtd: movimentoInterno.length,
        total: round2(movimentoInterno.reduce((s, l) => s + (Number(l.valor) || 0), 0)),
        nota: 'Recolhimentos/fechamento de turno para Caixa Geral — não entram no DRE.',
      },
      despesasOperacionaisGaveta: {
        qtd: operacionais.length,
        total: round2(operacionais.reduce((s, l) => s + (Number(l.valor) || 0), 0)),
        viaBotaoPdvCaixa: {
          qtd: operacionaisViaPdv.length,
          total: round2(operacionaisViaPdv.reduce((s, l) => s + (Number(l.valor) || 0), 0)),
        },
        semRotuloPdv: {
          qtd: operacionaisSemRotulo.length,
          total: round2(operacionaisSemRotulo.reduce((s, l) => s + (Number(l.valor) || 0), 0)),
        },
      },
      obsPdvMasContaDiferente: { qtd: viaObsForaConta.length, total: round2(viaObsForaConta.reduce((s, l) => s + (Number(l.valor) || 0), 0)) },
    },
    porMesOperacional,
    porMesMovimentoInterno: porMesInterno,
    porCategoriaOperacional: porCategoria,
    porCategoriaNegocio,
    diversosRevisarTop: diversosTop,
    descricoesViaPdvCaixa: porDescricao,
    descricoesSemRotuloPdv: semRotuloDescricao,
    maioresLancamentosOperacionais: topLinhas,
  };

  const outDir = join(process.cwd(), 'docs/audit');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, `panorama-despesas-caixa-pdv-${ano}.json`);
  writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`\nPanorama — Caixa PDV — ${ano}\n`);
  console.log('Contas PDV:', pdvContas.map((c) => c.nome).join(', ') || '(nenhuma)');
  const op = report.resumo.despesasOperacionaisGaveta;
  const interno = report.resumo.movimentoInternoTransferencias;
  console.log(
    'Despesas operacionais (gaveta):',
    op.qtd,
    'lanç., R$',
    op.total.toLocaleString('pt-BR'),
    `(botão PDV: R$ ${op.viaBotaoPdvCaixa.total.toLocaleString('pt-BR')}; sem rótulo: R$ ${op.semRotuloPdv.total.toLocaleString('pt-BR')})`,
  );
  console.log(
    'Movimento interno (transferências):',
    interno.qtd,
    'lanç., R$',
    interno.total.toLocaleString('pt-BR'),
  );
  console.log('\nOperacionais por mês:');
  console.table(porMesOperacional);
  console.log('\nConsolidado por categoria de negócio:');
  console.table(porCategoriaNegocio);
  console.log('\nGravado:', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});