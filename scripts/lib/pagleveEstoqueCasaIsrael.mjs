/**
 * Estoque exportado para Casa Israel (SIAH) — referência e descrição fiáveis no negócio.
 * Colunas: código | formato | descrição | quantidade.
 */
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, 'docs');

function cellStr(v) {
  if (v == null) return '';
  if (typeof v === 'object' && v.text != null) return String(v.text).trim();
  if (typeof v === 'object' && v.result != null) return String(v.result).trim();
  return String(v).trim();
}

function newestXlsx(candidates) {
  if (!candidates.length) return '';
  candidates.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return candidates[0];
}

/** Estoque SIAH/PagLeve em `docs/` — env `PAGLEVE_ESTOQUE` ou `PAGLEVE_ESTOQUE_CASA_ISRAEL`. */
export function resolveEstoqueCasaIsraelPath() {
  const fromEnv = String(
    process.env.PAGLEVE_ESTOQUE || process.env.PAGLEVE_ESTOQUE_CASA_ISRAEL || '',
  ).trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
  if (!fs.existsSync(DOCS_DIR)) return '';
  const piso = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => /^ESTOQUE\s+DE\s+PISO/i.test(f) && /\.xlsx$/i.test(f))
    .map((f) => path.join(DOCS_DIR, f));
  const casa = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => /^ESTOQUE PARA CASA ISRAEL/i.test(f) && /\.xlsx$/i.test(f))
    .map((f) => path.join(DOCS_DIR, f));
  return newestXlsx(piso) || newestXlsx(casa);
}

function parseQtd(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return Number(String(v ?? '').replace(',', '.'));
}

/** Formato aproximado a partir da descrição ERP (ex. PISO 50X50 …). */
function formatoFromDescricao(descricao) {
  const m = String(descricao || '').match(/(\d{2,3})\s*[xX×]\s*(\d{2,3})/);
  if (!m) return '';
  return `${m[1]}x${m[2]}`;
}

function detectEstoqueLayout(sheet) {
  const h1 = cellStr(sheet.getRow(1).getCell(1).value).toUpperCase();
  const h2 = cellStr(sheet.getRow(1).getCell(2).value).toUpperCase();
  const h5 = cellStr(sheet.getRow(1).getCell(5).value).toUpperCase();
  if (
    h1.includes('IDSUBPRODUTO') ||
    h1.includes('SUBPRODUTO') ||
    h1 === 'CODIGO' ||
    h1.includes('CODIGO')
  ) {
    return 'siah_piso';
  }
  if (h2.includes('DESCRICAOPRODUTO') && h5.includes('QTDATUALESTOQUE')) return 'siah_piso';
  return 'casa_israel';
}

/**
 * @returns {Map<string, { codigo: string, formato: string, descricao: string, qtd: number|null }>}
 */
export async function loadEstoqueCasaIsrael(filePath = resolveEstoqueCasaIsraelPath()) {
  const map = new Map();
  if (!filePath || !fs.existsSync(filePath)) return map;

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  const sheet = wb.worksheets[0];
  if (!sheet) return map;

  const layout = detectEstoqueLayout(sheet);

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    let codigo;
    let formato;
    let descricao;
    let qtdRaw;
    if (layout === 'siah_piso') {
      codigo = cellStr(row.getCell(1).value).replace(/\.0+$/, '').trim();
      descricao = cellStr(row.getCell(2).value);
      qtdRaw = row.getCell(5).value;
      formato = formatoFromDescricao(descricao);
    } else {
      codigo = cellStr(row.getCell(1).value).replace(/\.0+$/, '').trim();
      formato = cellStr(row.getCell(2).value).replace(/×/g, 'X');
      descricao = cellStr(row.getCell(3).value);
      qtdRaw = row.getCell(4).value;
    }
    const qtd = parseQtd(qtdRaw);
    if (!codigo || !descricao) return;
    map.set(codigo, {
      codigo,
      formato,
      descricao,
      qtd: Number.isFinite(qtd) ? qtd : null,
    });
  });

  return map;
}

/** Códigos com quantidade > 0 na planilha de estoque mais recente. */
export async function loadCodigosEstoqueAtivo(filePath = resolveEstoqueCasaIsraelPath()) {
  const map = await loadEstoqueCasaIsrael(filePath);
  const ativos = new Set();
  for (const [cod, row] of map) {
    if ((row.qtd ?? 0) > 0) ativos.add(cod);
  }
  return { filePath, ativos, rows: map };
}

/**
 * Estoque PagLeve = piso SIAH + linha Savane (planilha separada).
 * Itens Savane entram no catálogo mesmo fora do cruzamento 510×PRE_OS.
 */
export async function loadCodigosEstoquePagLeveAtivo() {
  const piso = await loadCodigosEstoqueAtivo();
  const ativos = new Set(piso.ativos);
  const rows = new Map(piso.rows);

  let estoqueSavane = '';
  try {
    const { loadSavaneEstoqueSiah } = await import('./savaneEstoqueSiah.mjs');
    const sav = await loadSavaneEstoqueSiah();
    estoqueSavane = sav.filePath ? path.basename(sav.filePath) : '';
    for (const r of sav.rows) {
      if ((r.qtd ?? 0) <= 0 || !r.codigo_siah) continue;
      ativos.add(r.codigo_siah);
      const fmt = String(r.descricao_erp || '').match(/(\d{2,3})\s*[xX×]\s*(\d{2,3})/);
      rows.set(r.codigo_siah, {
        codigo: r.codigo_siah,
        formato: fmt ? `${fmt[1]}x${fmt[2]}` : '',
        descricao: r.descricao_erp,
        qtd: r.qtd,
      });
    }
  } catch {
    /* Savane opcional */
  }

  return {
    filePath: piso.filePath,
    estoqueSavane,
    ativos,
    rows,
  };
}