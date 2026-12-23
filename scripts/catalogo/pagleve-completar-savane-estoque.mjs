#!/usr/bin/env node
/**
 * Inclui no PagLeve itens do estoque Savane (SIAH) com ficha + fotos savane.com.br.
 *
 * npm run catalogo:completar-savane-pagleve
 */
import fs from 'node:fs';
import path from 'node:path';
import { readJson, snapshotPath } from '../lib/catalogoPaths.mjs';
import { loadSnapshotFromFile } from '../lib/savaneSnapshot.mjs';
import { loadSavaneEstoqueSiah } from '../lib/savaneEstoqueSiah.mjs';
import { classificarSavane } from '../lib/savaneClassificar.mjs';
import {
  extractImagensFromSavane,
  savaneProdutoPageUrl,
} from '../lib/savaneCatalog.mjs';
import { modeloComercialCatalogo } from '../lib/raioXProdutoDescricao.mjs';
import { resolveFormatoPagLeve } from '../lib/pagleveFormatoOcr.mjs';

const ROOT = process.cwd();
const BASE_CSV = path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv');
const PRECO_JSON = path.join(ROOT, 'files', 'pagleve', 'precos-pre-os.json');
const OUT_AUDIT = path.join(ROOT, 'files', 'pagleve', 'pagleve-savane-estoque-composicao.json');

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

function imagensJsonFrom(prod, imagens) {
  const urls = imagens.map((i) => i.url).filter((u) => u.startsWith('http'));
  if (!urls.length) return '';
  return `[${urls.join(',')}]`;
}

function buildCsvRow(estoqueRow, prod) {
  const codigo = estoqueRow.codigo_siah;
  const descricao_erp = estoqueRow.descricao_erp;
  const formato =
    prod.formato ||
    resolveFormatoPagLeve(descricao_erp, '') ||
    '';
  const classif = classificarSavane(prod);
  const imagens = extractImagensFromSavane(prod);
  const imagem_url = imagens[0]?.url || prod.imagem_url || '';
  const evidencia_url = savaneProdutoPageUrl(prod);
  const modelo =
    modeloComercialCatalogo(codigo, descricao_erp, prod.titulo, prod.titulo) ||
    prod.titulo ||
    codigo;
  const descricao_no_site = `${prod.titulo} · ${formato} · ${classif.rotulo || classif.acabamento_label}`.trim();

  return {
    codigo,
    formato: String(formato).toLowerCase(),
    modelo: String(modelo).toUpperCase().slice(0, 80),
    descricao_erp,
    fabricante_grupo: 'Savane',
    marca_no_site: 'Savane',
    descricao_no_site,
    evidencia_url,
    imagem_url,
    imagens_json: imagensJsonFrom(prod, imagens),
    status: evidencia_url.startsWith('http') && imagem_url ? 'confirmado_site' : 'pendente',
    sites_consultados: 'savane.com.br',
    match_metodo: `savane_site:${prod.id}`,
    match_score: '100',
    observacao: 'entrada estoque Savane 22/12/26; fora 510×PRE_OS',
    _preco_m2: estoqueRow.preco_m2,
  };
}

function mergePrecos(entries) {
  if (!entries.length || !fs.existsSync(PRECO_JSON)) return;
  const payload = JSON.parse(fs.readFileSync(PRECO_JSON, 'utf8'));
  const itens = payload.itens || [];
  const byCod = new Map(itens.map((x) => [String(x.codigo_siah), x]));
  for (const e of entries) byCod.set(String(e.codigo_siah), { ...byCod.get(e.codigo_siah), ...e });
  payload.itens = [...byCod.values()].sort((a, b) =>
    String(a.codigo_siah).localeCompare(String(b.codigo_siah), 'pt-BR', { numeric: true }),
  );
  payload.count = payload.itens.length;
  payload.geradoEm = new Date().toISOString();
  fs.writeFileSync(PRECO_JSON, `${JSON.stringify(payload, null, 2)}\n`);
}

async function main() {
  const snapshot = loadSnapshotFromFile(readJson(snapshotPath('savane')));
  if (!snapshot?.produtos?.length) {
    console.error('Snapshot Savane ausente. Rode: npm run catalogo:snapshot-savane');
    process.exit(1);
  }
  const byId = new Map(snapshot.produtos.map((p) => [String(p.id), p]));
  const { filePath: estoquePath, rows: estoqueRows } = await loadSavaneEstoqueSiah();
  if (!estoqueRows.length) {
    console.error('Planilha ESTOQUE SAVANE não encontrada em docs/');
    process.exit(1);
  }

  const { headers, rows } = parseCsv(BASE_CSV);
  const byCodigo = new Map(rows.map((r) => [String(r.codigo), r]));
  const audit = [];
  const precoEntries = [];
  let added = 0;
  let updated = 0;

  for (const est of estoqueRows) {
    const siteId = est.site_id;
    const prod = siteId ? byId.get(String(siteId)) : null;
    if (!prod) {
      audit.push({ codigo_siah: est.codigo_siah, erro: 'sem_produto_site', site_id: siteId });
      continue;
    }
    const { _preco_m2, ...csvRow } = buildCsvRow(est, prod);
    const prev = byCodigo.get(String(est.codigo_siah));
    if (prev) {
      Object.assign(prev, csvRow);
      updated += 1;
    } else {
      rows.push(csvRow);
      byCodigo.set(String(est.codigo_siah), csvRow);
      added += 1;
    }
    if (_preco_m2 != null && Number.isFinite(_preco_m2)) {
      precoEntries.push({
        codigo_siah: est.codigo_siah,
        descricao: csvRow.descricao_erp,
        preco_varejo_m2: _preco_m2,
      });
    }
    audit.push({
      codigo_siah: est.codigo_siah,
      site_id: siteId,
      titulo: prod.titulo,
      url: csvRow.evidencia_url,
      fotos: (csvRow.imagens_json || '').split('http').length - 1,
    });
  }

  mergePrecos(precoEntries);
  rows.sort((a, b) => String(a.codigo).localeCompare(String(b.codigo), 'pt-BR', { numeric: true }));
  writeCsv(BASE_CSV, headers, rows);

  fs.writeFileSync(
    OUT_AUDIT,
    `${JSON.stringify({ geradoEm: new Date().toISOString(), estoque: path.basename(estoquePath), added, updated, audit }, null, 2)}\n`,
  );

  console.log(JSON.stringify({ ok: true, added, updated, base: rows.length, audit: OUT_AUDIT }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});