#!/usr/bin/env node
/**
 * Classificação catálogo Savane (portfolio P38).
 *
 * npm run catalogo:classificar-savane
 */
import fs from 'node:fs';
import path from 'node:path';
import { classificarSavane, resumirClassificacoesSavane } from '../lib/savaneClassificar.mjs';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/savaneSnapshot.mjs';
import { resolvePrecoSavane, TABELA_SAVANE_META } from '../lib/savaneTabelaPrecos.mjs';
import { resolveEmbalagemSavane } from '../lib/savaneEmbalagem.mjs';

const OUT_DIR = path.join(process.cwd(), 'docs', 'imports-local', 'savane', 'classificacao');

function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('savane')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Savane ausente. Rode: npm run catalogo:snapshot-savane');
    process.exit(1);
  }

  const rows = snapshot.produtos.map((p) => {
    const classif = classificarSavane(p);
    const id = String(p.id);
    const { preco, faixa, motivo, preco_base: precoBase } = resolvePrecoSavane(p, classif);
    const emb = resolveEmbalagemSavane(p);

    return {
      codigo_tintao: id,
      descricao: p.titulo || '',
      lista: 'savane-completo',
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
      formigres_tipo: p.tipo || p.categoria || '',
      formigres_acabamento: p.acabamento || '',
      acabamento_label: classif.acabamento_label || '',
      tipologia: p.tipologia || '',
      textura_fabricante: p.tipologia || p.superficie || '',
      textura_label: classif.textura_label || classif.acabamento_label || '',
      referencia: p.referencia || p.sku || '',
      marca_nome: 'Savane',
      local_uso: p.local_uso || '',
      preco_m2: preco,
      preco_base_formigres: precoBase ?? null,
      preco_faixa: faixa,
      preco_motivo: motivo || null,
      m2_por_caixa: emb.m2_por_caixa,
      caixas_por_palete: emb.caixas_por_palete,
      m2_por_palete: emb.m2_por_palete,
      pecas_por_caixa: emb.pecas_por_caixa,
      peso_kg_caixa: emb.peso_kg_caixa,
      peso_kg_palete: emb.peso_kg_palete,
      embalagem_marca: emb.embalagem_marca,
      embalagem_fonte: emb.embalagem_fonte || null,
      unidade: '',
      total: null,
      pdf: '',
    };
  });

  const comPreco = rows.filter((r) => r.preco_m2 != null).length;
  const resumo = resumirClassificacoesSavane(rows);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `savane-completo-${stamp}.json`);
  const resumoPath = path.join(OUT_DIR, `savane-completo-${stamp}-resumo.json`);

  const payload = {
    geradoEm: new Date().toISOString(),
    modo: 'savane-completo',
    fabricante: 'Savane',
    portfolio: true,
    snapshot: snapshotPath('savane'),
    snapshotCount: snapshot.count || rows.length,
    tabelaPrecos: TABELA_SAVANE_META,
    comPreco,
    itens: rows,
    resumo,
  };

  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2));
  fs.writeFileSync(resumoPath, JSON.stringify({ geradoEm: payload.geradoEm, resumo, comPreco }, null, 2));
  console.log(JSON.stringify({ ok: true, jsonPath, total: rows.length, comPreco, resumo }, null, 2));
}

main();