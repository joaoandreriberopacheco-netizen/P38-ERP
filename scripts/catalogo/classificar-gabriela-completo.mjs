#!/usr/bin/env node
/**
 * Classificação catálogo Gabriella (snapshot → JSON B2B).
 * npm run catalogo:classificar-gabriela
 */
import fs from 'node:fs';
import path from 'node:path';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/gabrielaSnapshot.mjs';
import { labelUsoGabriela } from '../lib/classificarGabriela.mjs';
import { resolveEmbalagemGabriella } from '../lib/gabriellaEmbalagem.mjs';
import { resolveGabriellaSuperficieAcabamento } from '../lib/gabrielaCatalog.mjs';
import { resolvePrecoGabriella, TABELA_GABRIELLA_META } from '../lib/gabriellaTabelaPrecos.mjs';

const OUT_DIR = path.join(process.cwd(), 'docs', 'imports-local', 'gabriela', 'classificacao');

function embalagemFromProd(p) {
  const emb = resolveEmbalagemGabriella(p);
  return {
    m2_por_caixa: emb.m2_por_caixa ?? null,
    caixas_por_palete: emb.caixas_por_palete ?? null,
    m2_por_palete: emb.m2_por_palete ?? null,
    peso_kg_caixa: emb.peso_kg_caixa ?? null,
    peso_kg_palete: emb.peso_kg_palete ?? null,
    pecas_por_caixa: p.pecas_por_caixa ?? null,
    embalagem_marca: emb.embalagem_marca,
    embalagem_fonte: emb.embalagem_fonte,
  };
}

function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('gabriela')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Gabriella ausente. Rode: npm run catalogo:snapshot-gabriela');
    process.exit(1);
  }

  const colecoesLabel = {};
  const rows = snapshot.produtos.map((p) => {
    const emb = embalagemFromProd(p);
    const id = String(p.id);
    const linha = p.tipo_linha === 'retificada' ? 'retificada' : 'bold';
    const { preco, faixa, motivo, preco_base: precoBase } = resolvePrecoGabriella(p, linha);
    const colecao = String(p.colecao || p.marca_nome || 'Gabriella').trim();
    colecoesLabel[p.colecao_slug || colecao] = colecao;
    const usoLabel = labelUsoGabriela(p.local_uso);
    const superficieAcab = resolveGabriellaSuperficieAcabamento({
      tech: p.tech || {},
      titulo: p.titulo || '',
      acabamentoField: p.acabamento_borda || p.tech?.Acabamento || '',
    });
    return {
      codigo_tintao: id,
      descricao: p.titulo || '',
      descricao_erp: p.codigo || '',
      lista: 'gabriela-completo',
      colecao,
      colecao_slug: p.colecao_slug || '',
      formato: p.formato || '',
      linha,
      subtipo: p.material || '',
      variante_lisa: null,
      rotulo: colecao,
      confianca: 'alta',
      motivo: 'snapshot-gabcer',
      match_status: 'encontrado',
      match_score: 100,
      formigres_id: id,
      formigres_titulo: p.titulo || '',
      formigres_tipo: p.categoria || '',
      formigres_acabamento: superficieAcab,
      acabamento_label: superficieAcab,
      tipologia: superficieAcab,
      textura_fabricante: superficieAcab || p.acabamento_info || '',
      textura_label: superficieAcab || p.acabamento_info || '',
      referencia: p.codigo || id,
      local_uso: String(p.local_uso || '').trim(),
      pei_uso: usoLabel.codes,
      pei_uso_label: usoLabel.label,
      marca_nome: colecao,
      fabricante_grupo: 'Gabriella',
      preco_m2: preco,
      preco_base_formigres: precoBase ?? null,
      preco_faixa: faixa,
      preco_motivo: motivo || null,
      m2_por_caixa: emb.m2_por_caixa,
      pecas_por_caixa: emb.pecas_por_caixa,
      caixas_por_palete: emb.caixas_por_palete,
      m2_por_palete: emb.m2_por_palete,
      peso_kg_caixa: emb.peso_kg_caixa,
      peso_kg_palete: emb.peso_kg_palete,
      embalagem_marca: emb.embalagem_marca,
      embalagem_fonte: emb.embalagem_fonte,
      imagem_url: p.imagem_url || '',
      imagens: (p.images || []).map((url, i) => ({
        url,
        tipo: /ambiente/i.test(url) ? 'ambiente' : i === 0 ? 'principal' : 'face',
      })),
      produto_url: p.produto_url || '',
      unidade: 'm2',
      total: null,
      pdf: '',
    };
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `gabriela-completo-${stamp}.json`);
  const comPreco = rows.filter((r) => r.preco_m2 != null).length;
  const payload = {
    geradoEm: new Date().toISOString(),
    modo: 'gabriela-completo',
    fabricante: 'Gabriella Revestimentos',
    grupo: 'Gabriella',
    snapshot: snapshotPath('gabriela'),
    snapshotCount: snapshot.count || rows.length,
    tabelaPrecos: TABELA_GABRIELLA_META,
    comPreco,
    colecoesLabel,
    itens: rows,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(
    JSON.stringify(
      {
        ok: true,
        total: rows.length,
        comPreco,
        comEmbalagem: rows.filter((r) => r.m2_por_caixa != null).length,
        colecoes: Object.keys(colecoesLabel).length,
        json: jsonPath,
      },
      null,
      2,
    ),
  );
}

main();