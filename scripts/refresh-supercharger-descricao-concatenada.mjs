#!/usr/bin/env node
/**
 * Recalcula `descricao_concatenada` = comp1 + comp2 + comp3 no Supercharger P38.
 *
 *   node scripts/refresh-supercharger-descricao-concatenada.mjs --xlsx docs/exports/P38-supercharger.xlsx
 *   node scripts/refresh-supercharger-descricao-concatenada.mjs --xlsx ... --apply
 */
import path from 'node:path';
import ExcelJS from 'exceljs';

function parseArgs(argv) {
  const out = { xlsx: '', apply: false };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--apply') out.apply = true;
    else if (argv[i] === '--xlsx' && argv[i + 1]) out.xlsx = argv[++i];
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.xlsx) {
    console.error('Uso: --xlsx <P38-supercharger.xlsx> [--apply]');
    process.exit(1);
  }
  const xlsxPath = path.resolve(args.xlsx);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.getWorksheet('Supercharger P38');
  if (!ws) throw new Error('Aba Supercharger P38 não encontrada');

  const header = {};
  ws.getRow(1).eachCell((cell, col) => {
    const k = String(cell.value ?? '').trim();
    if (k) header[k] = col;
  });

  let updated = 0;
  for (let r = 2; r <= ws.rowCount; r += 1) {
    const row = ws.getRow(r);
    const parts = ['comp1', 'comp2', 'comp3']
      .map((k) => String(row.getCell(header[k] || 0).value ?? '').trim())
      .filter(Boolean);
    if (!parts.length) continue;
    const next = parts.join(' ');
    const col = header.descricao_concatenada;
    if (!col) continue;
    const cur = String(row.getCell(col).value ?? '').trim();
    if (cur === next) continue;
    updated += 1;
    if (args.apply) row.getCell(col).value = next;
  }

  console.log({ xlsx: xlsxPath, apply: args.apply, linhas_alteradas: updated });
  if (!args.apply) {
    console.log('Dry-run. Use --apply para gravar.');
    return;
  }
  await wb.xlsx.writeFile(xlsxPath);
  console.log('Gravado.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});