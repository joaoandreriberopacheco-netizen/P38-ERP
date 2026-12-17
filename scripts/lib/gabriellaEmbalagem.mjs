/**
 * Embalagem Gabriella — m²/caixa do site + caixas/palete por formato (tabela Formigres referência).
 */
import { normFmt } from './formigresCatalog.mjs';
import { resolveEmbalagemFormigres } from './formigresEmbalagem.mjs';
import { GABRIELLA_FORMATO_ALIASES } from './gabriellaTabelaPrecos.mjs';

export function resolveEmbalagemGabriella(prod = {}) {
  const fmtGab = normFmt(prod.formato || '');
  const fmtRef = GABRIELLA_FORMATO_ALIASES[fmtGab] || fmtGab;
  const ref = resolveEmbalagemFormigres({ formato: fmtRef, titulo: prod.titulo });
  const m2_por_caixa =
    prod.m2_por_caixa != null && Number(prod.m2_por_caixa) > 0
      ? Number(prod.m2_por_caixa)
      : ref.m2_por_caixa;
  const peso_kg_caixa =
    prod.peso_kg_caixa != null && Number(prod.peso_kg_caixa) > 0
      ? Number(prod.peso_kg_caixa)
      : ref.peso_kg_caixa;
  const caixas_por_palete = ref.caixas_por_palete;
  const m2_por_palete =
    m2_por_caixa && caixas_por_palete
      ? Math.round(m2_por_caixa * caixas_por_palete * 100) / 100
      : null;
  const peso_kg_palete =
    peso_kg_caixa && caixas_por_palete
      ? Math.round(peso_kg_caixa * caixas_por_palete * 10) / 10
      : null;
  return {
    m2_por_caixa,
    caixas_por_palete,
    m2_por_palete,
    peso_kg_caixa,
    peso_kg_palete,
    embalagem_marca: 'gabriella',
    embalagem_fonte: ref.caixas_por_palete ? 'formato-formigres-ref' : 'site-parcial',
  };
}