/**
 * Embalagem Savane — API (package) com fallback packing list nacional.
 */
import { normFmt } from './formigresCatalog.mjs';
import { lookupSavanePacking } from './savaneEmbalagemPacking.mjs';

function materialSavane(prod) {
  const cat = String(prod?.categoria || '').toUpperCase();
  return cat.includes('PORCELANATO') ? 'porcelanato' : 'ceramica';
}

function inferFmt(prod) {
  const f = normFmt(prod?.formato || '');
  if (f) return f;
  if (/FULGET/i.test(prod?.titulo || '')) return '39x39';
  return '';
}

export function resolveEmbalagemSavane(prod) {
  const m2 = Number(prod?.m2_caixa);
  const cxPl = Number(prod?.cx_pallet);
  const m2Pl = Number(prod?.m2_pallet);
  const pc = Number(prod?.pc_caixa);
  const kgCx = Number(prod?.kg_caixa);
  const kgPl = Number(prod?.kg_pallet);

  const fromApi = {
    m2_por_caixa: Number.isFinite(m2) && m2 > 0 ? m2 : null,
    caixas_por_palete: Number.isFinite(cxPl) && cxPl > 0 ? cxPl : null,
    m2_por_palete: Number.isFinite(m2Pl) && m2Pl > 0 ? m2Pl : null,
    pecas_por_caixa: Number.isFinite(pc) && pc > 0 ? pc : null,
    peso_kg_caixa: Number.isFinite(kgCx) && kgCx > 0 ? kgCx : null,
    peso_kg_palete: Number.isFinite(kgPl) && kgPl > 0 ? kgPl : null,
  };

  if (fromApi.m2_por_caixa) {
    return {
      ...fromApi,
      embalagem_marca: 'savane',
      embalagem_fonte: 'savane_package_api',
    };
  }

  const packing = lookupSavanePacking(inferFmt(prod), materialSavane(prod));
  if (!packing) {
    return {
      ...fromApi,
      embalagem_marca: 'savane',
      embalagem_fonte: null,
    };
  }

  return {
    m2_por_caixa: packing.m2_por_caixa,
    caixas_por_palete: packing.caixas_por_palete,
    m2_por_palete: packing.m2_por_palete,
    pecas_por_caixa: packing.pecas_por_caixa,
    peso_kg_caixa: packing.peso_kg_caixa,
    peso_kg_palete: packing.caixas_por_palete && packing.peso_kg_caixa
      ? Math.round(packing.caixas_por_palete * packing.peso_kg_caixa * 10) / 10
      : null,
    embalagem_marca: 'savane',
    embalagem_fonte: 'savane_packing_list',
  };
}