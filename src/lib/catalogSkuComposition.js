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

function norm(s) {
  return String(s ?? '').trim();
}

/** Remove prefixo já visível no grupo pai (ex.: "JOELHO SOLDÁVEL 32" → "32"). */
export function stripNomePrefix(fullName, prefix) {
  const full = norm(fullName);
  const pre = norm(prefix);
  if (!full) return '';
  if (!pre) return full;
  if (full.toLowerCase().startsWith(pre.toLowerCase())) {
    const rest = full.slice(pre.length).replace(/^[\s\-·/,]+/, '').trim();
    if (rest) return rest;
  }
  return full;
}

/**
 * Rótulo curto na folha SKU: só a parte que falta (atributo ou sufixo do nome).
 * Evita repetir "CERÂMICA BOLD…" em todas as linhas sob o mesmo produto compra.
 */
export function catalogSkuResidualLabel(produto, immediateParentGroupLabel = '', fullName = '') {
  const h1 = norm(produto?.campo_hierarquico_1);
  const h2 = norm(produto?.campo_hierarquico_2);
  const h3 = norm(produto?.campo_hierarquico_3);
  const parent = norm(immediateParentGroupLabel);
  const parentL = parent.toLowerCase();

  if (h3 && h3.toLowerCase() !== parentL) return h3;
  if (h2 && h2.toLowerCase() !== parentL) return h2;

  const full = norm(fullName || produto?.nome_catalogo || produto?.nome);

  if (h1 && parentL === h1.toLowerCase()) {
    const rest = stripNomePrefix(full, h1);
    if (rest && rest.toLowerCase() !== full.toLowerCase()) return rest;
  }

  const rest = stripNomePrefix(full, parent);
  if (rest && rest.toLowerCase() !== full.toLowerCase()) return rest;

  if (h3) return h3;
  if (h2) return h2;
  return full || produto?.codigo_interno || '—';
}

/** Anexa rótulo do grupo pai imediato a cada linha SKU (ordem da flatten). */
export function annotateSkuRowsWithParentGroup(rows) {
  let parentLabel = '';
  return (rows || []).map((row) => {
    if (row.type === 'group') {
      parentLabel = row.label || '';
      return row;
    }
    return { ...row, _parentGroupLabel: parentLabel };
  });
}

export function usesCatalogSkuResidualLabels(hierarchyMode) {
  return hierarchyMode === 'produto-compra' || hierarchyMode === '4x3';
}

/** Só TreeGrid com grupo pai: PDV, pedidos, vista plana, etc. usam nome completo. */
export function shouldShowTreeGridSkuResidualLabel(row, hierarchyMode) {
  return (
    usesCatalogSkuResidualLabels(hierarchyMode) &&
    row?.type === 'sku' &&
    row._parentGroupLabel != null &&
    row._parentGroupLabel !== ''
  );
}

export function catalogTreeGridSkuDisplayName(produto, row, hierarchyMode, fullName) {
  const full = fullName || produto?.nome || '—';
  if (!shouldShowTreeGridSkuResidualLabel(row, hierarchyMode)) return full;
  return catalogSkuResidualLabel(produto, row._parentGroupLabel, full);
}