#!/usr/bin/env node
/**
 * Marca como inactivos os SKUs marcados «EXCLUIR» no Supercharger (descontinuados).
 *
 *   node scripts/descontinuar-supercharger-excluir.mjs [--xlsx path] [--sheet nome]
 *   node scripts/descontinuar-supercharger-excluir.mjs --apply
 */
import path from 'node:path';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';

loadDotEnvFiles();

const COMP_COLS = ['comp1', 'comp2', 'comp3'];
const TEXT_COLS = ['descricao_concatenada', 'novo_sku', 'sku_atual', 'observacao'];

function cellStr(cell) {
  if (!cell || cell.value == null) return '';
  const v = cell.value;
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

function rowMarkedExcluir(row, colIndex, pick) {
  if (normExcluir(pick(row, 'comp1')) === 'EXCLUIR') return true;
  for (const key of [...COMP_COLS, ...TEXT_COLS]) {
    if (normExcluir(pick(row, key)) === 'EXCLUIR') return true;
  }
  return false;
}

function normExcluir(s) {
  return String(s ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

async function loadExcluirCodigos(xlsxPath, sheetName) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws =
    (sheetName && wb.getWorksheet(sheetName))
    || wb.getWorksheet('Supercharger P38')
    || wb.worksheets[0];

  const colIndex = {};
  ws.getRow(1).eachCell((cell, col) => {
    const key = cellStr(cell).toLowerCase().replace(/\s+/g, '_');
    if (key) colIndex[key] = col;
  });
  const pick = (row, key) => {
    const col = colIndex[key];
    if (!col) return '';
    return cellStr(row.getCell(col));
  };

  const out = [];
  ws.eachRow((row, rowNum) => {
    if (rowNum === 1) return;
    const codigo = pick(row, 'codigo_interno').toUpperCase();
    if (!codigo) return;
    if (!rowMarkedExcluir(row, colIndex, pick)) return;
    out.push({
      codigo,
      comp1: pick(row, 'comp1'),
      descricao: pick(row, 'descricao_concatenada'),
    });
  });
  return out;
}

async function main() {
  const argv = process.argv.slice(2);
  let xlsx = path.join(process.cwd(), 'docs/exports/P38-supercharger.xlsx');
  let sheet = '';
  let apply = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--xlsx' && argv[i + 1]) xlsx = argv[++i];
    else if (argv[i] === '--sheet' && argv[i + 1]) sheet = argv[++i];
    else if (argv[i] === '--apply') apply = true;
  }

  const rows = await loadExcluirCodigos(path.resolve(xlsx), sheet);
  console.log('[supercharger-excluir]', {
    xlsx: path.resolve(xlsx),
    skus_marcados: rows.length,
    apply,
  });

  if (!rows.length) {
    console.log('Nenhum SKU com EXCLUIR no Supercharger.');
    return;
  }

  const supabase = requireP38SupabaseAdmin();
  const codigos = rows.map((r) => r.codigo);
  const { data: produtos, error } = await supabase
    .from('produto')
    .select('id,codigo_interno,nome,ativo,estoque_atual,tags')
    .in('codigo_interno', codigos);
  if (error) throw new Error(error.message);

  const byCod = new Map((produtos || []).map((p) => [String(p.codigo_interno).toUpperCase(), p]));

  for (const row of rows) {
    const p = byCod.get(row.codigo);
  const estoque = p ? Number(p.estoque_atual) || 0 : null;
    console.log(
      `\n${row.codigo}  ${row.descricao || row.comp1 || 'EXCLUIR'}${
        p ? (p.ativo === false ? '  [já inactivo]' : '') : '  [sem cadastro Supabase]'
      }${estoque > 0 ? `  ⚠ estoque=${estoque}` : ''}`,
    );
  }

  const toInactivate = rows
    .map((r) => ({ row: r, p: byCod.get(r.codigo) }))
    .filter(({ p }) => p && p.ativo !== false);

  if (!apply) {
    console.log(`\nDry-run: ${toInactivate.length} produto(s) passariam a inactivo. Use --apply.`);
    return;
  }

  let ok = 0;
  for (const { row, p } of toInactivate) {
    const tags = new Set((p.tags || []).map((t) => String(t).trim()).filter(Boolean));
    tags.add('descontinuado');
    tags.add('supercharger:excluir');
    const { error: upErr } = await supabase
      .from('produto')
      .update({ ativo: false, tags: [...tags] })
      .eq('id', p.id);
    if (upErr) {
      console.error('Falha', row.codigo, upErr.message);
    } else ok += 1;
  }
  console.log(`\nSupabase: ${ok} inactivados, ${rows.length - toInactivate.length} já inactivos/ausentes.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});