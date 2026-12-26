#!/usr/bin/env node
/**
 * Lista SKUs que no **Supabase** ainda têm produto compra «PISO» (campo_hierarquico_1),
 * fora de CERAMICA BOLD/RETIF — para preenchimento único e reaplicação no BD.
 *
 *   npm run export:piso-remanescente
 *
 * Fonte de verdade após o 1.º sync 4×3: Supabase (Excel desacopla da planilha-mãe).
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';
import { resolveP38SupabaseAdminConfig } from './p38-supabase-admin.mjs';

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

function isCeramicaH1(h1) {
  const c = norm(h1);
  return (
    c.startsWith('CERAM BOLD') ||
    c.startsWith('CERAMICA BOLD') ||
    c.startsWith('CERAM RETIF') ||
    c.startsWith('CERAMICA RETIF')
  );
}

/** Produto compra ainda «PISO» no Supabase (não cerâmica canónica). */
export function isPisoRemanescenteH1(h1) {
  const c = norm(h1);
  if (!c || isCeramicaH1(c)) return false;
  return c === 'PISO' || c.startsWith('PISO ');
}

function loadManifestLookup() {
  const map = new Map();
  if (!fs.existsSync(MANIFEST)) return map;
  try {
    const { skus = {} } = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
    for (const row of Object.values(skus)) {
      const cod = norm(row.codigo_interno);
      if (cod) map.set(cod, row);
    }
  } catch {
    /* opcional */
  }
  return map;
}

async function loadRemanescentesFromSupabase() {
  const { url, serviceRoleKey } = resolveP38SupabaseAdminConfig();
  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE url + SUPABASE_SERVICE_ROLE_KEY em falta (ver npm run secrets:audit)');
  }
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const manifest = loadManifestLookup();
  const select =
    'codigo_interno,nome,ativo,categoria_nome,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,campo_hierarquico_4,campo_hierarquico_5';

  const all = [];
  let from = 0;
  const page = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('produto')
      .select(select)
      .eq('ativo', true)
      .range(from, from + page - 1);
    if (error) throw new Error(`produto: ${error.message}`);
    if (!data?.length) break;
    all.push(...data);
    if (data.length < page) break;
    from += page;
  }

  return all
    .filter((p) => isPisoRemanescenteH1(p.campo_hierarquico_1))
    .map((p) => {
      const cod = norm(p.codigo_interno);
      const m = manifest.get(cod);
      return {
        codigo_interno: p.codigo_interno,
        sku_atual: p.nome,
        categoria_nome: p.categoria_nome || '',
        etapa: m?.etapa || '',
        categoria: m?.categoria || p.categoria_nome || '',
        subcategoria: m?.subcategoria || p.campo_hierarquico_5 || '',
        linha: m?.linha || p.campo_hierarquico_4 || '',
        comp1: p.campo_hierarquico_1,
        comp2: p.campo_hierarquico_2 || m?.comp2 || '',
        comp3: p.campo_hierarquico_3 || m?.comp3 || '',
        legenda:
          m?.legenda ||
          [p.campo_hierarquico_4, p.campo_hierarquico_5].filter(Boolean).join(' · ') ||
          '',
        no_mapa_4x3: Boolean(m),
      };
    })
    .sort((a, b) => String(a.sku_atual || '').localeCompare(String(b.sku_atual || '')));
}

function styleHeader(cell, argb) {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
  cell.alignment = { vertical: 'middle', wrapText: true };
}

const COLUMNS = [
  { key: 'codigo_interno', width: 14, group: 'ref', label: 'codigo_interno' },
  { key: 'sku_atual', width: 42, group: 'ref', label: 'sku_atual' },
  { key: 'no_mapa_4x3', width: 12, group: 'ref', label: 'no_mapa_4x3' },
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
  const rows = await loadRemanescentesFromSupabase();
  const noMapa = rows.filter((r) => !r.no_mapa_4x3).length;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'P38';
  wb.created = new Date();

  const instr = wb.addWorksheet('Como preencher');
  instr.columns = [{ width: 100 }];
  const tips = [
    'P38 — PISO no Supabase (ainda não CERAMICA BOLD/RETIF em campo_hierarquico_1)',
    '',
    `Total na aba «Preencher»: ${rows.length} (activos no Supabase)`,
    `Desses, fora do manifesto Excel 4×3 (1170): ${noMapa} — ex.: Sidney se ainda estiver como PISO.`,
    '',
    'Fluxo: este Excel serve para **uma reaplicação** no Supabase; depois ajustes seguem no BD/app.',
    '',
    'Colunas VERDES: leitura (estado actual no Supabase).',
    'Colunas ÂMBAR: preencher e devolver ao agente para aplicar com script de sync.',
    '',
    'comp1/comp2/comp3 → campo_hierarquico_1..3 · novo_sku → nome (se preenchido).',
    'Não alterar codigo_interno.',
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
      sku_atual: r.sku_atual,
      no_mapa_4x3: r.no_mapa_4x3 ? 'sim' : 'não',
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
  console.log(
    `[piso-remanescente] ${rows.length} SKUs (Supabase) → ${path.relative(ROOT, OUT)} | fora 4x3: ${noMapa}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});