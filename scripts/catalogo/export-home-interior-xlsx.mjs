#!/usr/bin/env node
/**
 * Extrai CAT. PISO INTERIOR (PDFs Home Center Coroado) → Excel.
 *
 * node scripts/catalogo/export-home-interior-xlsx.mjs [pasta_pdfs] [saida.xlsx]
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { parseHomeInteriorPdfs } from './parse-home-interior-pdf.mjs';

const ROOT = process.cwd();
const DEFAULT_DIR = '/home/ubuntu/.cursor/projects/agent-repos-varejosync/uploads';
const OUT_DIR = path.join(ROOT, 'docs', 'imports-local', 'home-interior');

const args = process.argv.slice(2);
const pdfDir = args[0] || DEFAULT_DIR;
const outFile = args[1]
  ? path.resolve(args[1])
  : path.join(OUT_DIR, `catalogo-piso-interior-2026-12-03.xlsx`);

const HEADERS = [
  'codigo_loja',
  'descricao',
  'tipo_material',
  'categoria_linha',
  'formato',
  'referencia_fabricante',
  'unidade',
  'preco_m2',
  'preco_m2_num',
  'embalagem',
  'estoque_m2',
  'especificacao',
  'ncm',
  'codigo_barras',
  'arquivo_pdf',
  'tabela',
  'validade',
];

function precoNum(s) {
  if (!s) return null;
  const n = Number(String(s).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

async function main() {
  const { listas, itens } = parseHomeInteriorPdfs(pdfDir);
  if (!itens.length) {
    console.error(`Nenhum item em ${pdfDir}`);
    process.exit(1);
  }

  const rows = itens.map((r) => [
    r.codigo_loja,
    r.descricao,
    r.tipo_material,
    r.categoria_linha,
    r.formato,
    r.referencia_fabricante,
    r.unidade,
    r.preco_m2,
    precoNum(r.preco_m2),
    r.embalagem,
    r.estoque_m2,
    r.especificacao,
    r.ncm,
    r.codigo_barras,
    r.arquivo_pdf,
    'HOME INTERIOR',
    '03/12/2026',
  ]);

  fs.mkdirSync(path.dirname(outFile), { recursive: true });

  const wb = new ExcelJS.Workbook();
  wb.creator = 'P38 catalogo import';
  wb.created = new Date();

  const ws = wb.addWorksheet('Modelos');
  ws.columns = HEADERS.map((h) => ({ header: h, key: h, width: Math.min(52, Math.max(10, h.length + 4)) }));
  ws.getRow(1).font = { bold: true };
  for (const row of rows) {
    const o = {};
    HEADERS.forEach((h, i) => {
      o[h] = row[i];
    });
    ws.addRow(o);
  }

  const wsRes = wb.addWorksheet('Resumo PDFs');
  wsRes.columns = [
    { header: 'arquivo_pdf', width: 40 },
    { header: 'quantidade', width: 12 },
    { header: 'fornecedor', width: 22 },
    { header: 'emissao', width: 12 },
    { header: 'validade', width: 12 },
  ];
  wsRes.getRow(1).font = { bold: true };
  for (const l of listas) {
    wsRes.addRow({
      arquivo_pdf: l.pdf,
      quantidade: l.count,
      fornecedor: 'Home Center Coroado',
      emissao: '02/12/2026',
      validade: '03/12/2026',
    });
  }

  const porTipo = {};
  for (const r of itens) {
    const k = r.tipo_material || 'outro';
    porTipo[k] = (porTipo[k] || 0) + 1;
  }
  const wsTipo = wb.addWorksheet('Por tipo');
  wsTipo.columns = [{ header: 'tipo_material', width: 22 }, { header: 'quantidade', width: 12 }];
  wsTipo.getRow(1).font = { bold: true };
  for (const [tipo, qtd] of Object.entries(porTipo)) {
    wsTipo.addRow({ tipo_material: tipo, quantidade: qtd });
  }

  await wb.xlsx.writeFile(outFile);

  const porCategoria = {};
  for (const r of itens) {
    const k = r.categoria_linha || '—';
    porCategoria[k] = (porCategoria[k] || 0) + 1;
  }

  const artifactCopy = '/opt/cursor/artifacts/CAT_PISO_INTERIOR_03.12.xlsx';
  fs.mkdirSync(path.dirname(artifactCopy), { recursive: true });
  fs.copyFileSync(outFile, artifactCopy);

  console.log(
    JSON.stringify(
      {
        ok: true,
        pdfDir,
        total: rows.length,
        listas,
        por_tipo: porTipo,
        categorias: Object.keys(porCategoria).length,
        xlsx: outFile,
        artifact: artifactCopy,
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