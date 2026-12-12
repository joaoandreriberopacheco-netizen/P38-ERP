/**
 * Embalagem Savane — dados do pacote (package) na API do site.
 */
export function resolveEmbalagemSavane(prod) {
  const m2 = Number(prod?.m2_caixa);
  const cxPl = Number(prod?.cx_pallet);
  const m2Pl = Number(prod?.m2_pallet);
  const pc = Number(prod?.pc_caixa);
  const kgCx = Number(prod?.kg_caixa);
  const kgPl = Number(prod?.kg_pallet);

  return {
    m2_por_caixa: Number.isFinite(m2) && m2 > 0 ? m2 : null,
    caixas_por_palete: Number.isFinite(cxPl) && cxPl > 0 ? cxPl : null,
    m2_por_palete: Number.isFinite(m2Pl) && m2Pl > 0 ? m2Pl : null,
    pecas_por_caixa: Number.isFinite(pc) && pc > 0 ? pc : null,
    peso_kg_caixa: Number.isFinite(kgCx) && kgCx > 0 ? kgCx : null,
    peso_kg_palete: Number.isFinite(kgPl) && kgPl > 0 ? kgPl : null,
    embalagem_marca: 'savane',
    embalagem_fonte: prod?.package?.formato ? 'savane_package_api' : null,
  };
}