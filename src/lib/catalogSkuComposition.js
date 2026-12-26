/**
 * Composição do SKU (máx. 3) vs classificação do catálogo (camada 4).
 * O produto “mora” na classificação; linha/subcategoria não entram no nome do SKU.
 */

const COMP_FIELDS = ['campo_hierarquico_1', 'campo_hierarquico_2', 'campo_hierarquico_3'];
const CLASS_FIELDS = ['campo_hierarquico_4', 'campo_hierarquico_5'];

export function buildSkuNomeFromComposicao(data = {}) {
  return COMP_FIELDS.map((f) => String(data[f] ?? '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();
}

export function isComposicaoField(field) {
  return COMP_FIELDS.includes(field);
}

export function isClassificacaoCatalogoField(field) {
  return CLASS_FIELDS.includes(field);
}