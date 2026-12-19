import { normFmt } from './formigresCatalog.mjs';
import { resolveEmbalagemSavane } from './savaneEmbalagem.mjs';

export function resolveEmbalagemRocha(prod = {}) {
  const fromPage = {
    m2_por_caixa: prod.m2_caixa > 0 ? prod.m2_caixa : null,
    caixas_por_palete: prod.cx_pallet > 0 ? prod.cx_pallet : null,
    m2_por_palete: prod.m2_pallet > 0 ? prod.m2_pallet : null,
    peso_kg_caixa: prod.kg_caixa > 0 ? prod.kg_caixa : null,
    peso_kg_palete: prod.kg_pallet > 0 ? prod.kg_pallet : null,
  };
  if (fromPage.m2_por_caixa) {
    const ref = resolveEmbalagemSavane({
      formato: normFmt(prod.formato),
      categoria: prod.categoria,
      titulo: prod.titulo,
    });
    return {
      ...fromPage,
      peso_kg_caixa: fromPage.peso_kg_caixa || ref.peso_kg_caixa,
      peso_kg_palete: fromPage.peso_kg_palete || ref.peso_kg_palete,
      embalagem_marca: 'rocha',
      embalagem_fonte: 'portal_ficha',
      embalagem_peso_fonte: fromPage.peso_kg_palete ? 'portal_ficha' : ref.embalagem_fonte || 'formato-ref',
    };
  }
  const ref = resolveEmbalagemSavane({
    formato: normFmt(prod.formato),
    categoria: prod.categoria,
    titulo: prod.titulo,
  });
  return { ...ref, embalagem_marca: 'rocha', embalagem_fonte: ref.embalagem_fonte || 'formato-ref' };
}