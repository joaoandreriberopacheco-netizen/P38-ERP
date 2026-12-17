/**
 * Tabela Comercial Exportadora (XLS → JSON). Preços em R$/m² paletizado (vigência 02/2024).
 */
import fs from 'node:fs';
import path from 'node:path';
import { normFmt } from './formigresCatalog.mjs';

const JSON_PATH = path.join(process.cwd(), 'files', 'cejatel', 'tabela-exportadora-comercial.json');

/** Acréscimo no catálogo B2B sobre o valor da tabela exportadora. */
export const CEJATEL_MARKUP_CATALOGO_PCT = 16.25;

export function cejatelMarkupFator() {
  return 1 + CEJATEL_MARKUP_CATALOGO_PCT / 100;
}

let cached = null;

export function loadTabelaExportadora() {
  if (cached) return cached;
  if (!fs.existsSync(JSON_PATH)) return null;
  cached = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  return cached;
}

function stripAccents(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normTokens(s) {
  return stripAccents(s)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function normMarcaKey(nome = '') {
  const k = stripAccents(nome).trim().toLowerCase();
  if (k.includes('prime')) return 'Raffinato Prime';
  if (k.includes('raffinato hd') || k === 'raffinato') return 'Raffinato HD';
  if (k.includes('premier')) return 'Premier';
  if (k.includes('cejatel')) return 'Cejatel';
  return stripAccents(nome).trim();
}

/** Formatos Cejatel Woo → chave tabela */
const FORMATO_ALIASES = {
  '53x53': '53x53',
  '30x58': '30x58',
  '31x59': '31x59',
  '50x50': '50x50',
  '56x117': '56x117',
  '58x119': '58x119',
  '29x119': '29x119',
  '60x60': '60x60',
  '68x68': '68x68',
  '67x67': '68x68',
  '59x59': '59x59',
};

function normFormatoProd(raw) {
  let fmt = normFmt(raw);
  if (FORMATO_ALIASES[fmt]) fmt = FORMATO_ALIASES[fmt];
  return fmt;
}

function normTexturaKey(raw) {
  const t = stripAccents(raw).toUpperCase();
  if (/MAIOR RESIST|ANTIDERRAP|GRANILHAD|EXTERN/.test(t)) return 'MAIOR RESISTÊNCIA AO ESCORREGAMENTO';
  if (/MADEIRA/.test(t) && /RELEVO/.test(t)) return 'MADEIRA COM RELEVO';
  if (/MADEIRA/.test(t) && /LISO/.test(t)) return 'MADEIRA LISO';
  if (/BRILH|POLID/.test(t)) return 'BRILHO';
  if (/ACETIN/.test(t)) return 'ACETINADO';
  return t;
}

export function texturaFromProduto(prod) {
  const info = String(prod?.acabamento_info || '');
  const acab = String(prod?.acabamento || '');
  const blob = `${acab} ${info}`;
  if (/antiderrap|granilhad/i.test(blob)) return 'MAIOR RESISTÊNCIA AO ESCORREGAMENTO';
  if (/brilh/i.test(blob)) return 'BRILHO';
  if (/acetin/i.test(blob)) return 'ACETINADO';
  if (/polid/i.test(blob)) return 'BRILHO';
  return normTexturaKey(blob) || 'ACETINADO';
}

function normTexturaTable(textura) {
  return normTexturaKey(textura);
}

function tituloNomeTokens(titulo) {
  const semFmt = String(titulo || '').replace(/\d+\s*[x×]\s*\d+.*/i, '').trim();
  return normTokens(semFmt);
}

function produtoMatchScore(tituloTokens, nomeProduto) {
  const ref = normTokens(nomeProduto);
  if (!ref.length || !tituloTokens.length) return 0;
  const refStr = ref.join(' ');
  const titStr = tituloTokens.join(' ');
  if (titStr.includes(refStr) || refStr.includes(titStr)) return 100;
  const overlap = ref.filter((t) => tituloTokens.includes(t)).length;
  if (overlap >= 2) return 60 + overlap;
  if (overlap === 1 && ref.length === 1) return 40;
  return 0;
}

/**
 * @returns {{ preco_tabela: number, motivo: string, produto?: string } | null}
 */
export function lookupPrecoExportadora(prod, options = {}) {
  const tabela = loadTabelaExportadora();
  if (!tabela?.linhas?.length) return null;

  const marca = normMarcaKey(options.marcaNome || prod.marca_nome);
  const formato = normFormatoProd(prod?.formato || prod?.titulo || '');
  const textura = texturaFromProduto(prod);
  const texturaNorm = normTexturaTable(textura);
  const tituloTokens = tituloNomeTokens(prod.titulo);

  let best = null;
  for (const row of tabela.linhas) {
    if (row.marca !== marca) continue;
    if (row.formato !== formato) continue;
    if (normTexturaTable(row.textura) !== texturaNorm) continue;
    const score = produtoMatchScore(tituloTokens, row.produto);
    if (score <= 0) continue;
    if (!best || score > best.score) {
      best = { score, preco_tabela: row.preco_m2_tabela, produto: row.produto, via: 'produto' };
    }
  }
  if (best) {
    return {
      preco_tabela: best.preco_tabela,
      motivo: `exportadora-${best.via}:${best.produto}`,
    };
  }

  for (const seg of tabela.segmentos || []) {
    if (seg.marca !== marca || seg.formato !== formato) continue;
    if (normTexturaTable(seg.textura) !== texturaNorm) continue;
    return {
      preco_tabela: seg.preco_m2_tabela,
      motivo: 'exportadora-segmento',
    };
  }

  return null;
}