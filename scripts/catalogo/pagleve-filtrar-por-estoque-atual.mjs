#!/usr/bin/env node
/**
 * Mantém no CSV de trabalho só itens com estoque > 0 na planilha SIAH mais recente.
 * A lista-mãe (PDF fábrica × PRE_OS) continua em pagleve-base-cruzada.csv.
 *
 * npm run catalogo:filtrar-estoque-pagleve
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  loadCodigosEstoquePagLeveAtivo,
  resolveEstoqueCasaIsraelPath,
} from '../lib/pagleveEstoqueCasaIsrael.mjs';

const ROOT = process.cwd();
const BASE_CSV = path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv');
const OUT_CSV = path.join(ROOT, 'files', 'pagleve', 'pagleve-catalogo-ativo.csv');
const OUT_META = path.join(ROOT, 'files', 'pagleve', 'pagleve-estoque-diff-meta.json');

function parseCsv(text) {
  const lines = text.replace(/\r\n/g, '\n').trim().split('\n');
  const headers = parseLine(lines[0]);
  return {
    headers,
    rows: lines.slice(1).map((line) => {
      const cols = parseLine(line);
      const o = {};
      headers.forEach((h, i) => {
        o[h] = cols[i] ?? '';
      });
      return o;
    }),
  };
}

function parseLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (c === ',' && !q) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function esc(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(filePath, headers, rows) {
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => esc(r[h] ?? '')).join(','));
  }
  fs.writeFileSync(filePath, `${lines.join('\n')}\n`);
}

async function main() {
  if (!fs.existsSync(BASE_CSV)) {
    console.error('Base cruzada em falta. Rode: npm run catalogo:montar-base-pagleve');
    process.exit(1);
  }
  const estoquePath = resolveEstoqueCasaIsraelPath();
  if (!estoquePath) {
    console.error('Planilha de estoque não encontrada em docs/ (ESTOQUE DE PISO*.xlsx ou CASA ISRAEL*.xlsx).');
    process.exit(1);
  }

  const { ativos, rows: estoqueMap, estoqueSavane } = await loadCodigosEstoquePagLeveAtivo();
  const { headers, rows } = parseCsv(fs.readFileSync(BASE_CSV, 'utf8'));

  const prevCodes = new Set(rows.map((r) => String(r.codigo || '').trim()));
  const kept = rows.filter((r) => ativos.has(String(r.codigo || '').trim()));
  const removed = rows.filter((r) => !ativos.has(String(r.codigo || '').trim()));
  const novosEstoque = [...ativos].filter((c) => !prevCodes.has(c)).sort((a, b) => Number(a) - Number(b));

  writeCsv(OUT_CSV, headers, kept);

  const meta = {
    geradoEm: new Date().toISOString(),
    estoque: path.basename(estoquePath),
    estoque_savane: estoqueSavane || null,
    base_cruzada: rows.length,
    catalogo_ativo: kept.length,
    sairam_do_catalogo: removed.length,
    codigos_removidos: removed.map((r) => r.codigo).sort((a, b) => Number(a) - Number(b)),
    novos_na_planilha_sem_base: novosEstoque.map((cod) => ({
      codigo: cod,
      descricao: estoqueMap.get(cod)?.descricao || '',
      qtd: estoqueMap.get(cod)?.qtd ?? null,
    })),
  };
  fs.writeFileSync(OUT_META, `${JSON.stringify(meta, null, 2)}\n`);

  console.log(
    JSON.stringify(
      {
        ok: true,
        estoque: meta.estoque,
        base: meta.base_cruzada,
        ativo: meta.catalogo_ativo,
        removidos: meta.sairam_do_catalogo,
        novos_so_estoque: meta.novos_na_planilha_sem_base.length,
        out: OUT_CSV,
        meta: OUT_META,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});