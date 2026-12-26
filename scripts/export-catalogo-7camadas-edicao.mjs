#!/usr/bin/env node
/**
 * Excel enxuto para edição final — **estado actual no Supabase** (SQL).
 * Uma aba: referência + 7 camadas (como o app / sync 4×3).
 *
 *   npm run export:catalogo-7camadas-edicao
 *
 * Gravar alterações:
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-catalogo-7camadas-edicao.xlsx --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';

loadDotEnvFiles();

const OUT = path.join(process.cwd(), 'docs', 'exports', 'P38-catalogo-7camadas-edicao.xlsx');
const SHEET = 'Catálogo 4×3';

function etapaFromTags(tags) {
  if (!Array.isArray(tags)) return '';
  for (const t of tags) {
    const m = String(t).match(/^etapa:(.+)$/i);
    if (m) return m[1].trim();
  }
  return '';
}

function styleHeader(row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2D5016' } };
  row.alignment = { vertical: 'middle', wrapText: true };
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[7camadas-edicao] DATABASE_URL em falta (secrets / .env).');
    process.exit(1);
  }

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const { rows } = await client.query(`
    select
      coalesce(codigo_interno, '') as codigo_interno,
      coalesce(nome, '') as nome,
      coalesce(catalogo_etapa, '') as catalogo_etapa,
      coalesce(catalogo_categoria, '') as catalogo_categoria,
      coalesce(categoria_nome, '') as categoria_nome,
      coalesce(campo_hierarquico_5, '') as subcategoria,
      coalesce(campo_hierarquico_4, '') as linha,
      coalesce(campo_hierarquico_1, '') as comp1,
      coalesce(campo_hierarquico_2, '') as comp2,
      coalesce(campo_hierarquico_3, '') as comp3,
      tags
    from produto
    where ativo = true
      and codigo_interno is not null
      and btrim(codigo_interno) <> ''
    order by codigo_interno
  `);
  await client.end();

  const wb = new ExcelJS.Workbook();
  wb.creator = 'P38 export:catalogo-7camadas-edicao';
  wb.created = new Date();

  const ws = wb.addWorksheet(SHEET, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'codigo_interno', key: 'codigo_interno', width: 16 },
    { header: 'nome_atual', key: 'nome_atual', width: 52 },
    { header: 'etapa', key: 'etapa', width: 22 },
    { header: 'categoria', key: 'categoria', width: 28 },
    { header: 'subcategoria', key: 'subcategoria', width: 22 },
    { header: 'linha', key: 'linha', width: 22 },
    { header: 'comp1', key: 'comp1', width: 28 },
    { header: 'comp2', key: 'comp2', width: 18 },
    { header: 'comp3', key: 'comp3', width: 18 },
  ];
  styleHeader(ws.getRow(1));

  for (const r of rows) {
    const etapa = String(r.catalogo_etapa || '').trim() || etapaFromTags(r.tags);
    const categoria =
      String(r.catalogo_categoria || '').trim() || String(r.categoria_nome || '').trim();
    ws.addRow({
      codigo_interno: String(r.codigo_interno).trim().toUpperCase(),
      nome_atual: String(r.nome || '').trim(),
      etapa,
      categoria,
      subcategoria: String(r.subcategoria || '').trim(),
      linha: String(r.linha || '').trim(),
      comp1: String(r.comp1 || '').trim(),
      comp2: String(r.comp2 || '').trim(),
      comp3: String(r.comp3 || '').trim(),
    });
  }

  const instr = wb.addWorksheet('Como usar');
  instr.getCell('A1').value = 'Edição final — 7 camadas + referência';
  instr.getCell('A3').value =
    'Edite só as colunas etapa → comp3. Não apague codigo_interno. nome_atual é só leitura (referência).';
  instr.getCell('A4').value =
    'Depois: node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-catalogo-7camadas-edicao.xlsx --apply';
  instr.getCell('A6').value = 'Mapa: comp1=produto compra · comp2=atributo 1 (formato) · comp3=atributo 2 (modelo)';

  if (rows.length) {
    ws.autoFilter = { from: 'A1', to: `I${rows.length + 1}` };
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await wb.xlsx.writeFile(OUT);

  try {
    fs.copyFileSync(OUT, '/opt/cursor/artifacts/P38-catalogo-7camadas-edicao.xlsx');
  } catch {
    /* ok */
  }

  console.log(`[7camadas-edicao] ${rows.length} SKUs → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});