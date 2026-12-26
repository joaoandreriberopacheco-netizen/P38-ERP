#!/usr/bin/env node
/**
 * Supercharger P38 — planilha única para edição em massa da hierarquia 4+3.
 *
 *   npm run export:supercharger-p38
 *
 * Colunas (9): 7 camadas · descrição concatenada · referência (codigo_interno)
 * Fonte: Supabase `produto` (estado actual SQL).
 *
 * Gravar depois:
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --xlsx docs/exports/P38-supercharger.xlsx --sheet "Supercharger P38" --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';

loadDotEnvFiles();

const OUT = path.join(process.cwd(), 'docs', 'exports', 'P38-supercharger.xlsx');
const SHEET = 'Supercharger P38';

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
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A3D5C' } };
  row.alignment = { vertical: 'middle', wrapText: true };
}

function concatSkuNome(comp1, comp2, comp3, nomeCadastro) {
  const parts = [comp1, comp2, comp3].map((s) => String(s ?? '').trim()).filter(Boolean);
  if (parts.length) return parts.join(' ');
  return String(nomeCadastro || '').trim();
}

const PRODUTO_SELECT =
  'codigo_interno,nome,categoria_nome,catalogo_etapa,catalogo_categoria,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,campo_hierarquico_4,campo_hierarquico_5,tags,ativo';

async function fetchActiveProdutos(supabase) {
  const rows = [];
  const pageSize = 500;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('produto')
      .select(PRODUTO_SELECT)
      .eq('ativo', true)
      .not('codigo_interno', 'is', null)
      .order('campo_hierarquico_4', { ascending: true, nullsFirst: true })
      .order('campo_hierarquico_1', { ascending: true, nullsFirst: true })
      .order('codigo_interno', { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`produto: ${error.message}`);
    const batch = data || [];
    rows.push(...batch.filter((p) => String(p.codigo_interno ?? '').trim()));
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return rows;
}

async function main() {
  const supabase = requireP38SupabaseAdmin();
  const rows = await fetchActiveProdutos(supabase);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'P38 Supercharger';
  wb.created = new Date();

  const ws = wb.addWorksheet(SHEET, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'etapa', key: 'etapa', width: 20 },
    { header: 'categoria', key: 'categoria', width: 26 },
    { header: 'subcategoria', key: 'subcategoria', width: 22 },
    { header: 'linha', key: 'linha', width: 22 },
    { header: 'comp1', key: 'comp1', width: 30 },
    { header: 'comp2', key: 'comp2', width: 16 },
    { header: 'comp3', key: 'comp3', width: 16 },
    { header: 'descricao_concatenada', key: 'descricao_concatenada', width: 48 },
    { header: 'codigo_interno', key: 'codigo_interno', width: 16 },
  ];
  styleHeader(ws.getRow(1));

  for (const r of rows) {
    const etapa = String(r.catalogo_etapa || '').trim() || etapaFromTags(r.tags);
    const categoria =
      String(r.catalogo_categoria || '').trim() || String(r.categoria_nome || '').trim();
    const comp1 = String(r.campo_hierarquico_1 || '').trim();
    const comp2 = String(r.campo_hierarquico_2 || '').trim();
    const comp3 = String(r.campo_hierarquico_3 || '').trim();
    ws.addRow({
      etapa,
      categoria,
      subcategoria: String(r.campo_hierarquico_5 || '').trim(),
      linha: String(r.campo_hierarquico_4 || '').trim(),
      comp1,
      comp2,
      comp3,
      descricao_concatenada: concatSkuNome(comp1, comp2, comp3, r.nome),
      codigo_interno: String(r.codigo_interno).trim().toUpperCase(),
    });
  }

  if (rows.length) {
    ws.autoFilter = { from: 'A1', to: `I${rows.length + 1}` };
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await wb.xlsx.writeFile(OUT);

  try {
    fs.copyFileSync(OUT, '/opt/cursor/artifacts/P38-supercharger.xlsx');
  } catch {
    /* ok */
  }

  console.log(`[supercharger] ${rows.length} itens → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});