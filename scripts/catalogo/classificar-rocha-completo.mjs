#!/usr/bin/env node
/**
 * Classificação catálogo Grupo Rocha.
 * npm run catalogo:classificar-rocha
 */
import fs from 'node:fs';
import path from 'node:path';
import { classificarRocha, resumirClassificacoesRocha } from '../lib/rochaClassificar.mjs';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/rochaSnapshot.mjs';
import { resolveEmbalagemRocha } from '../lib/rochaEmbalagem.mjs';
import { resolvePrecoRocha, TABELA_ROCHA_META } from '../lib/rochaTabelaPrecos.mjs';
import { rochaMaterialLabel } from '../lib/rochaPortalPagina.mjs';

const OUT_DIR = path.join(process.cwd(), 'docs', 'imports-local', 'rocha', 'classificacao');

function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('rocha')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Rocha ausente. Rode: npm run catalogo:snapshot-rocha');
    process.exit(1);
  }

  const rows = snapshot.produtos.map((p) => {
    const classif = classificarRocha(p);
    const id = String(p.id);
    const { preco, faixa, motivo, preco_base: precoBase } = resolvePrecoRocha(p, classif);
    const emb = resolveEmbalagemRocha(p);
    return {
      codigo_tintao: id,
      descricao: p.titulo || '',
      lista: 'rocha-completo',
      formato: p.formato || '',
      linha: classif.linha,
      linha_colecao: classif.linha_colecao,
      linha_label: classif.linha_label,
      linha_rt: classif.linha_rt,
      subtipo: classif.subtipo,
      variante_lisa: classif.variante_lisa,
      rotulo: classif.rotulo,
      confianca: classif.confianca,
      motivo: classif.motivo,
      match_status: 'encontrado',
      match_score: 100,
      formigres_id: id,
      formigres_titulo: p.titulo || '',
      catalogo_nome_modelo: p.nome_modelo || String(p.titulo || '').replace(/\s*·\s*\d+\s*[x×]\s*\d+\s*$/i, '').trim(),
      formigres_tipo: p.categoria || rochaMaterialLabel(classif.material_portal),
      formigres_acabamento: p.acabamento || '',
      acabamento_label: classif.acabamento_label || '',
      tipologia: p.tipologia || '',
      textura_fabricante: p.tipologia || p.superficie || '',
      textura_label: classif.textura_label || '',
      referencia: p.referencia || id,
      marca_nome: 'Grupo Rocha',
      fabricante_grupo: 'Grupo Rocha',
      material_portal: p.material_portal || classif.material_portal,
      produto_url: p.produto_url || '',
      local_uso: p.local_uso || '',
      pei_uso: p.pei_uso || '',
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
      embalagem_fonte: emb.embalagem_fonte || null,
    };
  });

  const resumo = resumirClassificacoesRocha(rows);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `rocha-completo-${stamp}.json`);
  const payload = {
    modo: 'rocha-completo',
    gerado_em: new Date().toISOString(),
    snapshot: snapshot.exportedAt,
    tabela: TABELA_ROCHA_META,
    resumo,
    itens: rows,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, jsonPath, resumo }, null, 2));
}

main();