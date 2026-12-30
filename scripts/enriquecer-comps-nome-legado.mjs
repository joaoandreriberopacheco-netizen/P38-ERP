#!/usr/bin/env node
/**
 * Enriquece nome + comp2 (quando vazio) a partir do Excel legado 4×3.
 * Uso típico: torneiras (nome comercial), ralos (AVULSO), famílias ainda “repetidas”.
 *
 *   node scripts/enriquecer-comps-nome-legado.mjs --xlsx docs/exports/P38-catalogo-4x3-completo-legado-joao.xlsx
 *   node scripts/enriquecer-comps-nome-legado.mjs --xlsx ... --familias TORNEIRA,RALO,RESISTÊNCIA --apply
 *   node scripts/enriquecer-comps-nome-legado.mjs --xlsx ... --from-auditoria --apply
 *   node scripts/enriquecer-comps-nome-legado.mjs --xlsx ... --todos --apply
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { loadDotEnvFiles } from './base44-env.mjs';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';
import { mergeCatalogTagsAfter4x3Sync, normUpper } from './lib/catalogo4x3ProdutoEntityPatch.mjs';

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
    || wb.worksheets.find((s) => /4.?3/i.test(s.name))
    || wb.worksheets[0];

  const colIndex = {};
  ws.getRow(1).eachCell((cell, col) => {
    const key = cellStr(cell).toLowerCase().replace(/\s+/g, '_');
    if (key) colIndex[key] = col;
  });
  const pick = (row, key) => {
    const col = colIndex[key];
    if (!col) return '';
    return cellStr(row.getCell(col));
  };

  const byCodigo = new Map();
  ws.eachRow((row, rowNum) => {
    if (rowNum === 1) return;
    const codigo = pick(row, 'codigo_interno').toUpperCase();
    if (!codigo) return;
    byCodigo.set(codigo, {
      comp1: pick(row, 'comp1'),
      comp2: pick(row, 'comp2'),
      comp3: pick(row, 'comp3'),
      sku_atual: pick(row, 'sku_atual'),
      novo_sku: pick(row, 'novo_sku'),
    });
  });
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

/** Sufixo discriminante quando comp2 no legado está vazio. */
function inferComp2FromNome(h1, richNome, legRow) {
  if (legRow.comp2 && String(legRow.comp2).trim()) return String(legRow.comp2).trim();

  const h1n = norm(h1);
  const full = String(richNome ?? '').trim();
  const fullN = norm(full);
  if (!fullN || !h1n) return '';

  if (h1n === 'RALO' || h1n.startsWith('RALO ')) {
    if (/SIMPLES|REBOUCAS|SOCEL/i.test(full) && !/\d{2,}X\d{2}/i.test(full)) return 'AVULSO';
  }

  const prefixes = [h1, richNome.split(/\s+/).slice(0, 3).join(' ')]
    .map((p) => norm(p))
    .filter(Boolean);
  for (const p of prefixes) {
    if (fullN.startsWith(p) && full.length > p.length) {
      const rest = full.slice(full.toUpperCase().indexOf(p) + p.length).trim();
      if (rest && rest.length >= 2) return rest;
    }
  }

  if (fullN.startsWith(h1n) && full.length > h1.length) {
    return full.slice(h1.length).trim();
  }
  return '';
}

function matchesFamilia(h1, patterns) {
  const n = norm(h1);
  if (!n) return false;
  for (const p of patterns) {
    const pn = norm(p);
    if (!pn) continue;
    if (n === pn) return true;
    if (n.startsWith(`${pn} `)) return true;
  }
  return false;
}

function loadAuditoriaCsv() {
  const candidates = [
    '/opt/cursor/artifacts/produtos-descricao-generica-atual.csv',
    '/opt/cursor/artifacts/produtos-descricao-generica.csv',
  ];
  for (const csvPath of candidates) {
    if (!fs.existsSync(csvPath)) continue;
    const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).slice(1).filter(Boolean);
    return [
      ...new Set(
        lines
          .map((l) => l.split(';')[0]?.replace(/^"|"$/g, '').trim().toUpperCase())
          .filter(Boolean),
      ),
    ];
  }
  return null;
}

async function fetchByFamilias(supabase, patterns) {
  const { data, error } = await supabase
    .from('produto')
    .select(
      'id,codigo_interno,nome,tags,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3',
    )
    .eq('ativo', true)
    .not('codigo_interno', 'is', null);
  if (error) throw new Error(error.message);
  return (data || []).filter((p) => matchesFamilia(p.campo_hierarquico_1, patterns));
}

async function fetchByCodigos(supabase, codigos) {
  const out = [];
  for (let i = 0; i < codigos.length; i += 80) {
    const slice = codigos.slice(i, i + 80);
    const { data, error } = await supabase
      .from('produto')
      .select(
        'id,codigo_interno,nome,tags,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3',
      )
      .in('codigo_interno', slice);
    if (error) throw new Error(error.message);
    out.push(...(data || []));
  }
  return out;
}

function dedupeRaloNome(nome, h1, h2) {
  let n = String(nome ?? '').trim();
  const h1s = String(h1 ?? '').trim();
  const h2s = String(h2 ?? '').trim();
  if (h1s && h2s && n.toUpperCase().endsWith(h2s.toUpperCase())) {
    const prefix = `${h1s} ${h2s}`;
    if (n.toUpperCase() === prefix.toUpperCase()) return prefix;
    if (n.toUpperCase().startsWith(prefix.toUpperCase())) return n;
    n = n.replace(new RegExp(`\\s*${h2s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '').trim();
  }
  return n;
}

async function main() {
  const argv = process.argv.slice(2);
  let xlsx = '';
  let sheet = '';
  let apply = false;
  let fromAuditoria = false;
  let todos = false;
  const familias = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--xlsx' && argv[i + 1]) xlsx = argv[++i];
    else if (argv[i] === '--sheet' && argv[i + 1]) sheet = argv[++i];
    else if (argv[i] === '--apply') apply = true;
    else if (argv[i] === '--from-auditoria') fromAuditoria = true;
    else if (argv[i] === '--todos') todos = true;
    else if (argv[i] === '--familias' && argv[i + 1]) {
      familias.push(...argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    }
  }
  if (!xlsx) {
    console.error(
      'Uso: --xlsx <legado.xlsx> [--familias A,B] [--from-auditoria] [--apply]',
    );
    process.exit(1);
  }

  const legacy = await loadLegacyRows(path.resolve(xlsx), sheet);
  const supabase = requireP38SupabaseAdmin();

  let produtos = [];
  if (todos) {
    const { data, error } = await supabase
      .from('produto')
      .select(
        'id,codigo_interno,nome,tags,campo_hierarquico_1,campo_hierarquico_2,campo_hierarquico_3',
      )
      .eq('ativo', true)
      .not('codigo_interno', 'is', null);
    if (error) throw new Error(error.message);
    produtos = data || [];
  }
  if (familias.length) {
    const extra = await fetchByFamilias(supabase, familias);
    const byId = new Map(produtos.map((p) => [p.id, p]));
    for (const p of extra) byId.set(p.id, p);
    produtos = [...byId.values()];
  }
  if (fromAuditoria) {
    const codes = loadAuditoriaCsv();
    if (!codes?.length) {
      console.error('CSV auditoria não encontrado — corra auditar-produtos-descricao-generica.mjs --csv …');
      process.exit(1);
    }
    const extra = await fetchByCodigos(supabase, codes);
    const byId = new Map(produtos.map((p) => [p.id, p]));
    for (const p of extra) byId.set(p.id, p);
    produtos = [...byId.values()];
  }
  if (!produtos.length) {
    console.error('Nenhum produto alvo — use --todos, --familias e/ou --from-auditoria');
    process.exit(1);
  }

  const plan = [];
  for (const atual of produtos) {
    const cod = String(atual.codigo_interno).toUpperCase();
    const leg = legacy.get(cod);
    if (!leg) continue;

    const richNome = nomeLegadoRico(leg);
    const body = {};
    const curNome = String(atual.nome ?? '').trim();

    if (richNome && richNome.length > curNome.length) {
      body.nome = dedupeRaloNome(richNome, atual.campo_hierarquico_1, atual.campo_hierarquico_2);
    } else if (richNome && norm(richNome) !== norm(curNome) && curNome.length <= norm(atual.campo_hierarquico_1 || '').length + 2) {
      body.nome = richNome;
    }

    const h2cur = String(atual.campo_hierarquico_2 ?? '').trim();
    if (!h2cur) {
      const h2 = inferComp2FromNome(atual.campo_hierarquico_1, richNome || curNome, leg);
      if (h2) body.campo_hierarquico_2 = normUpper(h2) === 'AVULSO' ? 'AVULSO' : h2;
    }

    if (Object.keys(body).length === 0) continue;
    plan.push({ cod, atual, body, richNome });
  }

  console.log('[enriquecer-legado]', {
    xlsx: path.resolve(xlsx),
    alvos: produtos.length,
    com_plano: plan.length,
    apply,
  });

  for (const item of plan.slice(0, 35)) {
    console.log(`\n${item.cod}`);
    if (item.body.nome) console.log(`  nome: ${item.atual.nome || '—'} → ${item.body.nome}`);
    if (item.body.campo_hierarquico_2) {
      console.log(
        `  H2: ${item.atual.campo_hierarquico_2 || '—'} → ${item.body.campo_hierarquico_2}`,
      );
    }
  }
  if (plan.length > 35) console.log(`\n… +${plan.length - 35}`);

  if (!apply) {
    console.log('\nDry-run. Para gravar: --apply');
    return;
  }

  let ok = 0;
  let fail = 0;
  for (const { cod, atual, body } of plan) {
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