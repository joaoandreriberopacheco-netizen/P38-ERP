/**
 * Estoque SIAH Savane — planilha em docs/ESTOQUE SAVANE*.XLSX
 * Colunas: NOME | CODIGO PROD | DESCRICAOPRODUTO | VLR VAREJO | QTD ESTOQUE ATUAL
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const DOCS = path.join(process.cwd(), 'docs');

function cellStr(v) {
  if (v == null) return '';
  if (typeof v === 'object' && v.text != null) return String(v.text).trim();
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

function parseNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return Number(String(v ?? '').replace(',', '.'));
}

export function resolveSavaneEstoquePath() {
  const fromEnv = String(process.env.SAVANE_ESTOQUE || '').trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
  if (!fs.existsSync(DOCS)) return '';
  const files = fs
    .readdirSync(DOCS)
    .filter((f) => /^ESTOQUE\s+SAVANE/i.test(f) && /\.xlsx$/i.test(f))
    .map((f) => path.join(DOCS, f));
  if (!files.length) return '';
  files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return files[0];
}

/** Site Savane (portfolio P38) ↔ código loja SIAH — conferido com snapshot 2026-12-23. */
export const SIAH_CODIGO_TO_SITE_ID = {
  35169: '123',
  35084: '187',
  35108: '128',
  35107: '132',
  35143: '18',
  35142: '15',
  35145: '74',
};

export async function loadSavaneEstoqueSiah(filePath = resolveSavaneEstoquePath()) {
  const rows = [];
  if (!filePath || !fs.existsSync(filePath)) return { filePath, rows };

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const sheet = wb.worksheets[0];
  if (!sheet) return { filePath, rows };

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const codigo_siah = cellStr(row.getCell(2).value).replace(/\.0+$/, '').trim();
    const descricao_erp = cellStr(row.getCell(3).value);
    const preco_m2 = parseNum(row.getCell(4).value);
    const qtd = parseNum(row.getCell(5).value);
    if (!codigo_siah || !descricao_erp) return;
    const siteId = SIAH_CODIGO_TO_SITE_ID[codigo_siah] || SIAH_CODIGO_TO_SITE_ID[Number(codigo_siah)] || '';
    rows.push({
      codigo_siah,
      site_id: siteId,
      descricao_erp,
      preco_m2: Number.isFinite(preco_m2) ? preco_m2 : null,
      qtd: Number.isFinite(qtd) ? qtd : null,
    });
  });

  return { filePath, rows };
}