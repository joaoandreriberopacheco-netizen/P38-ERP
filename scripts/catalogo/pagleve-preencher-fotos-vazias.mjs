#!/usr/bin/env node
/**
 * Preenche itens do catálogo ativo sem imagem_url (Lume, Rocha, Formigres, Carmelo, og:image).
 *
 * npm run catalogo:preencher-fotos-vazias-pagleve
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseCsvFile, writeCsvFile, imagensJsonFromUrls } from '../lib/pagleveCsvIO.mjs';
import {
  buildFotoCtx,
  isFotoVazia,
  resolveFotoVazia,
} from '../lib/pagleveFotoResolver.mjs';

const ROOT = process.cwd();
const CSV_PATHS = [
  path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv'),
  path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv'),
  path.join(ROOT, 'files', 'pagleve', 'pagleve-catalogo-ativo.csv'),
];
const AUDIT = path.join(ROOT, 'files', 'pagleve', 'pagleve-fotos-vazias-audit.json');

function patchRow(row, fix) {
  if (fix.evidencia_url && !row.evidencia_url?.startsWith('http')) row.evidencia_url = fix.evidencia_url;
  if (fix.fabricante_grupo && !row.fabricante_grupo) row.fabricante_grupo = fix.fabricante_grupo;
  if (fix.marca_no_site && !row.marca_no_site) row.marca_no_site = fix.marca_no_site;
  if (fix.imagem_url) {
    row.imagem_url = fix.imagem_url;
    const imgs = fix.imagens?.length ? fix.imagens : [fix.imagem_url];
    row.imagens_json = imagensJsonFromUrls(imgs);
    if (!row.observacao.includes('foto_preenchida')) {
      row.observacao = [row.observacao, `foto_preenchida:${fix.fonte || 'script'}`].filter(Boolean).join('; ');
    }
  }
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
    console.error('Catálogo ativo em falta.');
    process.exit(1);
  }
  const { rows: ativoRows } = parseCsvFile(ativoPath);
  const vazias = ativoRows.filter((r) => isFotoVazia(r));

  const ctx = await buildFotoCtx();
  const audit = [];

  for (const row of vazias) {
    const cod = String(row.codigo);
    const fix = await resolveFotoVazia(row, ctx);
    audit.push({
      codigo: cod,
      modelo: row.modelo,
      evidencia: row.evidencia_url,
      ok: Boolean(fix?.imagem_url),
      fonte: fix?.fonte || null,
      imagem: fix?.imagem_url?.slice(0, 80) || '',
    });
    if (!fix?.imagem_url) continue;
    const patchFn = (r) => patchRow(r, fix);
    for (const p of CSV_PATHS) updateCodigoInCsv(p, cod, patchFn);
  }

  const preenchidas = audit.filter((a) => a.ok).length;
  fs.writeFileSync(
    AUDIT,
    `${JSON.stringify({ geradoEm: new Date().toISOString(), vazias: vazias.length, preenchidas, audit }, null, 2)}\n`,
  );
  console.log(JSON.stringify({ ok: true, vazias: vazias.length, preenchidas, audit: AUDIT }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});