#!/usr/bin/env node
/**
 * Atualiza coluna `comp3` (atrib. 2 / modelo) no Supercharger P38:
 * acrescenta `(X,XX M²/ CX)` só cerâmica/porcelanato, usando unidades do Supabase.
 *
 *   node scripts/append-comp3-sufixo-vitrine-ceramica.mjs --xlsx docs/exports/P38-supercharger.xlsx
 *   node scripts/append-comp3-sufixo-vitrine-ceramica.mjs --xlsx ... --apply
 */
import path from 'node:path';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';
import {
  buildComp3VitrineSuffixFromProduto,
  comp3JaTemSufixoVitrine,
  isCeramicaOuPorcelanatoRow,
  resolveComp3ComSufixoVitrine,
} from './lib/ceramicaComp3VitrineSuffix.mjs';

loadDotEnvFiles();

const DEFAULT_SHEET = 'Supercharger P38';

function parseArgs(argv) {
  const out = { xlsx: '', sheet: DEFAULT_SHEET, apply: false, limit: 0 };
  for (let i = 2; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--apply') out.apply = true;
    else if (a === '--xlsx' && argv[i + 1]) {
      out.xlsx = argv[++i];
    } else if (a === '--sheet' && argv[i + 1]) {
      out.sheet = argv[++i];
    } else if (a === '--limit' && argv[i + 1]) {
      out.limit = parseInt(argv[++i], 10) || 0;
    }
  }
  return out;
}

const PRODUTO_UNIDADES_SELECT =
  'codigo_interno,campo_hierarquico_1,campo_hierarquico_4,campo_hierarquico_5,unidade_principal,unidades_alternativas,unidade_vitrine';

async function fetchProdutosUnidadesMap(supabase) {
  const map = new Map();
  const pageSize = 500;
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from('produto')
      .select(PRODUTO_UNIDADES_SELECT)
      .eq('ativo', true)
      .not('codigo_interno', 'is', null)
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`produto: ${error.message}`);
    const batch = data || [];
    for (const p of batch) {
      const code = String(p.codigo_interno ?? '').trim().toUpperCase();
      if (code) map.set(code, p);
    }
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  return map;
}

function rowObject(ws, rowNumber, headerIndex) {
  const obj = {};
  for (const [key, col] of Object.entries(headerIndex)) {
    obj[key] = String(ws.getRow(rowNumber).getCell(col).value ?? '').trim();
  }
  return obj;
}

function setCell(ws, rowNumber, col, value) {
  ws.getRow(rowNumber).getCell(col).value = value;
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.xlsx) {
    console.error('Uso: --xlsx <ficheiro.xlsx> [--sheet "Supercharger P38"] [--apply]');
    process.exit(1);
  }

  const xlsxPath = path.resolve(args.xlsx);
  const supabase = requireP38SupabaseAdmin();
  const produtos = await fetchProdutosUnidadesMap(supabase);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.getWorksheet(args.sheet);
  if (!ws) throw new Error(`Aba não encontrada: ${args.sheet}`);

  const headerRow = ws.getRow(1);
  const headerIndex = {};
  headerRow.eachCell((cell, col) => {
    const k = String(cell.value ?? '').trim();
    if (k) headerIndex[k] = col;
  });
  for (const required of ['comp3', 'codigo_interno', 'comp1', 'linha', 'subcategoria']) {
    if (!headerIndex[required]) {
      console.warn(`[aviso] Coluna "${required}" não encontrada — deteção pode falhar.`);
    }
  }

  let scanned = 0;
  let elegiveis = 0;
  let alterados = 0;
  let semUnidade = 0;
  let semCadastro = 0;
  let puladosJaComSufixo = 0;
  const amostras = [];

  for (let r = 2; r <= ws.rowCount; r += 1) {
    const row = rowObject(ws, r, headerIndex);
    const codigo = String(row.codigo_interno ?? '').trim().toUpperCase();
    if (!codigo) continue;
    scanned += 1;
    if (args.limit > 0 && scanned > args.limit) break;

    if (!isCeramicaOuPorcelanatoRow(row)) continue;
    elegiveis += 1;

    const produto = produtos.get(codigo);
    if (!produto) {
      semCadastro += 1;
      continue;
    }

    const comp3Atual = String(row.comp3 ?? '').trim();
    if (comp3JaTemSufixoVitrine(comp3Atual)) {
      puladosJaComSufixo += 1;
      continue;
    }

    const suffix = buildComp3VitrineSuffixFromProduto(produto);
    if (!suffix) {
      semUnidade += 1;
      continue;
    }
    const comp3Novo = resolveComp3ComSufixoVitrine(comp3Atual, produto, row);
    if (comp3Novo === comp3Atual) continue;

    alterados += 1;
    if (amostras.length < 8) {
      amostras.push({ codigo, antes: comp3Atual, depois: comp3Novo, sufixo: suffix });
    }

    if (args.apply && headerIndex.comp3) {
      setCell(ws, r, headerIndex.comp3, comp3Novo);
      const concatCol = headerIndex.descricao_concatenada;
      if (concatCol) {
        const parts = [row.comp1, row.comp2, comp3Novo].map((s) => String(s ?? '').trim()).filter(Boolean);
        setCell(ws, r, concatCol, parts.join(' '));
      }
    }
  }

  console.log('[comp3-sufixo-vitrine]', {
    xlsx: xlsxPath,
    sheet: args.sheet,
    apply: args.apply,
    scanned,
    elegiveis_ceram_porcel: elegiveis,
    alterados,
    pulados_ja_tinham_sufixo: puladosJaComSufixo,
    sem_unidade_m2_cx: semUnidade,
    sem_codigo_supabase: semCadastro,
  });

  if (amostras.length) {
    console.log('\nAmostras:');
    for (const s of amostras) {
      console.log(`  ${s.codigo}`);
      console.log(`    − ${s.antes}`);
      console.log(`    + ${s.depois}`);
    }
  }

  if (!args.apply) {
    console.log('\nDry-run. Para gravar o Excel: acrescente --apply');
    return;
  }

  await wb.xlsx.writeFile(xlsxPath);
  console.log('\nFicheiro gravado:', xlsxPath);
  console.log('Depois: sync com scripts/sync-catalogo-4x3-hierarquia-supabase.mjs --apply');
}

main().catch((e) => {
  console.error('[comp3-sufixo-vitrine] ERRO:', e.message);
  process.exit(1);
});