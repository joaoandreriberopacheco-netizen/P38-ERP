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
import pg from 'pg';
import { loadDotEnvFiles } from './base44-env.mjs';
import {
  normUpper,
  patchDiffers,
  produtoPatchFromCatalogo4x3Row,
} from './lib/catalogo4x3ProdutoEntityPatch.mjs';

loadDotEnvFiles();

const APPLY = process.argv.includes('--apply');
const xlsxIdx = process.argv.indexOf('--xlsx');
const XLSX_ARG = xlsxIdx >= 0 ? process.argv[xlsxIdx + 1] : null;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST = path.join(__dirname, '../src/data/catalogo4x3Skus.generated.json');
const DEFAULT_XLSX = path.join(process.cwd(), 'docs', 'exports', 'P38-catalogo-4x3.xlsx');

function cellStr(cell) {
  if (!cell || cell.value == null) return '';
  const v = cell.value;
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

async function loadSkusFromXlsx(xlsxPath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.getWorksheet('Catálogo 4×3');
  if (!ws) throw new Error('Aba "Catálogo 4×3" não encontrada');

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

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('[sync-4x3] DATABASE_URL em falta.');
    process.exit(1);
  }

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

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const { rows: categorias } = await client.query(`select id, nome from categoria_produto`);
  const categoriaIdByNome = new Map(
    categorias.map((c) => [normUpper(c.nome), c.id]),
  );

  const { rows: produtos } = await client.query(
    `select id, codigo_interno, nome, marca, tags,
            categoria_id, categoria_nome, area_codigo,
            campo_hierarquico_1, campo_hierarquico_2, campo_hierarquico_3,
            campo_hierarquico_4, campo_hierarquico_5, ativo
     from produto
     where upper(trim(codigo_interno)) = any($1::text[])`,
    [codes],
  );

  const byCodigo = new Map(produtos.map((p) => [normCodigo(p.codigo_interno), p]));
  const missingInDb = codes.filter((c) => !byCodigo.has(c));

  const plan = [];
  for (const cod of codes) {
    const row = SKU_MAP[cod];
    const rawPatch = produtoPatchFromCatalogo4x3Row(row, { categoriaIdByNome });
    if (!rawPatch) continue;
    const existing = byCodigo.get(cod);
    if (!existing) continue;

    const tags = rawPatch._tagsMerge || [];
    const { _tagsMerge, ...para } = rawPatch;
    const de = existing;
    const patchForCompare = { ...para, _tagsMerge: tags };
    if (!patchDiffers(existing, patchForCompare)) continue;

    plan.push({
      cod,
      id: existing.id,
      de,
      para,
      tagsMerge: buildMergedTags(existing.tags, tags),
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
    await client.end();
    return;
  }

  let ok = 0;
  for (const p of plan) {
    await client.query(
      `update produto set
         campo_hierarquico_1 = $2,
         campo_hierarquico_2 = $3,
         campo_hierarquico_3 = $4,
         campo_hierarquico_4 = $5,
         campo_hierarquico_5 = $6,
         nome = coalesce($7, nome),
         categoria_nome = coalesce($8, categoria_nome),
         categoria_id = coalesce($9::uuid, categoria_id),
         area_codigo = coalesce($10, area_codigo),
         tags = $11::text[],
         updated_at = now()
       where id = $1`,
      [
        p.id,
        p.para.campo_hierarquico_1,
        p.para.campo_hierarquico_2,
        p.para.campo_hierarquico_3,
        p.para.campo_hierarquico_4,
        p.para.campo_hierarquico_5,
        p.para.nome || null,
        p.para.categoria_nome || null,
        p.para.categoria_id || null,
        p.para.area_codigo || null,
        JSON.stringify(p.tagsMerge),
      ],
    );
    ok += 1;
  }
  console.log(`\nGravados: ${ok} produto(s).`);
  await client.end();
}

function buildMergedTags(existing, merge) {
  const set = new Set((existing || []).map((t) => String(t).trim()).filter(Boolean));
  for (const t of merge || []) set.add(String(t).trim());
  return [...set];
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});