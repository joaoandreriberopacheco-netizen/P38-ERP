/**
 * Embalagem Alfagrês — ficha «Informações técnicas e de embalagem» (PDF Pedido alfagres).
 * Peso: kg/m² da ficha Alfagrês (espessura PDF) × m²/caixa do PDF.
 */
import { normFmt } from './formigresCatalog.mjs';

/** @type {Record<string, { m2_por_caixa: number, pecas_por_caixa: number, caixas_por_palete: number, m2_por_palete: number, espessura_mm: number }>} */
export const ALFAGRES_PACKING_REF = {
  '15x60': { m2_por_caixa: 1.53, pecas_por_caixa: 17, caixas_por_palete: 48, m2_por_palete: 73.44, espessura_mm: 8.0 },
  '31x60': { m2_por_caixa: 2.08, pecas_por_caixa: 11, caixas_por_palete: 48, m2_por_palete: 99.84, espessura_mm: 7.0 },
  '31x31': { m2_por_caixa: 2.08, pecas_por_caixa: 21, caixas_por_palete: 54, m2_por_palete: 112.32, espessura_mm: 6.8 },
  '45x45': { m2_por_caixa: 2.01, pecas_por_caixa: 10, caixas_por_palete: 48, m2_por_palete: 96.48, espessura_mm: 6.8 },
  '56x56': { m2_por_caixa: 2.51, pecas_por_caixa: 8, caixas_por_palete: 32, m2_por_palete: 80.32, espessura_mm: 7.7 },
};

import { alfagresFormatoReferencia } from './alfagresFormatoRef.mjs';
import { kgPorM2FromEspessuraMm } from './alfagresPeso.mjs';

function normFormato(raw = '') {
  return normFmt(raw);
}

export function lookupAlfagresPacking(fmt) {
  const key = normFormato(fmt);
  return key ? ALFAGRES_PACKING_REF[key] || null : null;
}

export function resolveEmbalagemAlfagres(prod = {}) {
  const fmt = normFormato(prod.formato || prod.titulo || '');
  const row = lookupAlfagresPacking(fmt);
  if (!row) {
    return {
      m2_por_caixa: null,
      caixas_por_palete: null,
      m2_por_palete: null,
      pecas_por_caixa: null,
      peso_kg_caixa: null,
      peso_kg_palete: null,
      embalagem_marca: 'alfagres',
      embalagem_fonte: null,
    };
  }
  const fmtRef = alfagresFormatoReferencia(fmt);
  const kgM2 = kgPorM2FromEspessuraMm(row.espessura_mm);
  const peso_kg_caixa = kgM2 ? Math.round(row.m2_por_caixa * kgM2 * 10) / 10 : null;
  const peso_kg_palete =
    peso_kg_caixa && row.caixas_por_palete
      ? Math.round(peso_kg_caixa * row.caixas_por_palete * 10) / 10
      : null;
  return {
    m2_por_caixa: row.m2_por_caixa,
    caixas_por_palete: row.caixas_por_palete,
    m2_por_palete: row.m2_por_palete,
    pecas_por_caixa: row.pecas_por_caixa,
    peso_kg_caixa,
    peso_kg_palete,
    kg_por_m2: kgM2,
    formato_ref: fmtRef,
    espessura_mm: row.espessura_mm,
    embalagem_marca: 'alfagres',
    embalagem_fonte: 'alfagres-packing-pdf;peso-espessura-ficha',
  };
}