#!/usr/bin/env node
/**
 * Completa as novatas do estoque (fora do cruzamento 510×PRE_OS) usando ficha histórica
 * e/ou irmã do catálogo. Grava linhas em pagleve-base-cruzada.csv + preços do Excel.
 *
 * npm run catalogo:completar-novos-por-irma
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { modeloComercialCatalogo } from '../lib/raioXProdutoDescricao.mjs';
import { resolveEstoqueCasaIsraelPath, loadEstoqueCasaIsrael } from '../lib/pagleveEstoqueCasaIsrael.mjs';

const ROOT = process.cwd();
const IRMAOS_JSON =
  process.env.PAGLEVE_NOVOS_IRMAOS ||
  path.join(ROOT, 'files', 'pagleve', 'pagleve-novos-irmaos-2026-12-10.json');
const BASE_CSV = path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv');
const RAIOX_CSV = path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv');
const PRECO_JSON = path.join(ROOT, 'files', 'pagleve', 'precos-pre-os.json');
const OUT_AUDIT = path.join(ROOT, 'files', 'pagleve', 'pagleve-novos-composicao.json');
const HIST_JSON = path.join(ROOT, 'files', 'pagleve', 'classificacao', 'pagleve-estoque-2026-10-16.json');

let historicBySiah = null;

function loadHistoric() {
  if (historicBySiah) return historicBySiah;
  historicBySiah = new Map();
  if (!fs.existsSync(HIST_JSON)) return historicBySiah;
  const items = JSON.parse(fs.readFileSync(HIST_JSON, 'utf8')).itens || [];
  for (const it of items) {
    const keys = [it.codigo_tintao, it.codigo_siah, it.referencia].filter(Boolean).map(String);
    for (const k of keys) historicBySiah.set(k, it);
    const core = descCore(it.descricao_erp || it.descricao);
    if (core) historicBySiah.set(`core:${core}`, it);
  }
  return historicBySiah;
}

function historicFichaFor(item) {
  const map = loadHistoric();
  const cod = item.codigo_novo;
  let hit = map.get(cod);
  if (!hit) {
    hit = map.get(`core:${descCore(item.descricao_erp)}`);
  }
  if (!hit && fs.existsSync(HIST_JSON)) {
    const items = JSON.parse(fs.readFileSync(HIST_JSON, 'utf8')).itens || [];
    const core = descCore(item.descricao_erp);
    hit = items.find((it) => descCore(it.descricao_erp || it.descricao) === core);
  }
  if (!hit) return item.ficha_propria_historica;
  if (item.ficha_propria_historica?.url?.startsWith('http') && validImg(item.ficha_propria_historica?.imagem)) {
    return item.ficha_propria_historica;
  }
  return {
    tipo: 'ficha_historica_lookup',
    codigo: hit.codigo_tintao,
    modelo: hit.catalogo_nome_modelo || hit.modelo,
    marca: hit.marca_nome,
    fabricante: hit.fabricante_grupo,
    url: hit.produto_url || item.ficha_propria_historica?.url || '',
    imagem: hit.imagem_url || item.ficha_propria_historica?.imagem || '',
    imagens_json: hit.imagens?.map((x) => x.url).filter(Boolean),
  };
}

const CSV_FIELDS = [
  'codigo',
  'formato',
  'modelo',
  'descricao_erp',
  'fabricante_grupo',
  'marca_no_site',
  'descricao_no_site',
  'evidencia_url',
  'imagem_url',
  'imagens_json',
  'status',
  'sites_consultados',
  'match_metodo',
  'match_score',
  'observacao',
];

function parseLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (c === ',' && !q) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function parseCsv(filePath) {
  const text = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n').trim();
  const lines = text.split('\n');
  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cols = parseLine(line);
    const o = {};
    headers.forEach((h, i) => {
      o[h] = cols[i] ?? '';
    });
    return o;
  });
  return { headers, rows };
}

function esc(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(filePath, headers, rows) {
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => esc(r[h] ?? '')).join(','));
  }
  fs.writeFileSync(filePath, `${lines.join('\n')}\n`);
}

function validImg(u) {
  const s = String(u || '').trim();
  return s.startsWith('http') && !/sem imagem/i.test(s);
}

function hostFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function imagensJsonFrom(ficha, siblingRow, primaryImg) {
  const own = ficha?.imagens_json;
  if (Array.isArray(own) && own.length) {
    return `[${own.map((u) => (String(u).startsWith('http') ? u : '')).filter(Boolean).join(',')}]`;
  }
  if (validImg(primaryImg) && ficha?.url?.startsWith('http')) {
    return `[${primaryImg}]`;
  }
  const raw = String(siblingRow?.imagens_json || '').trim();
  if (String(ficha?.url || '').includes('lumeceramica.com.br') && !validImg(primaryImg)) return '';
  if (raw.startsWith('[') && validImg(primaryImg)) return raw;
  if (validImg(primaryImg)) return `[${primaryImg}]`;
  return '';
}

function normDesc(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mesmo texto ERP/SIAH com ou sem prefixo "PISO". */
function descCore(s) {
  return normDesc(s).replace(/^PISO /, '');
}

async function loadExcelPrecos() {
  const map = new Map();
  const p = resolveEstoqueCasaIsraelPath();
  const est = await loadEstoqueCasaIsrael(p);
  for (const [cod, row] of est) {
    map.set(cod, { descricao: row.descricao, preco_varejo_m2: null });
  }
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(p);
  const sheet = wb.worksheets[0];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const cod = String(row.getCell(1).value ?? '').replace(/\.0+$/, '').trim();
    const preco = Number(row.getCell(3).value);
    if (cod && Number.isFinite(preco)) {
      const prev = map.get(cod) || { descricao: String(row.getCell(2).value ?? '') };
      map.set(cod, { ...prev, preco_varejo_m2: preco });
    }
  });
  return map;
}

function mergePrecosBatch(entries) {
  if (!entries.length || !fs.existsSync(PRECO_JSON)) return;
  const payload = JSON.parse(fs.readFileSync(PRECO_JSON, 'utf8'));
  const itens = payload.itens || [];
  const byCod = new Map(itens.map((x) => [String(x.codigo_siah), x]));
  for (const e of entries) byCod.set(e.codigo_siah, { ...byCod.get(e.codigo_siah), ...e });
  const merged = [...byCod.values()].sort((a, b) =>
    String(a.codigo_siah).localeCompare(String(b.codigo_siah), 'pt-BR', { numeric: true }),
  );
  payload.itens = merged;
  payload.count = merged.length;
  payload.geradoEm = new Date().toISOString();
  fs.writeFileSync(PRECO_JSON, `${JSON.stringify(payload, null, 2)}\n`);
}

function composeRow(item, siblingRow, excelRow) {
  const codigo = item.codigo_novo;
  const descricao_erp = excelRow?.descricao || item.descricao_erp;
  const formato = (item.formato || '').toLowerCase();
  const f = historicFichaFor(item);
  const ir = item.irmao_recomendado;

  let fabricante = f?.fabricante || ir?.fabricante || siblingRow?.fabricante_grupo || '';
  let marca = f?.marca || ir?.marca || siblingRow?.marca_no_site || '';
  let evidencia_url = '';
  let imagem_url = '';
  let fonte = 'irmao';

  if (f?.url?.startsWith('http')) {
    evidencia_url = f.url;
    fonte = f.tipo?.includes('historica') ? 'ficha_historica' : 'ficha';
  }
  if (!evidencia_url && ir?.url?.startsWith('http')) {
    evidencia_url = ir.url;
    fonte = 'irmao';
  }

  const isLume = String(evidencia_url || f?.url || '').includes('lumeceramica.com.br');

  if (validImg(f?.imagem)) {
    imagem_url = f.imagem;
    fonte = `${fonte}+img_propria`;
  } else if (!isLume && validImg(ir?.imagem)) {
    imagem_url = ir.imagem;
  } else if (!isLume && validImg(siblingRow?.imagem_url)) {
    imagem_url = siblingRow.imagem_url;
  }

  const modelo =
    modeloComercialCatalogo(codigo, descricao_erp, f?.modelo || ir?.modelo || '', f?.modelo || '') ||
    (f?.modelo || ir?.modelo || codigo);

  const descricao_no_site = `${modelo} · ${formato}`.trim();

  const irmaoCod = ir?.codigo || '';
  const observacao = [
    'entrada estoque 21/12/26',
    `composicao_${fonte}`,
    irmaoCod ? `irmao=${irmaoCod}` : '',
    f?.codigo && f.codigo !== codigo ? `ficha_ref=${f.codigo}` : '',
  ]
    .filter(Boolean)
    .join('; ');

  const status = evidencia_url.startsWith('http')
    ? validImg(imagem_url)
      ? 'confirmado_site'
      : 'confirmado_site'
    : 'indicacao_joao';

  return {
    codigo,
    formato,
    modelo: String(modelo).toUpperCase().slice(0, 80),
    descricao_erp,
    fabricante_grupo: fabricante,
    marca_no_site: marca,
    descricao_no_site,
    evidencia_url,
    imagem_url,
    imagens_json: imagensJsonFrom(f, siblingRow, imagem_url),
    status,
    sites_consultados: hostFromUrl(evidencia_url) || siblingRow?.sites_consultados || '',
    match_metodo: `irmao_composto:${irmaoCod || '—'}`,
    match_score: ir?.score ? String(Math.round(ir.score)) : siblingRow?.match_score || '70',
    observacao,
    _preco_m2: excelRow?.preco_varejo_m2 ?? null,
    _irmao: irmaoCod,
    _fonte: fonte,
  };
}

async function main() {
  if (!fs.existsSync(IRMAOS_JSON)) {
    console.error('Falta', IRMAOS_JSON);
    process.exit(1);
  }
  const plan = JSON.parse(fs.readFileSync(IRMAOS_JSON, 'utf8'));
  const { headers, rows } = parseCsv(BASE_CSV);
  const byCodigo = new Map(rows.map((r) => [String(r.codigo), r]));
  const excel = await loadExcelPrecos();

  const audit = [];
  const precoEntries = [];
  let added = 0;
  for (const item of plan.itens) {
    const cod = item.codigo_novo;
    const isComposed = byCodigo.has(cod) && String(byCodigo.get(cod).observacao || '').includes('entrada estoque');
    if (byCodigo.has(cod) && !isComposed) {
      audit.push({ codigo: cod, skip: 'ja_na_base' });
      continue;
    }
    if (isComposed) {
      rows.splice(
        rows.findIndex((r) => String(r.codigo) === cod),
        1,
      );
    }
    const ir = item.irmao_recomendado;
    const siblingRow = ir?.codigo ? byCodigo.get(String(ir.codigo)) : null;
    const excelRow = excel.get(cod);
    const row = composeRow(item, siblingRow, excelRow);
    const { _preco_m2, _irmao, _fonte, ...csvRow } = row;
    rows.push(csvRow);
    byCodigo.set(cod, csvRow);
    if (_preco_m2 != null && Number.isFinite(_preco_m2)) {
      precoEntries.push({
        codigo_siah: cod,
        descricao: csvRow.descricao_erp,
        preco_varejo_m2: _preco_m2,
        descricao_norm: normDesc(csvRow.descricao_erp),
      });
    }
    audit.push({
      codigo: cod,
      irmao: _irmao,
      fonte: _fonte,
      preco_m2: _preco_m2,
      url: csvRow.evidencia_url,
      imagem: csvRow.imagem_url ? 'sim' : 'nao',
    });
    added++;
  }

  mergePrecosBatch(precoEntries);
  rows.sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), 'pt-BR', { numeric: true }));
  writeCsv(BASE_CSV, headers, rows);
  if (fs.existsSync(RAIOX_CSV)) writeCsv(RAIOX_CSV, headers, rows);

  fs.writeFileSync(
    OUT_AUDIT,
    `${JSON.stringify({ geradoEm: new Date().toISOString(), added, audit }, null, 2)}\n`,
  );

  console.log(JSON.stringify({ ok: true, added, base: rows.length, audit: OUT_AUDIT }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});