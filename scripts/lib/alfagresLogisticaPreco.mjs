/**
 * Alfagrês — m² (PDF) × peso (kg/m² Formigres) × preço/m² (tabela Formigres).
 */
import { resolveEmbalagemAlfagres } from './alfagresEmbalagem.mjs';
import { resolvePrecoAlfagres, TABELA_ALFAGRES_META } from './alfagresTabelaPrecos.mjs';

export { alfagresFormatoReferencia, kgPorM2ReferenciaFormigres, ALFAGRES_FORMATO_REF } from './alfagresFormatoRef.mjs';

export function resolveAlfagresLogisticaPreco(prod = {}, classif = {}) {
  const emb = resolveEmbalagemAlfagres(prod);
  const preco = resolvePrecoAlfagres(prod, classif);
  return { emb, preco, tabela: TABELA_ALFAGRES_META };
}