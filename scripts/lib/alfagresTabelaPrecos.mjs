/**
 * Preços Alfagrês — sem tabela oficial: ajuste pela relação peso/m² vs Formigres.
 *
 * R$/m² Alfagrês = R$/m² Formigres(ref) × (kg/m² Alfagrês ÷ kg/m² Formigres ref)
 * kg/m² Alfagrês = espessura (PDF packing) × densidade cerâmica.
 */
import { normFmt } from './formigresCatalog.mjs';
import { resolvePrecoFormigres, TABELA_FORMIGRES_META } from './formigresTabelaPrecos.mjs';
import { alfagresFormatoReferencia, ALFAGRES_FORMATO_REF, kgPorM2ReferenciaFormigres } from './alfagresFormatoRef.mjs';
import { lookupAlfagresPacking } from './alfagresEmbalagem.mjs';
import { kgPorM2FromEspessuraMm } from './alfagresPeso.mjs';

export const TABELA_ALFAGRES_META = {
  tipo: 'alfagres-preco-peso-m2-formigres',
  base: TABELA_FORMIGRES_META.tipo,
  formatoAliases: ALFAGRES_FORMATO_REF,
  formula: 'preco_m2 = preco_formigres * (kg_m2_alfagres / kg_m2_formigres)',
  nota: 'Demonstrativo P38 — não é preço Alfagrês.',
};

function normFormato(raw = '') {
  return alfagresFormatoReferencia(raw);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function classifFormigresRef(prod = {}, classif = {}) {
  const acab = String(prod.acabamento || prod.tipologia || '').toUpperCase();
  const polida = /BRILHANT|POLID/.test(acab);
  const mate = /MATE/.test(acab);
  return {
    linha: 'bold',
    subtipo: polida ? 'polida' : 'lisa',
    variante_lisa: mate ? 'mate' : classif.variante_lisa,
    linha_rt: classif.linha_rt || 'bold',
  };
}

function resolvePrecoFormigresBase(prod, classif, fmtOrig, fmt) {
  const prodRef = { ...prod, formato: fmt, tipo: prod.tipo || 'CERÂMICA', categoria: prod.categoria || 'Cerâmica' };
  const classifRef = classifFormigresRef(prod, classif);
  let base = resolvePrecoFormigres(prodRef, classifRef);
  if ((base.preco == null || base.preco <= 0) && fmtOrig === '56x56') {
    base = resolvePrecoFormigres({ ...prodRef, formato: '61x61' }, classifRef);
  }
  return base;
}

/**
 * @returns {{ preco: number|null, faixa: string|null, motivo?: string, preco_base?: number|null }}
 */
export function resolvePrecoAlfagres(prod, classif = {}) {
  const fmtOrig = normFmt(prod?.formato || prod?.titulo || '');
  const fmtRef = normFormato(fmtOrig);
  const packAlf = lookupAlfagresPacking(fmtOrig);
  const kgM2Alf = packAlf ? kgPorM2FromEspessuraMm(packAlf.espessura_mm) : null;
  const kgM2Fg = kgPorM2ReferenciaFormigres(fmtRef);

  const base = resolvePrecoFormigresBase(prod, classif, fmtOrig, fmtRef);
  if (base.preco == null || base.preco <= 0) {
    return { preco: null, faixa: null, motivo: 'fora-tabela-formigres', preco_base: null };
  }

  if (!kgM2Alf || !kgM2Fg || kgM2Fg <= 0) {
    return {
      preco: base.preco,
      faixa: `alfagres-${base.faixa || 'formigres'}`,
      motivo: 'formigres-sem-ajuste-peso',
      preco_base: base.preco,
    };
  }

  const ratio = kgM2Alf / kgM2Fg;
  const preco = round2(base.preco * ratio);
  const motivo = [
    `formigres-${base.faixa || 'ref'}=${base.preco}`,
    `kg/m² alf=${kgM2Alf}`,
    `kg/m² fg=${round2(kgM2Fg)}`,
    `ratio=${round2(ratio)}`,
    fmtOrig !== fmtRef ? `alias ${fmtOrig}->${fmtRef}` : '',
  ]
    .filter(Boolean)
    .join(';');

  return {
    preco,
    faixa: `alfagres-ajuste-peso-${base.faixa || 'formigres'}`,
    motivo,
    preco_base: base.preco,
  };
}