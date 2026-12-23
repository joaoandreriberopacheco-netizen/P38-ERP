#!/usr/bin/env node
/**
 * Classificação catálogo Alfagrês.
 * npm run catalogo:classificar-alfagres
 */
import fs from 'node:fs';
import path from 'node:path';
import { classificarAlfagres, resumirClassificacoesAlfagres } from '../lib/alfagresClassificar.mjs';
import { resolveAlfagresLogisticaPreco } from '../lib/alfagresLogisticaPreco.mjs';
import { TABELA_ALFAGRES_META } from '../lib/alfagresTabelaPrecos.mjs';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/alfagresSnapshot.mjs';

const OUT_DIR = path.join(process.cwd(), 'docs', 'imports-local', 'alfagres', 'classificacao');

function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('alfagres')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Alfagrês ausente. Rode: npm run catalogo:snapshot-alfagres');
    process.exit(1);
  }

  const rows = snapshot.produtos.map((p) => {
    const classif = classificarAlfagres(p);
    const id = String(p.id);
    const { emb, preco: precoHit } = resolveAlfagresLogisticaPreco(p, classif);
    const { preco, faixa, motivo, preco_base: precoBase } = precoHit;
    return {
      codigo_tintao: id,
      descricao: p.titulo || '',
      lista: 'alfagres-completo',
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
      catalogo_nome_modelo:
        p.nome_modelo ||
        String(p.titulo || '').replace(/\s*·\s*\d+\s*[x×]\s*\d+\s*$/i, '').trim(),
      formigres_tipo: p.categoria || 'Cerâmica',
      formigres_acabamento: p.acabamento || '',
      acabamento_label: classif.acabamento_label || '',
      tipologia: classif.textura_label,
      textura_fabricante: classif.linha_colecao,
      textura_label: classif.textura_label,
      referencia: p.referencia || id,
      marca_nome: 'Alfagrês',
      fabricante_grupo: 'Arbecerâmica',
      material_portal: p.material_portal || 'ceramica',
      produto_url: p.produto_url || '',
      local_uso: p.local_uso || '',
      pei_uso: classif.pei_uso || '',
      preco_m2: preco,
      preco_base_formigres: precoBase ?? preco ?? null,
      preco_faixa: faixa,
      preco_motivo: motivo || null,
      m2_por_caixa: emb.m2_por_caixa,
      caixas_por_palete: emb.caixas_por_palete,
      m2_por_palete: emb.m2_por_palete,
      peso_kg_caixa: emb.peso_kg_caixa,
      peso_kg_palete: emb.peso_kg_palete,
      kg_por_m2: emb.kg_por_m2 ?? null,
      embalagem_marca: emb.embalagem_marca,
      embalagem_fonte: emb.embalagem_fonte || null,
    };
  });

  const resumo = resumirClassificacoesAlfagres(rows);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `alfagres-completo-${stamp}.json`);
  const payload = {
    modo: 'alfagres-completo',
    exportedAt: new Date().toISOString(),
    fabricante: 'alfagres',
    tabela_preco: TABELA_ALFAGRES_META,
    itens: rows,
    resumo,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, jsonPath, resumo }, null, 2));
}

main();