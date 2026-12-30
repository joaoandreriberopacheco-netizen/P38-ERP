#!/usr/bin/env node
/**
 * Restaura comp2/comp3 e nome a partir do Excel legado 4×3 (TurboCharger / catálogo completo).
 * Usa `codigo_interno` como chave; se comp2 vazio, enriquece `nome` com `sku_atual` ou `novo_sku`.
 *
 *   node scripts/restaurar-catalogo-desde-4x3-legado.mjs --xlsx "<legado.xlsx>"
 *   node scripts/restaurar-catalogo-desde-4x3-legado.mjs --xlsx ... --only-genericos
 *   node scripts/restaurar-catalogo-desde-4x3-legado.mjs --xlsx ... --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';
import {
  mergeCatalogTagsAfter4x3Sync,
  patchDiffers,
  produtoPatchFromCatalogo4x3Row,
} from './lib/catalogo4x3ProdutoEntityPatch.mjs';

loadDotEnvFiles();

function norm(s) {
  return String(s ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

function cellStr(cell) {
  if (!cell || cell.value == null) return '';
  const v = cell.value;
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

async function loadLegacyRows(xlsxPath, sheetName) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws =
    (sheetName && wb.getWorksheet(sheetName))
    || wb.getWorksheet('Catálogo 4×3')
    || wb.getWorksheet('Catalogo 4x3')
    || wb.worksheets.find((s) => /4.?3/i.test(s.name))
    || wb.worksheets[0];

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

  const byCodigo = new Map();
  for (let n = 2; n <= ws.rowCount; n += 1) {
    const row = ws.getRow(n);
    const cod = pick(row, 'codigo_interno').toUpperCase();
    if (!cod) continue;
    const comp1 = pick(row, 'comp1');
    const comp2 = pick(row, 'comp2');
    const comp3 = pick(row, 'comp3');
    const novo_sku = pick(row, 'novo_sku');
    const sku_atual = pick(row, 'sku_atual');

    byCodigo.set(cod, {
      codigo_interno: cod,
      etapa: pick(row, 'etapa'),
      categoria: pick(row, 'categoria'),
      subcategoria: pick(row, 'subcategoria'),
      linha: pick(row, 'linha'),
      comp1,
      comp2,
      comp3,
      novo_sku,
      sku_atual,
      codigo_4x: pick(row, 'codigo_4x'),
      caminho: pick(row, 'caminho'),
    });
  }
  return byCodigo;
}

function nomeLegadoRico(row) {
  const c1 = norm(row.comp1);
  const novo = String(row.novo_sku ?? '').trim();
  const sku = String(row.sku_atual ?? '').trim();
  const novoN = norm(novo);
  const skuN = norm(sku);

  if (novoN && novoN !== c1 && novo.split(/\s+/).length > String(row.comp1 ?? '').trim().split(/\s+/).length) {
    return novo;
  }
  if (skuN && skuN !== c1 && sku.length > novo.length) return sku;
  if (novoN && novoN !== c1) return novo;
  if (skuN && skuN !== c1) return sku;
  return novo || sku || '';
}

function produtoPrecisaRestauro(produto) {
  const h1 = norm(produto.campo_hierarquico_1);
  const nome = norm(produto.nome);
  const h2 = String(produto.campo_hierarquico_2 ?? '').trim();
  if (!h1) return false;
  if (!h2 && nome === h1) return true;
  if (nome === h1) return true;
  return false;
}

function buildEnrichedRow(legacyRow) {
  const nome = nomeLegadoRico(legacyRow);
  return {
    ...legacyRow,
    novo_sku: nome || legacyRow.novo_sku,
  };
}

async function fetchProdutosByCodigos(supabase, codigos) {
  const out = new Map();
  const chunk = 80;
  for (let i = 0; i < codigos.length; i += chunk) {
    const slice = codigos.slice(i, i + chunk);
    const { data, error } = await supabase
      .from('produto')
      .select(
        'id,codigo_interno,nome,tags,categoria_id,categoria_nome,catalogo_etapa,catalogo_categoria,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,campo_hierarquico_4,campo_hierarquico_5,area_codigo',
      )
      .in('codigo_interno', slice);
    if (error) throw new Error(error.message);
    for (const p of data || []) {
      out.set(String(p.codigo_interno).toUpperCase(), p);
    }
  }
  return out;
}

function loadGenericosCsv() {
  const csvPath = '/opt/cursor/artifacts/produtos-descricao-generica.csv';
  if (!fs.existsSync(csvPath)) return null;
  const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).slice(1).filter(Boolean);
  const codes = lines.map((l) => l.split(';')[0]?.replace(/^"|"$/g, '').trim().toUpperCase()).filter(Boolean);
  return [...new Set(codes)];
}

async function main() {
  const argv = process.argv.slice(2);
  let xlsx = '';
  let sheet = '';
  let apply = false;
  let onlyGenericos = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--xlsx' && argv[i + 1]) xlsx = argv[++i];
    else if (argv[i] === '--sheet' && argv[i + 1]) sheet = argv[++i];
    else if (argv[i] === '--apply') apply = true;
    else if (argv[i] === '--only-genericos') onlyGenericos = true;
  }
  if (!xlsx) {
    console.error('Uso: --xlsx <P38-catalogo-4x3-completo.xlsx> [--only-genericos] [--apply]');
    process.exit(1);
  }

  const legacy = await loadLegacyRows(path.resolve(xlsx), sheet);
  const supabase = requireP38SupabaseAdmin();

  let targetCodes;
  if (onlyGenericos) {
    targetCodes = loadGenericosCsv();
    if (!targetCodes?.length) {
      console.error('CSV de genéricos não encontrado — corra auditar-produtos-descricao-generica.mjs antes.');
      process.exit(1);
    }
  } else {
    const all = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabase
        .from('produto')
        .select('codigo_interno,campo_hierarquico_1,campo_hierarquico_2,nome')
        .eq('ativo', true)
        .not('codigo_interno', 'is', null)
        .range(from, from + 499);
      if (error) throw new Error(error.message);
      for (const p of data || []) {
        if (produtoPrecisaRestauro(p)) all.push(String(p.codigo_interno).toUpperCase());
      }
      if (!data || data.length < 500) break;
    }
    targetCodes = [...new Set(all)];
  }

  const produtos = await fetchProdutosByCodigos(supabase, targetCodes);
  const plan = [];

  for (const cod of targetCodes) {
    const leg = legacy.get(cod);
    const atual = produtos.get(cod);
    if (!leg || !atual) continue;

    const enriched = buildEnrichedRow(leg);
    const patch = produtoPatchFromCatalogo4x3Row(enriched, {});
    if (!patch) continue;

  const wouldChange =
      patchDiffers(atual, patch)
      && (
        (patch.campo_hierarquico_2 && patch.campo_hierarquico_2 !== norm(atual.campo_hierarquico_2))
        || (patch.nome && norm(patch.nome) !== norm(atual.nome))
        || (patch.campo_hierarquico_3 && patch.campo_hierarquico_3 !== norm(atual.campo_hierarquico_3))
      );

    if (!wouldChange) continue;

    plan.push({ cod, atual, patch, leg: enriched });
  }

  console.log('[restaurar-4x3-legado]', {
    xlsx: path.resolve(xlsx),
    alvo: targetCodes.length,
    com_legado: plan.length,
    apply,
  });

  for (const item of plan.slice(0, 30)) {
    console.log(`\n${item.cod}`);
    console.log(
      `  H2: ${item.atual.campo_hierarquico_2 || '—'} → ${item.patch.campo_hierarquico_2 || '—'}`,
    );
    console.log(`  nome: ${item.atual.nome || '—'} → ${item.patch.nome || '—'}`);
    if (item.leg.sku_atual && norm(item.leg.sku_atual) !== norm(item.patch.nome)) {
      console.log(`  (sku_atual legado: ${item.leg.sku_atual})`);
    }
  }
  if (plan.length > 30) console.log(`\n… +${plan.length - 30} linhas`);

  if (!apply) {
    console.log('\nDry-run. Para gravar no Supabase: acrescente --apply');
    return;
  }

  let ok = 0;
  let fail = 0;
  for (const { cod, atual, patch } of plan) {
    const body = { ...patch };
    delete body._tagsMerge;
    if (patch._tagsMerge) {
      body.tags = mergeCatalogTagsAfter4x3Sync(atual.tags, patch._tagsMerge);
    }
    const { error } = await supabase.from('produto').update(body).eq('id', atual.id);
    if (error) {
      fail += 1;
      console.error('Falha', cod, error.message);
    } else ok += 1;
  }
  console.log(`\nSupabase: ${ok} actualizados, ${fail} falhas.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});