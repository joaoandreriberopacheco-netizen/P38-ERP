import { normFmt } from './formigresCatalog.mjs';
import { resolveEmbalagemFormigres } from './formigresEmbalagem.mjs';

/** Formato Alfagrês → formato espelho Formigres (preço + kg/m²). */
export const ALFAGRES_FORMATO_REF = {
  '15x60': '34x60',
  '31x60': '34x60',
  '31x31': '32x45',
  '45x45': '45x45',
  '56x56': '50x50',
};

const KG_POR_M2_FALLBACK = 19;

export function alfagresFormatoReferencia(rawFmt = '') {
  const orig = normFmt(rawFmt);
  return ALFAGRES_FORMATO_REF[orig] || orig;
}

/** kg/m² = peso caixa Formigres ÷ m² caixa (mesmo formato de referência). */
export function kgPorM2ReferenciaFormigres(fmtRef = '') {
  const ref = resolveEmbalagemFormigres({ formato: fmtRef });
  if (ref.m2_por_caixa > 0 && ref.peso_kg_caixa > 0) {
    return ref.peso_kg_caixa / ref.m2_por_caixa;
  }
  return KG_POR_M2_FALLBACK;
}