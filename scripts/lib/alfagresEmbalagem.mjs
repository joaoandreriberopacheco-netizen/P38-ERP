/**
 * Embalagem Alfagrês — m²/caixa e caixas/palete (ficha técnica) + pesos do PDF Pedido alfagres.
 * kg/m² e kg/palete: valores do pedido PDF quando existem; 15×60 / 56×56 calibrados pela âncora 31×31.
 */
import { normFmt } from './formigresCatalog.mjs';

/** kg/m² e kg/palete — PDF Pedido alfagres (P38). */
export const ALFAGRES_PEDIDO_PDF_ANCHOR = {
  kg_por_m2_31x31: 12.69,
  espessura_mm_31x31: 6.8,
};

/** @type {Record<string, { m2_por_caixa: number, pecas_por_caixa: number, caixas_por_palete: number, m2_por_palete: number, espessura_mm: number, kg_por_m2?: number, peso_kg_caixa?: number, peso_kg_palete?: number, peso_fonte?: string }>} */
export const ALFAGRES_PACKING_REF = {
  '15x60': {
    m2_por_caixa: 1.53,
    pecas_por_caixa: 17,
    caixas_por_palete: 48,
    m2_por_palete: 73.44,
    espessura_mm: 8.0,
    peso_fonte: 'calibrado-pdf-31x31',
  },
  '31x60': {
    m2_por_caixa: 2.08,
    pecas_por_caixa: 11,
    caixas_por_palete: 48,
    m2_por_palete: 99.84,
    espessura_mm: 7.0,
    kg_por_m2: 13.94,
    peso_kg_caixa: 29,
    peso_kg_palete: 1392,
    peso_fonte: 'pedido-alfagres-pdf',
  },
  '31x31': {
    m2_por_caixa: 2.08,
    pecas_por_caixa: 21,
    caixas_por_palete: 54,
    m2_por_palete: 112.32,
    espessura_mm: 6.8,
    kg_por_m2: 12.69,
    peso_kg_caixa: 26.39,
    peso_kg_palete: 1425,
    peso_fonte: 'pedido-alfagres-pdf',
  },
  '45x45': {
    m2_por_caixa: 2.03,
    pecas_por_caixa: 10,
    caixas_por_palete: 48,
    m2_por_palete: 97.44,
    espessura_mm: 6.8,
    kg_por_m2: 13.14,
    peso_kg_caixa: 26.67,
    peso_kg_palete: 1280,
    peso_fonte: 'pedido-alfagres-pdf',
  },
  '56x56': {
    m2_por_caixa: 2.51,
    pecas_por_caixa: 8,
    caixas_por_palete: 32,
    m2_por_palete: 80.32,
    espessura_mm: 7.7,
    peso_fonte: 'calibrado-pdf-31x31',
  },
};

import { alfagresFormatoReferencia } from './alfagresFormatoRef.mjs';

function normFormato(raw = '') {
  return normFmt(raw);
}

/** kg/m² a partir da espessura da ficha, calibrado pelo 31×31 do PDF Pedido alfagres. */
export function kgPorM2CalibradoPedidoPdf(espessura_mm) {
  const e = Number(espessura_mm);
  if (!Number.isFinite(e) || e <= 0) return null;
  const { kg_por_m2_31x31, espessura_mm_31x31 } = ALFAGRES_PEDIDO_PDF_ANCHOR;
  return Math.round(((e * kg_por_m2_31x31) / espessura_mm_31x31) * 100) / 100;
}

export function lookupAlfagresPacking(fmt) {
  const key = normFormato(fmt);
  return key ? ALFAGRES_PACKING_REF[key] || null : null;
}

/** kg/m² Alfagrês por formato (Pedido alfagres PDF; calibrado por espessura se ausente). */
export function kgPorM2Alfagres(fmt) {
  const row = lookupAlfagresPacking(fmt);
  if (!row) return null;
  if (row.kg_por_m2 > 0) return row.kg_por_m2;
  return kgPorM2CalibradoPedidoPdf(row.espessura_mm);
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
    embalagem_fonte: row.peso_fonte || 'alfagres-packing-pdf',
  };
}