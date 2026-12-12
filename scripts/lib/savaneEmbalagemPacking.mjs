/**
 * Embalagem Savane — referência packing list (tabela nacional).
 * Chave: formato + material (ceramica|porcelanato).
 */
import { normFmt } from './formigresCatalog.mjs';

function key(fmt, material) {
  return `${normFmt(fmt)}|${material}`;
}

/** Valores do packing list Savane (m²/cx, pç/cx, kg/cx, cx/palete, m²/palete, esp_mm). */
export const SAVANE_PACKING_REF = {
  [key('31x54', 'ceramica')]: { m2_por_caixa: 1.58, pecas_por_caixa: 11, peso_kg_caixa: 25.42, caixas_por_palete: 48, m2_por_palete: 75.84, espessura_mm: 8.2 },
  [key('39x39', 'ceramica')]: { m2_por_caixa: 1.48, pecas_por_caixa: 10, peso_kg_caixa: 29.3, caixas_por_palete: 60, m2_por_palete: 88.8, espessura_mm: 9 },
  [key('53x53', 'ceramica')]: { m2_por_caixa: 2.53, pecas_por_caixa: 9, peso_kg_caixa: 34.42, caixas_por_palete: 56, m2_por_palete: 141.68, espessura_mm: 7 },
  [key('18x113', 'porcelanato')]: { m2_por_caixa: 1.98, pecas_por_caixa: 10, peso_kg_caixa: 35.2, caixas_por_palete: 30, m2_por_palete: 59.4, espessura_mm: 7.4 },
  [key('27x113', 'porcelanato')]: { m2_por_caixa: 2.17, pecas_por_caixa: 7, peso_kg_caixa: 37.18, caixas_por_palete: 33, m2_por_palete: 71.61, espessura_mm: 7.4 },
  [key('56x113', 'porcelanato')]: { m2_por_caixa: 2.5, pecas_por_caixa: 4, peso_kg_caixa: 48.23, caixas_por_palete: 20, m2_por_palete: 50, espessura_mm: 9 },
  [key('71x71', 'porcelanato')]: { m2_por_caixa: 2.52, pecas_por_caixa: 5, peso_kg_caixa: 44.23, caixas_por_palete: 24, m2_por_palete: 60.48, espessura_mm: 7.4 },
  [key('72x72', 'porcelanato')]: { m2_por_caixa: 2.59, pecas_por_caixa: 5, peso_kg_caixa: 44.39, caixas_por_palete: 24, m2_por_palete: 62.16, espessura_mm: 7.4 },
  [key('90x90', 'porcelanato')]: { m2_por_caixa: 2.43, pecas_por_caixa: 3, peso_kg_caixa: 45.55, caixas_por_palete: 36, m2_por_palete: 87.48, espessura_mm: 8 },
  [key('91x91', 'porcelanato')]: { m2_por_caixa: 2.48, pecas_por_caixa: 3, peso_kg_caixa: 45.8, caixas_por_palete: 36, m2_por_palete: 89.28, espessura_mm: 8 },
  [key('45x91', 'porcelanato')]: { m2_por_caixa: 2.45, pecas_por_caixa: 6, peso_kg_caixa: 45.3, caixas_por_palete: 42, m2_por_palete: 102.9, espessura_mm: 8 },
};

export function lookupSavanePacking(fmt, material) {
  return SAVANE_PACKING_REF[key(fmt, material)] || null;
}