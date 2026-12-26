#!/usr/bin/env node
/**
 * Lista SKUs com produto compra remanescente «PISO» no catálogo 4×3 — campos comp vazios para preenchimento.
 *
 *   npm run export:piso-remanescente
 *
 * Devolver o ficheiro preenchido em docs/exports/ para reimportar no mapa 4×3.
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'src', 'data', 'catalogo4x3Skus.generated.json');
const OUT = path.join(ROOT, 'docs', 'exports', 'P38-piso-remanescente-preencher-4x3.xlsx');

function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function isCeramicaComp1(comp1) {
  const c = norm(comp1);
  return (
    c.startsWith('CERAM BOLD') ||
    c.startsWith('CERAMICA BOLD') ||
    c.startsWith('CERAM RETIF') ||
    c.startsWith('CERAMICA RETIF')
  );
}

function loadRemanescentes() {
  if (!fs.existsSync(MANIFEST)) {
    throw new Error(`Manifest em falta: ${MANIFEST} — corra npm run build:catalogo-4x3-client ou export:catalogo-4x3`);
  }
  const { skus = {} } = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  return Object.values(skus)
    .filter((r) => norm(r.comp1) === 'PISO' || (norm(r.comp1).startsWith('PISO ') && !isCeramicaComp1(r.comp1)))
    .sort((a, b) =>
      String(a.sku_atual || a.novo_sku || '').localeCompare(String(b.sku_atual || b.novo_sku || '')),
    );
}

function styleHeader(row, argb) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
  row.alignment = { vertical: 'middle', wrapText: true };
}

const COLUMNS = [
  { key: 'codigo_interno', width: 14, group: 'ref', label: 'codigo_interno' },
  { key: 'sku_atual', width: 42, group: 'ref', label: 'sku_atual' },
  { key: 'etapa', width: 18, group: 'ref', label: 'etapa' },
  { key: 'categoria', width: 16, group: 'ref', label: 'categoria' },
  { key: 'subcategoria', width: 18, group: 'ref', label: 'subcategoria' },
  { key: 'linha_atual', width: 22, group: 'ref', label: 'linha_atual' },
  { key: 'comp1_atual', width: 18, group: 'ref', label: 'comp1_atual' },
  { key: 'comp2_atual', width: 14, group: 'ref', label: 'comp2_atual' },
  { key: 'comp3_atual', width: 22, group: 'ref', label: 'comp3_atual' },
  { key: 'legenda', width: 36, group: 'ref', label: 'legenda' },
  { key: 'linha', width: 22, group: 'fill', label: 'linha' },
  { key: 'comp1', width: 28, group: 'fill', label: 'comp1' },
  { key: 'comp2', width: 14, group: 'fill', label: 'comp2' },
  { key: 'comp3', width: 28, group: 'fill', label: 'comp3' },
  { key: 'novo_sku', width: 42, group: 'fill', label: 'novo_sku' },
  { key: 'observacoes', width: 28, group: 'fill', label: 'observacoes' },
];

async function main() {
  const rows = loadRemanescentes();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'P38';
  wb.created = new Date();

  const instr = wb.addWorksheet('Como preencher');
  instr.columns = [{ width: 100 }];
  const tips = [
    'P38 — Pisos remanescentes (comp1 = PISO no catálogo 4×3 atual)',
    '',
    `Total de linhas na aba «Preencher»: ${rows.length}`,
    '',
    'Colunas VERDES: só leitura (estado actual no Excel/manifest).',
    'Colunas ÂMBAR: preencher antes de devolver ao agente.',
    '',
    'Sugestão comp1 (produto compra):',
    '  • CERAMICA BOLD POLI / CERAMICA BOLD MATE / CERAMICA BOLD BRIL …',
    '  • CERAMICA RETIF POLI / CERAMICA RETIF MATE / CERAMICA RETIF BRIL …',
    '  • PORCELANATO … (se for porcelanato)',
    '  • Manter PISO só se quiseres continuar em «Piso e revestimento» genérico.',
    '',
    'comp2 = formato (ex.: 45X45) · comp3 = modelo/variante.',
    'linha = drill 4× (ex.: Cerâmica Bold, Cerâmica Retificada, Porcelanato).',
    'novo_sku = nome de vitrine final (opcional; se vazio mantém regra do sistema).',
    '',
    'Não apagar a linha de cabeçalho. Não alterar codigo_interno.',
  ];
  tips.forEach((t, i) => {
    const cell = instr.getCell(i + 1, 1);
    cell.value = t;
    if (i === 0) cell.font = { bold: true, size: 14 };
  });

  const ws = wb.addWorksheet('Preencher');
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));

  const header = ws.getRow(1);
  COLUMNS.forEach((col, idx) => {
    const cell = header.getCell(idx + 1);
    cell.value = col.label;
    styleHeader(cell, col.group === 'ref' ? 'FF2D5016' : 'FFB45309');
  });

  const fillArgb = 'FFFFF8E7';
  for (const r of rows) {
    const line = ws.addRow({
      codigo_interno: r.codigo_interno,
      sku_atual: r.sku_atual || r.novo_sku,
      etapa: r.etapa,
      categoria: r.categoria,
      subcategoria: r.subcategoria,
      linha_atual: r.linha,
      comp1_atual: r.comp1,
      comp2_atual: r.comp2,
      comp3_atual: r.comp3,
      legenda: r.legenda,
      linha: '',
      comp1: '',
      comp2: '',
      comp3: '',
      novo_sku: '',
      observacoes: '',
    });
    COLUMNS.forEach((col, colIdx) => {
      const cell = line.getCell(colIdx + 1);
      if (col.group === 'fill') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
      }
    });
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await wb.xlsx.writeFile(OUT);
  console.log(`[piso-remanescente] ${rows.length} SKUs → ${path.relative(ROOT, OUT)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});