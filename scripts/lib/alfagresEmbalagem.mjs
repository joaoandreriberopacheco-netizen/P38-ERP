/**
 * Embalagem Alfagrês — ficha «Informações técnicas e de embalagem» (PDF Pedido alfagres).
 * Peso: kg/m² e kg/palete da ficha; caixa = m²/caixa × kg/m² quando não vier explícito.
 */
import { normFmt } from './formigresCatalog.mjs';

/** @type {Record<string, { m2_por_caixa: number, pecas_por_caixa: number, caixas_por_palete: number, m2_por_palete: number, espessura_mm: number, kg_por_m2?: number, peso_kg_caixa?: number, peso_kg_palete?: number }>} */
export const ALFAGRES_PACKING_REF = {
  '15x60': {
    m2_por_caixa: 1.53,
    pecas_por_caixa: 17,
    caixas_por_palete: 48,
    m2_por_palete: 73.44,
    espessura_mm: 8.0,
    kg_por_m2: 19.2,
    peso_kg_caixa: 29.4,
    peso_kg_palete: 1411.2,
  },
  '31x60': {
    m2_por_caixa: 2.08,
    pecas_por_caixa: 11,
    caixas_por_palete: 48,
    m2_por_palete: 99.84,
    espessura_mm: 7.0,
    kg_por_m2: 16.8,
    peso_kg_caixa: 34.9,
    peso_kg_palete: 1675.2,
  },
  '31x31': {
    m2_por_caixa: 2.08,
    pecas_por_caixa: 21,
    caixas_por_palete: 54,
    m2_por_palete: 112.32,
    espessura_mm: 6.8,
    kg_por_m2: 16.3,
    peso_kg_caixa: 33.9,
    peso_kg_palete: 1830.6,
  },
  '45x45': {
    m2_por_caixa: 2.01,
    pecas_por_caixa: 10,
    caixas_por_palete: 48,
    m2_por_palete: 96.48,
    espessura_mm: 6.8,
    kg_por_m2: 16.3,
    peso_kg_caixa: 32.8,
    peso_kg_palete: 1574.4,
  },
  '56x56': {
    m2_por_caixa: 2.51,
    pecas_por_caixa: 8,
    caixas_por_palete: 32,
    m2_por_palete: 80.32,
    espessura_mm: 7.7,
    kg_por_m2: 18.5,
    peso_kg_caixa: 46.4,
    peso_kg_palete: 1484.8,
  },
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

/** kg/m² Alfagrês por formato (ficha PDF; fallback espessura). */
export function kgPorM2Alfagres(fmt) {
  const row = lookupAlfagresPacking(fmt);
  if (!row) return null;
  if (row.kg_por_m2 > 0) return row.kg_por_m2;
  return kgPorM2FromEspessuraMm(row.espessura_mm);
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
  const kgM2 = kgPorM2Alfagres(fmt);
  const peso_kg_caixa =
    row.peso_kg_caixa > 0
      ? row.peso_kg_caixa
      : kgM2
        ? Math.round(row.m2_por_caixa * kgM2 * 10) / 10
        : null;
  const peso_kg_palete =
    row.peso_kg_palete > 0
      ? row.peso_kg_palete
      : peso_kg_caixa && row.caixas_por_palete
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
    embalagem_fonte: 'alfagres-packing-pdf',
  };
}