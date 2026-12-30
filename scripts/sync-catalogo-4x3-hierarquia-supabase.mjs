#!/usr/bin/env node
/**
 * Grava no Supabase nome + hierarquia + categoria (campos do formulário) — só SKUs do Excel.
 * A árvore «produto compra» no app aplica-se a todos; este script não mexe nos demais produtos.
 *
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs [--xlsx <path>]
 *   node scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';
import { loadDotEnvFiles } from './base44-env.mjs';
import { resolveP38SupabaseAdminConfig } from './p38-supabase-admin.mjs';
import {
  normUpper,
  patchDiffers,
  produtoPatchFromCatalogo4x3Row,
  mergeCatalogTagsAfter4x3Sync,
  shouldApplyCatalogo4x3NomeUpdate,
  shouldApplyCatalogo4x3CompUpdate,
} from './lib/catalogo4x3ProdutoEntityPatch.mjs';
import {
  ensureCatalogoTaxonomyFromExcelRows,
  resolveFkIdsForExcelRow,
} from './lib/catalogoClassificacaoResolve.mjs';

loadDotEnvFiles();

const APPLY = process.argv.includes('--apply');
const xlsxIdx = process.argv.indexOf('--xlsx');
const XLSX_ARG = xlsxIdx >= 0 ? process.argv[xlsxIdx + 1] : null;
const sheetIdx = process.argv.indexOf('--sheet');
const SHEET_ARG = sheetIdx >= 0 ? process.argv[sheetIdx + 1] : null;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST = path.join(__dirname, '../src/data/catalogo4x3Skus.generated.json');
const DEFAULT_XLSX = path.join(process.cwd(), 'docs', 'exports', 'P38-catalogo-4x3.xlsx');

function cellStr(cell) {
  if (!cell || cell.value == null) return '';
  const v = cell.value;
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

function resolveWorksheet(wb, sheetName) {
  if (sheetName) {
    const ws = wb.getWorksheet(sheetName);
    if (!ws) throw new Error(`Aba "${sheetName}" não encontrada`);
    return ws;
  }
  return (
    wb.getWorksheet('Catálogo 4×3')
    || wb.getWorksheet('Supercharger P38')
    || wb.worksheets[0]
    || (() => {
      throw new Error('Nenhuma aba encontrada no Excel');
    })()
  );
}

async function loadSkusFromXlsx(xlsxPath, sheetName = SHEET_ARG) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = resolveWorksheet(wb, sheetName);

  const colIndex = {};
  ws.getRow(1).eachCell((cell, col) => {
    const key = cellStr(cell).toLowerCase().replace(/\s+/g, '_');
    if (key) colIndex[key] = col;
  });

  const pick = (row, ...names) => {
    for (const n of names) {
      const idx = colIndex[n];
      if (idx != null) return cellStr(row.getCell(idx));
    }
    return '';
  };

  const skus = {};
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const cod = pick(row, 'codigo_interno').toUpperCase();
    if (!cod) return;
    skus[cod] = {
      codigo_interno: cod,
      etapa: pick(row, 'etapa'),
      categoria: pick(row, 'categoria'),
      subcategoria: pick(row, 'subcategoria'),
      linha: pick(row, 'linha'),
      comp1: pick(row, 'comp1'),
      comp2: pick(row, 'comp2'),
      comp3: pick(row, 'comp3'),
      descricao_concatenada: pick(row, 'descricao_concatenada'),
      novo_sku: pick(row, 'novo_sku'),
      sku_atual: pick(row, 'sku_atual'),
      legenda: pick(row, 'legenda'),
      codigo_4x: pick(row, 'codigo_4x'),
      caminho: pick(row, 'caminho'),
    };
  });
  return skus;
}

function normCodigo(s) {
  return String(s || '').trim().toUpperCase();
}

const PRODUTO_SELECT =
  'id,codigo_interno,nome,marca,tags,categoria_id,categoria_nome,area_codigo,catalogo_etapa,catalogo_categoria,catalogo_subcategoria_id,catalogo_linha_id,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,campo_hierarquico_4,campo_hierarquico_5,ativo';

async function fetchProdutosByCodigos(supabase, codes) {
  const out = [];
  const chunkSize = 80;
  for (let i = 0; i < codes.length; i += chunkSize) {
    const slice = codes.slice(i, i + chunkSize);
    const { data, error } = await supabase.from('produto').select(PRODUTO_SELECT).in('codigo_interno', slice);
    if (error) throw new Error(`produto select: ${error.message}`);
    out.push(...(data || []));
  }
  return out;
}

async function main() {
  const { url, serviceRoleKey } = resolveP38SupabaseAdminConfig();
  if (!url || !serviceRoleKey) {
    console.error('[sync-4x3] SUPABASE URL + SUPABASE_SERVICE_ROLE_KEY em falta.');
    process.exit(1);
  }
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let SKU_MAP;
  let sourceLabel;
  if (XLSX_ARG) {
    SKU_MAP = await loadSkusFromXlsx(path.resolve(XLSX_ARG));
    sourceLabel = path.resolve(XLSX_ARG);
  } else if (fs.existsSync(DEFAULT_XLSX)) {
    SKU_MAP = await loadSkusFromXlsx(DEFAULT_XLSX);
    sourceLabel = DEFAULT_XLSX;
  } else {
    const manifest = JSON.parse(fs.readFileSync(DEFAULT_MANIFEST, 'utf8'));
    SKU_MAP = manifest.skus || {};
    sourceLabel = `${DEFAULT_MANIFEST} (exportedAt=${manifest.exportedAt || '?'})`;
  }

  const codes = Object.keys(SKU_MAP).map(normCodigo).filter(Boolean);
  console.log(`Fonte: ${sourceLabel}`);
  console.log(`SKUs no mapa: ${codes.length}`);

  console.log('[sync-4x3] A garantir tabelas catalogo_classificacao + catalogo_linha…');
  const taxonomyMaps = await ensureCatalogoTaxonomyFromExcelRows(supabase, Object.values(SKU_MAP));
  const patchCtx = {
    categoriaIdByNome: null,
    taxonomyMaps,
    resolveFkIdsForExcelRow,
  };

  const { data: categorias, error: catErr } = await supabase.from('categoria_produto').select('id, dados');
  if (catErr) throw new Error(`categoria_produto: ${catErr.message}`);
  patchCtx.categoriaIdByNome = new Map(
    (categorias || []).map((c) => {
      const nome = c?.dados?.nome || c?.nome || '';
      return [normUpper(nome), c.id];
    }),
  );

  const produtos = await fetchProdutosByCodigos(supabase, codes);

  const byCodigo = new Map(produtos.map((p) => [normCodigo(p.codigo_interno), p]));
  const missingInDb = codes.filter((c) => !byCodigo.has(c));

  const plan = [];
  for (const cod of codes) {
    const row = SKU_MAP[cod];
    if (normUpper(String(row?.comp1 || '')) === 'EXCLUIR') continue;
    const rawPatch = produtoPatchFromCatalogo4x3Row(row, patchCtx);
    if (!rawPatch) continue;
    const existing = byCodigo.get(cod);
    if (!existing) continue;

    const tags = rawPatch._tagsMerge || [];
    const { _tagsMerge, ...para } = rawPatch;
    if (para.nome && !shouldApplyCatalogo4x3NomeUpdate(existing.nome, para.nome)) {
      delete para.nome;
    }
    if (
      !shouldApplyCatalogo4x3CompUpdate(existing.campo_hierarquico_2, para.campo_hierarquico_2)
    ) {
      delete para.campo_hierarquico_2;
    }
    if (
      !shouldApplyCatalogo4x3CompUpdate(existing.campo_hierarquico_3, para.campo_hierarquico_3)
    ) {
      delete para.campo_hierarquico_3;
    }
    const de = existing;
    const patchForCompare = { ...para, _tagsMerge: tags };
    if (!patchDiffers(existing, patchForCompare)) continue;

    plan.push({
      cod,
      id: existing.id,
      de,
      para,
      tagsMerge: mergeCatalogTagsAfter4x3Sync(existing.tags, tags),
    });
  }

  console.log(APPLY ? '=== APLICAR ===' : '=== DRY-RUN ===');
  console.log(
    `No BD: ${produtos.length} · sem cadastro: ${missingInDb.length} · a atualizar: ${plan.length}`,
  );
  if (missingInDb.length) {
    console.log(
      `  (ex. sem BD: ${missingInDb.slice(0, 8).join(', ')}${missingInDb.length > 8 ? '…' : ''})`,
    );
  }
  for (const p of plan.slice(0, 10)) {
    console.log(`\n  ${p.cod}`);
    console.log(
      `    nome: ${(p.de.nome || '—').slice(0, 55)} → ${(p.para.nome || p.de.nome || '—').slice(0, 55)}`,
    );
    console.log(
      `    H1–H5: ${[p.de.campo_hierarquico_1, p.de.campo_hierarquico_2, p.de.campo_hierarquico_3].filter(Boolean).join(' | ') || '—'}`,
    );
    console.log(
      `      → ${[p.para.campo_hierarquico_1, p.para.campo_hierarquico_2, p.para.campo_hierarquico_3, p.para.campo_hierarquico_4, p.para.campo_hierarquico_5].filter(Boolean).join(' | ')}`,
    );
    if (p.para.categoria_nome && normUpper(p.de.categoria_nome) !== normUpper(p.para.categoria_nome)) {
      console.log(`    categoria: ${p.de.categoria_nome || '—'} → ${p.para.categoria_nome}`);
    }
    if (p.para.area_codigo && normUpper(p.de.area_codigo) !== normUpper(p.para.area_codigo)) {
      console.log(`    area_codigo: ${p.de.area_codigo || '—'} → ${p.para.area_codigo}`);
    }
  }
  if (plan.length > 10) console.log(`\n  … +${plan.length - 10} produto(s)`);

  if (!APPLY) {
    console.log('\nUse --apply para gravar no Supabase.');
    return;
  }

  let ok = 0;
  let fail = 0;
  for (const p of plan) {
    const body = {
      campo_hierarquico_1: p.para.campo_hierarquico_1,
      campo_hierarquico_2: p.para.campo_hierarquico_2,
      campo_hierarquico_3: p.para.campo_hierarquico_3,
      campo_hierarquico_4: p.para.campo_hierarquico_4,
      campo_hierarquico_5: p.para.campo_hierarquico_5,
      catalogo_etapa: p.para.catalogo_etapa ?? null,
      catalogo_categoria: p.para.catalogo_categoria ?? null,
      catalogo_subcategoria_id: p.para.catalogo_subcategoria_id ?? null,
      catalogo_linha_id: p.para.catalogo_linha_id ?? null,
      tags: p.tagsMerge,
      updated_at: new Date().toISOString(),
    };
    if (p.para.nome) body.nome = p.para.nome;
    if (p.para.categoria_nome) body.categoria_nome = p.para.categoria_nome;
    if (p.para.categoria_id) body.categoria_id = p.para.categoria_id;
    if (p.para.area_codigo) body.area_codigo = p.para.area_codigo;

    const { error } = await supabase.from('produto').update(body).eq('id', p.id);
    if (error) {
      fail += 1;
      console.error(`  ERRO ${p.cod}: ${error.message}`);
      continue;
    }
    ok += 1;
    if (ok % 100 === 0) console.log(`  … ${ok}/${plan.length}`);
  }
  console.log(`\nGravados: ${ok} produto(s).${fail ? ` Falhas: ${fail}.` : ''}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});