#!/usr/bin/env node
/**
 * Troca fotos “emprestadas” da irmã por ficha própria (Formigres/Carmelo/histórico).
 * Poucos casos: observação composicao_irmao sem ficha_historica, ou mesma URL da irmã.
 *
 * npm run catalogo:corrigir-fotos-emprestadas-pagleve
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseCsvFile, writeCsvFile, imagensJsonFromUrls } from '../lib/pagleveCsvIO.mjs';
import {
  buildFotoCtx,
  isFotoEmprestada,
  resolveFotoEmprestada,
} from '../lib/pagleveFotoResolver.mjs';

const ROOT = process.cwd();
const CSV_PATHS = [
  path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv'),
  path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv'),
  path.join(ROOT, 'files', 'pagleve', 'pagleve-catalogo-ativo.csv'),
];
const AUDIT = path.join(ROOT, 'files', 'pagleve', 'pagleve-fotos-emprestadas-audit.json');

function patchRow(row, fix) {
  if (fix.evidencia_url) row.evidencia_url = fix.evidencia_url;
  if (fix.fabricante_grupo) row.fabricante_grupo = fix.fabricante_grupo;
  if (fix.marca_no_site) row.marca_no_site = fix.marca_no_site;
  if (fix.clearBorrowed) {
    row.imagem_url = '';
    row.imagens_json = '';
  } else if (fix.imagem_url) {
    row.imagem_url = fix.imagem_url;
    const imgs = fix.imagens?.length ? fix.imagens : [fix.imagem_url];
    row.imagens_json = imagensJsonFromUrls(imgs);
  }
  if (!row.observacao.includes('foto_equalizada')) {
    row.observacao = [row.observacao, `foto_equalizada:${fix.fonte || 'script'}`].filter(Boolean).join('; ');
  }
  row.match_metodo = row.match_metodo?.replace(/^irmao_composto:/, 'foto_propria:') || row.match_metodo;
}

function updateCodigoInCsv(filePath, codigo, patchFn) {
  if (!fs.existsSync(filePath)) return false;
  const { headers, rows } = parseCsvFile(filePath);
  const idx = rows.findIndex((r) => String(r.codigo) === codigo);
  if (idx < 0) return false;
  patchFn(rows[idx]);
  writeCsvFile(filePath, headers, rows);
  return true;
}

async function main() {
  const ativoPath = CSV_PATHS[2];
  if (!fs.existsSync(ativoPath)) {
    console.error('Catálogo ativo em falta. Rode catalogo:filtrar-estoque-pagleve');
    process.exit(1);
  }
  const { rows: ativoRows } = parseCsvFile(ativoPath);
  const byCodigo = new Map(ativoRows.map((r) => [String(r.codigo), r]));
  const emprestadas = ativoRows.filter((r) => isFotoEmprestada(r, byCodigo));

  const ctx = await buildFotoCtx();
  const audit = [];

  for (const row of emprestadas) {
    const cod = String(row.codigo);
    const antes = { url: row.evidencia_url, img: row.imagem_url };
    const fix = await resolveFotoEmprestada(row, ctx);
    const patchFn = (r) => patchRow(r, fix);
    for (const p of CSV_PATHS) updateCodigoInCsv(p, cod, patchFn);
    audit.push({
      codigo: cod,
      modelo: row.modelo,
      antes,
      depois: { url: fix.evidencia_url || antes.url, img: fix.imagem_url || '' },
      fonte: fix.fonte,
      limpou_emprestada: Boolean(fix.clearBorrowed),
    });
  }

  fs.writeFileSync(AUDIT, `${JSON.stringify({ geradoEm: new Date().toISOString(), count: audit.length, audit }, null, 2)}\n`);
  console.log(
    JSON.stringify(
      { ok: true, emprestadas: audit.length, audit: AUDIT, codigos: audit.map((a) => a.codigo) },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});