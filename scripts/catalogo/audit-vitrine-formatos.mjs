#!/usr/bin/env node
/**
 * Audita formatos nos catálogos B2B (paridade vitrine).
 * npm run catalogo:audit-vitrine-formatos
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  vitrineFormatAspectMeta,
  vitrineFormatWantsHorizontalThumb,
} from '../lib/savaneVitrineFormatMeta.mjs';

const ROOT = process.cwd();

const CATALOGS = [
  { label: 'Savane', glob: 'savane/classificacao/savane-completo-*.json' },
  { label: 'Alfagrês', glob: 'alfagres/classificacao/alfagres-completo-*.json' },
  { label: 'Rocha', glob: 'rocha/classificacao/rocha-completo-*.json' },
  { label: 'Formigres', glob: 'formigres/classificacao/formigres-completo-*.json' },
  { label: 'Gabriella', glob: 'gabriela/classificacao/gabriela-completo-*.json' },
  { label: 'Cejatel', glob: 'cejatel/classificacao/cejatel-completo-*.json' },
  { label: 'Carmelo Fior', glob: 'arielle/classificacao/arielle-completo-*.json' },
];

function latestJson(relGlob) {
  const dir = path.join(ROOT, 'docs', 'imports-local');
  const parts = relGlob.split('/');
  const base = parts.pop();
  const sub = path.join(dir, ...parts);
  if (!fs.existsSync(sub)) return null;
  const re = new RegExp('^' + base.replace(/\*/g, '.*').replace('.json', '\\.json$'));
  const files = fs
    .readdirSync(sub)
    .filter((f) => re.test(f) && !f.includes('resumo'))
    .map((f) => path.join(sub, f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return files[0] || null;
}

function itemFmt(item) {
  return String(item.filter_fmt || item.formato || '').trim();
}

function auditCatalog(label, jsonPath) {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const itens = data.itens || [];
  const fmtMap = new Map();
  for (const item of itens) {
    const fmt = itemFmt(item);
    if (!fmt) continue;
    if (!fmtMap.has(fmt)) fmtMap.set(fmt, []);
    fmtMap.get(fmt).push(item);
  }

  const issues = [];
  for (const [fmt, rows] of fmtMap) {
    const meta = vitrineFormatAspectMeta(fmt);
    const wantsH = vitrineFormatWantsHorizontalThumb(fmt);
    const sample = rows[0];
    const url = sample?.imagem_url || sample?.imagens?.[0]?.url || '';
    if (meta.ruler) issues.push({ kind: 'régua-longa', fmt, count: rows.length, wantsH });
    if (meta.slimFill) issues.push({ kind: 'peça-fina-palco-quadrado', fmt, count: rows.length, wantsH });
    if (!meta.ruler && !meta.slimFill && meta.ratio >= 3) {
      issues.push({ kind: 'rever-classificação-régua', fmt, count: rows.length, ratio: meta.ratio.toFixed(2) });
    }
    if (wantsH && !url) issues.push({ kind: 'sem-foto-amostra', fmt, count: rows.length });
  }

  return {
    label,
    jsonPath,
    formatoCount: fmtMap.size,
    itemCount: itens.length,
    slimFill: issues.filter((i) => i.kind === 'peça-fina-palco-quadrado').length,
    rulers: issues.filter((i) => i.kind === 'régua-longa').length,
    review: issues.filter((i) => i.kind === 'rever-classificação-régua'),
    details: issues,
  };
}

function main() {
  const reports = [];
  for (const cat of CATALOGS) {
    const p = latestJson(cat.glob);
    if (!p) {
      reports.push({ label: cat.label, skip: 'sem JSON classificação' });
      continue;
    }
    reports.push(auditCatalog(cat.label, p));
  }
  console.log(JSON.stringify({ auditedAt: new Date().toISOString(), reports }, null, 2));
}

main();