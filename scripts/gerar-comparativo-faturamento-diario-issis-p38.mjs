#!/usr/bin/env node
/**
 * Comparativo faturamento diário: PDF ISSIs (2025) × P38/Supabase (2026).
 *
 * Uso:
 *   node scripts/gerar-comparativo-faturamento-diario-issis-p38.mjs [caminho-pdf-ou-txt]
 *
 * Saída: docs/exports/ + cópia em /opt/cursor/artifacts quando possível.
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { format } from 'date-fns';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';
import { loadDotEnvFiles } from './base44-env.mjs';
import { resolveP38SupabaseAdminConfig } from './p38-supabase-admin.mjs';
import { parseIssisVentasPdfText } from './lib/parse-issis-ventas-pdf.mjs';
import { loadSalesByMonth } from './lib/vendas-sazonalidade-analise.mjs';
import {
  buildComparativoFaturamentoHtml,
  monthDailyBarChartSvg,
  monthLabelPt,
} from './lib/faturamento-diario-chart-html.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs/exports');
const ARTIFACTS_DIR = '/opt/cursor/artifacts';

function readInputText(inputPath) {
  const abs = path.resolve(inputPath);
  if (!existsSync(abs)) throw new Error(`Ficheiro não encontrado: ${abs}`);
  const ext = path.extname(abs).toLowerCase();
  if (ext === '.pdf') {
    try {
      const out = execSync(`pdftotext -layout "${abs}" -`, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }).trim();
      if (out.length > 80) return out;
    } catch {
      /* tentar .txt homónimo */
    }
    const txtSibling = abs.replace(/\.pdf$/i, '.txt');
    if (existsSync(txtSibling)) return readFileSync(txtSibling, 'utf8');
    throw new Error(
      'PDF sem texto extraível (scan?) — no ISSIs exporte .txt ou grave docs/exports/issis-relatorio-....txt com VENTAS x DIA.',
    );
  }
  return readFileSync(abs, 'utf8');
}

function p38MonthKeyForIssis(issisMonthKey) {
  const [y, m] = issisMonthKey.split('-');
  return `${Number(y) + 1}-${m}`;
}

function allMonthKeys2026UpTo(refDate) {
  const y = refDate.getFullYear();
  const maxM = refDate.getMonth() + 1;
  if (y < 2026) return [];
  const keys = [];
  for (let m = 1; m <= maxM; m += 1) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return keys;
}

async function renderPdf(html, outPath) {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle', timeout: 90_000 });
    await page.emulateMedia({ media: 'print' });
    await page.pdf({
      path: outPath,
      format: 'A4',
      landscape: true,
      printBackground: true,
      margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' },
    });
  } finally {
    await browser.close();
  }
}

loadDotEnvFiles();

const defaultPdf = path.join(ROOT, 'docs/exports/issis-relatorio-nov-dez-2025.txt');
const inputArg = process.argv[2] || defaultPdf;
let text;
try {
  text = readInputText(inputArg);
} catch (e) {
  const fallback = '/home/ubuntu/.cursor/projects/agent-repos-varejosync/uploads/relatorio_de_2025_a926.pdf';
  if (!process.argv[2] && existsSync(fallback)) {
    text = readInputText(fallback);
  } else {
    console.error(e.message);
    process.exit(1);
  }
}

const issis = parseIssisVentasPdfText(text);
if (!issis.monthKeys.length) {
  console.error('Nenhum dia VENTAS x DIA encontrado no ficheiro.');
  process.exit(1);
}

const { url, serviceRoleKey } = resolveP38SupabaseAdminConfig();
if (!url || !serviceRoleKey) {
  console.error('Credenciais Supabase em falta (npm run secrets:audit).');
  process.exit(1);
}

const refDate = new Date();
const dataCorte = format(refDate, 'yyyy-MM-dd');
const p38CompareKeys = issis.monthKeys.map(p38MonthKeyForIssis);
const p38All2026 = allMonthKeys2026UpTo(refDate);

const supabase = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
const keysToLoad = [...new Set([...p38CompareKeys, ...p38All2026])];
const p38ByMonth = await loadSalesByMonth(supabase, keysToLoad);

const comparisonMonths = issis.monthKeys.map((mk) => {
  const p38Mk = p38MonthKeyForIssis(mk);
  return {
    monthKey: mk,
    issis: monthDailyBarChartSvg(issis.byMonth[mk] || {}, mk, {
      title: `ISSIs — ${monthLabelPt(mk)}`,
      subtitle: 'Total Venta (líquido)',
      color: '#7c3aed',
      fullMonthAxis: true,
    }),
    p38: monthDailyBarChartSvg(p38ByMonth[p38Mk] || {}, p38Mk, {
      title: `P38 — ${monthLabelPt(p38Mk)}`,
      subtitle: 'Faturamento líquido diário',
      color: '#2563eb',
      refDateKey: dataCorte,
      fullMonthAxis: true,
    }),
  };
});

const compareP38Set = new Set(p38CompareKeys);
const extraP38Months = p38All2026
  .filter((mk) => !compareP38Set.has(mk))
  .map((mk) =>
    monthDailyBarChartSvg(p38ByMonth[mk] || {}, mk, {
      title: `P38 — ${monthLabelPt(mk)}`,
      subtitle: 'Somente ERP',
      color: '#2563eb',
      refDateKey: dataCorte,
      fullMonthAxis: true,
    }),
  );

const issisPeriodo =
  issis.periodo?.desde && issis.periodo?.hasta
    ? `${issis.periodo.desde} a ${issis.periodo.hasta}`
    : issis.monthKeys.join(', ');

const report = {
  dataCorte,
  issisFonte: `ISSIs Empresarial (${issisPeriodo}) · ${path.basename(inputArg)}`,
  months: comparisonMonths,
  extraP38Months,
};

const html = buildComparativoFaturamentoHtml(report);
const htmlName = `P38-faturamento-diario-issis-p38-${dataCorte}.html`;
const pdfName = `P38-faturamento-diario-issis-p38-${dataCorte}.pdf`;
const htmlPath = path.join(OUT_DIR, htmlName);
const pdfPath = path.join(OUT_DIR, pdfName);

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(htmlPath, html, 'utf8');
await renderPdf(html, pdfPath);

try {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });
  copyFileSync(pdfPath, path.join(ARTIFACTS_DIR, pdfName));
  copyFileSync(htmlPath, path.join(ARTIFACTS_DIR, htmlName));
} catch {
  /* opcional */
}

console.log(`Meses ISSIs: ${issis.monthKeys.join(', ')}`);
console.log(`HTML: ${htmlPath}`);
console.log(`PDF: ${pdfPath}`);