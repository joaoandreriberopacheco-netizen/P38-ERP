#!/usr/bin/env node
/**
 * Aplica Excel devolvido (PISO remanescente) → Supabase.
 *
 *   node scripts/apply-piso-remanescente-supabase.mjs --xlsx <path> [--apply]
 *
 * Colunas efectivas (layout João): A=codigo · B=atr_1 · C=nome ref · D=atr_2 · E=linha drill
 * «DESCONTINUAR» na coluna linha → ativo=false (não altera hierarquia).
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';
import { resolveP38SupabaseAdminConfig } from './p38-supabase-admin.mjs';
import {
  formatCategoriaNome,
  normUpper,
  patchDiffers,
} from './lib/catalogo4x3ProdutoEntityPatch.mjs';

const APPLY = process.argv.includes('--apply');
const xlsxIdx = process.argv.indexOf('--xlsx');
const XLSX =
  xlsxIdx >= 0 && process.argv[xlsxIdx + 1]
    ? path.resolve(process.argv[xlsxIdx + 1])
    : path.join(process.cwd(), 'docs', 'exports', 'P38-piso-remanescente-preencher-4x3.xlsx');

function cellStr(value) {
  if (value == null) return '';
  if (typeof value === 'object' && value.result !== undefined) return String(value.result).trim();
  if (typeof value === 'object' && value.text) return String(value.text).trim();
  return String(value).trim();
}

function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function inferAcabamentoFromNome(nome) {
  const n = norm(nome);
  if (/\bMRE\b/.test(n)) return 'MATE';
  if (/\bMATE\b/.test(n)) return 'MATE';
  if (/\bPOLIDO\b/.test(n)) return 'POLI';
  if (/\bPOLI\b/.test(n)) return 'POLI';
  if (/\bBRILHANTE\b|\bBRILH\b/.test(n)) return 'BRIL';
  if (/\bSEMI\b/.test(n)) return 'SEMI';
  if (/\bANTI\b/.test(n)) return 'ANTI';
  if (/\bLISA\b/.test(n)) return 'LISA';
  if (/\bPARE\b/.test(n)) return 'PARE';
  if (/\bACET\b/.test(n)) return 'SEMI';
  if (/\bGRANILHADO\b|\bGRAN\b/.test(n)) return 'LISA';
  return 'LISA';
}

function inferProdutoCompra(drillLinha, nomeCompleto) {
  const acab = inferAcabamentoFromNome(nomeCompleto);
  const d = norm(drillLinha);
  if (d.includes('RETIF')) return `CERAMICA RETIF ${acab}`;
  if (d.includes('BOLD')) return `CERAMICA BOLD ${acab}`;
  return null;
}

function campoH4FromDrill(drillLinha) {
  const d = norm(drillLinha);
  if (d.includes('RETIF')) return 'CERÂMICA RETIFICADA';
  if (d.includes('BOLD')) return 'CERÂMICA BOLD';
  return normUpper(drillLinha);
}

function cleanModeloLabel(atr2) {
  return String(atr2 || '')
    .replace(/\([^)]*m²[^)]*\)/gi, '')
    .replace(/\([^)]*m2[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildNomeVitrine(produtoCompra, atr1, atr2) {
  const pc = produtoCompra.replace(/^CERAMICA\b/i, 'CERAM').toUpperCase();
  const fmt = normUpper(atr1) || '';
  const mod = normUpper(cleanModeloLabel(atr2)) || '';
  return [pc, fmt, mod].filter(Boolean).join(' ');
}

async function parsePreencherSheet(xlsxPath) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(xlsxPath);
  const ws = wb.getWorksheet('Preencher');
  if (!ws) throw new Error('Aba «Preencher» não encontrada');

  const updates = [];
  const discontinue = [];

  ws.eachRow((row, n) => {
    if (n === 1) return;
    const cod = cellStr(row.getCell(1).value).toUpperCase();
    if (!cod) return;

    const atr1 = cellStr(row.getCell(2).value) || cellStr(row.getCell(7).value);
    const nomeRef = cellStr(row.getCell(3).value);
    const atr2 = cleanModeloLabel(cellStr(row.getCell(4).value));
    const drill = cellStr(row.getCell(5).value);
    let produtoCompraExplicit = cellStr(row.getCell(6).value);
    if (/^\[object/i.test(produtoCompraExplicit) || !produtoCompraExplicit) {
      produtoCompraExplicit = '';
    }

    if (/DESCONTINUAR/i.test(drill) || /DESCONTINUAR/i.test(produtoCompraExplicit)) {
      discontinue.push({ codigo_interno: cod, nomeRef });
      return;
    }

    const produto_compra =
      produtoCompraExplicit && /^CERAM/i.test(norm(produtoCompraExplicit))
        ? normUpper(produtoCompraExplicit)
        : inferProdutoCompra(drill, nomeRef || atr2);

    if (!produto_compra) {
      console.warn(`[skip] ${cod} — sem produto_compra (linha: ${drill})`);
      return;
    }

    updates.push({
      codigo_interno: cod,
      comp1: produto_compra,
      comp2: normUpper(atr1),
      comp3: normUpper(atr2),
      linha: campoH4FromDrill(drill),
      nome: buildNomeVitrine(produto_compra, atr1, atr2),
      nomeRef,
    });
  });

  return { updates, discontinue };
}

async function fetchProdutos(supabase, codes) {
  const out = [];
  const chunk = 80;
  for (let i = 0; i < codes.length; i += chunk) {
    const slice = codes.slice(i, i + chunk);
    const { data, error } = await supabase
      .from('produto')
      .select(
        'id,codigo_interno,nome,tags,ativo,categoria_id,categoria_nome,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3,campo_hierarquico_4,campo_hierarquico_5',
      )
      .in('codigo_interno', slice);
    if (error) throw error;
    out.push(...(data || []));
  }
  return out;
}

/** Pode haver mais de um registo por codigo_interno (legado) — actualiza todos. */
function groupByCodigo(rows) {
  const map = new Map();
  for (const p of rows) {
    const k = norm(p.codigo_interno);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(p);
  }
  return map;
}

function patchFromUpdate(row) {
  const categoria_nome = formatCategoriaNome('E');
  return {
    campo_hierarquico_1: row.comp1,
    campo_hierarquico_2: row.comp2,
    campo_hierarquico_3: row.comp3,
    campo_hierarquico_4: row.linha,
    nome: row.nome,
    categoria_nome,
    _tagsMerge: ['4x3:piso-remanescente', 'etapa:c. Acabamentos'],
  };
}

async function main() {
  if (!fs.existsSync(XLSX)) {
    console.error(`Falta ficheiro: ${XLSX}`);
    process.exit(1);
  }

  const { updates, discontinue } = await parsePreencherSheet(XLSX);
  const { url, serviceRoleKey } = resolveP38SupabaseAdminConfig();
  if (!url || !serviceRoleKey) {
    console.error('SUPABASE em falta');
    process.exit(1);
  }
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`[piso-remanescente] ficheiro: ${XLSX}`);
  console.log(`  actualizar hierarquia: ${updates.length}`);
  console.log(`  descontinuar (ativo=false): ${discontinue.length}`);
  if (!APPLY) {
    console.log('  (dry-run — use --apply para gravar)');
    updates.slice(0, 3).forEach((u) =>
      console.log('   ', u.codigo_interno, '→', u.comp1, '|', u.comp2, '|', u.comp3, '|', u.nome),
    );
    return;
  }

  const allCodes = [...updates.map((u) => u.codigo_interno), ...discontinue.map((d) => d.codigo_interno)];
  const existing = await fetchProdutos(supabase, allCodes);
  const byCod = groupByCodigo(existing);

  let updated = 0;
  let skipped = 0;
  for (const row of updates) {
    const list = byCod.get(norm(row.codigo_interno)) || [];
    if (!list.length) {
      console.warn(`[missing] ${row.codigo_interno}`);
      continue;
    }
    const patch = patchFromUpdate(row);
    for (const p of list) {
      if (!patchDiffers(p, patch) && norm(p.nome) === norm(patch.nome)) {
        skipped += 1;
        continue;
      }
      const tags = new Set((p.tags || []).map((t) => String(t).trim()).filter(Boolean));
      for (const t of patch._tagsMerge) tags.add(t);
      const { error } = await supabase
        .from('produto')
        .update({
          campo_hierarquico_1: patch.campo_hierarquico_1,
          campo_hierarquico_2: patch.campo_hierarquico_2,
          campo_hierarquico_3: patch.campo_hierarquico_3,
          campo_hierarquico_4: patch.campo_hierarquico_4,
          nome: patch.nome,
          categoria_nome: patch.categoria_nome,
          tags: [...tags],
          ativo: true,
        })
        .eq('id', p.id);
      if (error) throw error;
      updated += 1;
    }
  }

  let inactivated = 0;
  for (const row of discontinue) {
    const list = byCod.get(norm(row.codigo_interno)) || [];
    if (!list.length) {
      console.warn(`[missing-disc] ${row.codigo_interno}`);
      continue;
    }
    for (const p of list) {
      if (p.ativo === false) continue;
      const tags = new Set((p.tags || []).map((t) => String(t).trim()).filter(Boolean));
      tags.add('descontinuado');
      tags.add('piso-remanescente:excluido');
      const { error } = await supabase
        .from('produto')
        .update({ ativo: false, tags: [...tags] })
        .eq('id', p.id);
      if (error) throw error;
      inactivated += 1;
    }
  }

  console.log(`[piso-remanescente] OK — hierarquia: ${updated} (iguais: ${skipped}), inactivos: ${inactivated}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});