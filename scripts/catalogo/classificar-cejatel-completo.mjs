#!/usr/bin/env node
/**
 * Classificação catálogo Cejatel (snapshot Woo → JSON B2B).
 * npm run catalogo:classificar-cejatel
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  classificarCejatel,
  labelTexturaExibicaoCejatel,
  resumirClassificacoesCejatel,
} from '../lib/classificarCejatel.mjs';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/cejatelSnapshot.mjs';
import { resolvePrecoCejatel, TABELA_CEJATEL_META } from '../lib/cejatelTabelaPrecos.mjs';

const OUT_DIR = path.join(process.cwd(), 'docs', 'imports-local', 'cejatel', 'classificacao');

function embalagemFromProd(p) {
  const m2 = p.m2_por_caixa;
  const caixasPalete = 48;
  const m2Palete = m2 != null ? Math.round(m2 * caixasPalete * 100) / 100 : null;
  return {
    m2_por_caixa: m2 ?? null,
    caixas_por_palete: caixasPalete,
    m2_por_palete: m2Palete,
    peso_kg_caixa: null,
    peso_kg_palete: null,
    embalagem_marca: 'cejatel',
    embalagem_fonte: 'woo-atributos',
  };
}

function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('cejatel')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Cejatel ausente. Rode: npm run catalogo:snapshot-cejatel');
    process.exit(1);
  }

  const rows = snapshot.produtos.map((p) => {
    const classif = classificarCejatel({
      tipo: p.tipo,
      acabamento: p.acabamento,
      titulo: p.titulo,
    });
    const emb = embalagemFromProd(p);
    const id = String(p.id);
    const { preco, faixa, motivo, preco_base: precoBase } = resolvePrecoCejatel(p, classif, {
      marcaNome: p.marca_nome,
    });
    return {
      codigo_tintao: id,
      descricao: p.titulo || '',
      lista: 'cejatel-completo',
      formato: p.formato || '',
      linha: classif.linha,
      subtipo: classif.subtipo,
      variante_lisa: classif.variante_lisa,
      rotulo: classif.rotulo,
      confianca: classif.confianca,
      motivo: classif.motivo,
      match_status: 'encontrado',
      match_score: 100,
      formigres_id: id,
      formigres_titulo: p.titulo || '',
      formigres_tipo: p.tipo || '',
      formigres_acabamento: p.acabamento || '',
      acabamento_label: classif.acabamento_label || '',
      textura_fabricante: String(p.acabamento_info || '').trim(),
      textura_label: labelTexturaExibicaoCejatel({
        acabamento_info: p.acabamento_info,
        acabamento: p.acabamento,
      }),
      referencia: p.referencia || '',
      local_uso: String(p.local_uso || '').trim(),
      marca_nome: p.marca_nome || 'Cejatel',
      preco_m2: preco,
      preco_base_formigres: precoBase ?? null,
      preco_faixa: faixa,
      preco_motivo: motivo || null,
      m2_por_caixa: emb.m2_por_caixa,
      caixas_por_palete: emb.caixas_por_palete,
      m2_por_palete: emb.m2_por_palete,
      peso_kg_caixa: emb.peso_kg_caixa,
      peso_kg_palete: emb.peso_kg_palete,
      embalagem_marca: emb.embalagem_marca,
      embalagem_fonte: emb.embalagem_fonte,
      imagem_url: p.imagem_url || '',
      produto_url: p.produto_url || '',
      unidade: '',
      total: null,
      pdf: '',
    };
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `cejatel-completo-${stamp}.json`);
  const comPreco = rows.filter((r) => r.preco_m2 != null).length;
  const faixaCount = {};
  for (const r of rows) {
    if (r.preco_faixa) faixaCount[r.preco_faixa] = (faixaCount[r.preco_faixa] || 0) + 1;
    else faixaCount.sem_preco = (faixaCount.sem_preco || 0) + 1;
  }
  const resumo = resumirClassificacoesCejatel(rows);
  const payload = {
    geradoEm: new Date().toISOString(),
    modo: 'cejatel-completo',
    fabricante: 'Cejatel',
    grupo: 'Grupo Cejatel',
    snapshot: snapshotPath('cejatel'),
    snapshotCount: snapshot.count || rows.length,
    comPreco,
    faixaCount,
    tabelaPrecos: TABELA_CEJATEL_META,
    itens: rows,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(JSON.stringify({
    ok: true,
    total: rows.length,
    comPreco,
    semPreco: rows.length - comPreco,
    faixaCount,
    json: jsonPath,
    resumo,
    tabela: TABELA_CEJATEL_META.tipo,
  }, null, 2));
}

main();