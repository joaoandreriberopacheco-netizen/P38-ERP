/**
 * Sufixo no comp3 (atributo 2 / modelo): quantidade fator-1 (M²) por unidade vitrine (CX).
 * Ex.: `CERAMICA BOLD ANTI 45X45 MIRACEMA (2,00 M²/ CX)`
 *
 * Lógica alinhada a `src/lib/productUnits.js` (sem import @/ — scripts Node puros).
 */

function normalizeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeUnitCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/²/g, '2')
    .replace(/\s/g, '');
}

function normalizeAlternativeUnits(product) {
  return (Array.isArray(product?.unidades_alternativas) ? product.unidades_alternativas : []).filter(
    (item) => item?.unidade && item.ativo !== false,
  );
}

function resolvePrimaryFromFactorOne(product, fallbackUnit = 'UN') {
  const alternativas = normalizeAlternativeUnits(product);
  const fatorUm = alternativas.filter((item) => normalizeNumber(item.fator_conversao, 0) === 1);
  if (fatorUm.length === 1) return normalizeUnitCode(fatorUm[0].unidade);
  if (fatorUm.length > 1) {
    const principalAtual = normalizeUnitCode(product?.unidade_principal);
    const match = fatorUm.find((item) => normalizeUnitCode(item.unidade) === principalAtual);
    return normalizeUnitCode(match?.unidade || fatorUm[0].unidade);
  }
  return normalizeUnitCode(product?.unidade_principal) || normalizeUnitCode(fallbackUnit) || 'UN';
}

function resolveVitrineSigla(product, fallbackUnit = 'UN') {
  const vitrine = normalizeUnitCode(product?.unidade_vitrine);
  if (vitrine) return vitrine;
  return normalizeUnitCode(fallbackUnit);
}

const SUFIXO_VITRINE_RE =
  /\s*\(\s*[\d.,]+\s*M(?:²|2)\s*\/\s*[A-Z0-9ÁÉÍÓÚÃÕÂÊÔÇa-z0-9]+\s*\)\s*$/iu;

export function stripComp3VitrineSuffix(comp3 = '') {
  return String(comp3 ?? '')
    .trim()
    .replace(SUFIXO_VITRINE_RE, '')
    .trim();
}

export function comp3JaTemSufixoVitrine(comp3 = '') {
  return SUFIXO_VITRINE_RE.test(String(comp3 ?? '').trim());
}

function normText(s) {
  return String(s ?? '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/** Cerâmica ou porcelanato — comp1 / linha / subcategoria típica de assentamento. */
export function isCeramicaOuPorcelanatoRow(row = {}) {
  const comp1 = normText(row.comp1 ?? row.campo_hierarquico_1 ?? row.produto_compra);
  const linha = normText(row.linha ?? row.campo_hierarquico_4);
  const sub = normText(row.subcategoria ?? row.campo_hierarquico_5);
  if (comp1.includes('PORCELANATO') || linha.includes('PORCELANATO')) return true;
  if (comp1.startsWith('CERAMICA') || comp1.startsWith('CERAM ')) return true;
  if (linha.includes('CERAMICA') || linha.includes('CERAM')) return true;
  if (sub.includes('ASSENTAMENTO') && (comp1.includes('CERAM') || comp1.includes('PORCELANATO'))) {
    return true;
  }
  return false;
}

/** `(2,00 M²/ CX)` a partir das unidades do cadastro Supabase. */
export function buildComp3VitrineSuffixFromProduto(produto) {
  if (!produto) return null;

  const base = resolvePrimaryFromFactorOne(produto, 'UN');
  const baseCode = normalizeUnitCode(base);
  if (baseCode !== 'M2') return null;

  const vitrineCode = resolveVitrineSigla(produto, base);
  if (!vitrineCode || vitrineCode === baseCode) return null;

  const alts = normalizeAlternativeUnits(produto);
  const vitrineOpt = alts.find((a) => normalizeUnitCode(a.unidade) === vitrineCode);
  const fator = normalizeNumber(vitrineOpt?.fator_conversao, 0);
  if (!(fator > 0)) return null;

  const qty = fator.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const unVitrine = String(vitrineOpt.unidade).trim().toUpperCase();
  return `(${qty} M²/ ${unVitrine})`;
}

export function applyComp3VitrineSuffix(comp3, suffix) {
  const base = String(comp3 ?? '').trim();
  if (!suffix) return base;
  return base ? `${base} ${suffix}` : suffix;
}

export function resolveComp3ComSufixoVitrine(comp3, produto, rowHint = {}) {
  const atual = String(comp3 ?? '').trim();
  if (comp3JaTemSufixoVitrine(atual)) return atual;

  if (
    !isCeramicaOuPorcelanatoRow({
      ...rowHint,
      comp1: rowHint.comp1 ?? produto?.campo_hierarquico_1,
      linha: rowHint.linha ?? produto?.campo_hierarquico_4,
      subcategoria: rowHint.subcategoria ?? produto?.campo_hierarquico_5,
    })
  ) {
    return atual;
  }
  const suffix = buildComp3VitrineSuffixFromProduto(produto);
  return applyComp3VitrineSuffix(atual, suffix);
}