/**
 * Composição do SKU (máx. 3) vs classificação do catálogo (camada 4).
 * O produto “mora” na classificação; linha/subcategoria não entram no nome do SKU.
 */

import { resolveCatalogCamadasPath } from '@/lib/catalogCamadasPath';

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

const TREE_GRID_GROUP_PLACEHOLDER = new Set(['—', '-', '–']);

function isPlaceholderGroupLabel(label) {
  const s = norm(label);
  if (!s) return true;
  if (TREE_GRID_GROUP_PLACEHOLDER.has(s)) return true;
  if (/^\(sem /i.test(s)) return true;
  return false;
}

/** H1–H3 para rótulos (tinta e outros casos legados normalizados na árvore 4+3). */
export function catalogSkuCompositionLayers(produto) {
  const path = resolveCatalogCamadasPath(produto);
  if (path?.length >= 7) {
    return { h1: norm(path[4]), h2: norm(path[5]), h3: norm(path[6]) };
  }
  return {
    h1: norm(produto?.campo_hierarquico_1),
    h2: norm(produto?.campo_hierarquico_2),
    h3: norm(produto?.campo_hierarquico_3),
  };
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
function parentGroupLabelForResidual(immediateParentGroupLabel) {
  const raw = norm(immediateParentGroupLabel);
  if (!raw) return '';
  if (raw.includes('›')) {
    const parts = raw.split('›').map((p) => norm(p)).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return raw;
}

export function catalogSkuResidualLabel(produto, immediateParentGroupLabel = '', fullName = '') {
  const { h1, h2, h3 } = catalogSkuCompositionLayers(produto);
  const parent = parentGroupLabelForResidual(immediateParentGroupLabel);
  const parentL = parent.toLowerCase();

  if (h3 && !isPlaceholderGroupLabel(h3) && h3.toLowerCase() !== parentL) return h3;
  if (h2 && !isPlaceholderGroupLabel(h2) && h2.toLowerCase() !== parentL) return h2;

  const full = norm(fullName || produto?.nome_catalogo || produto?.nome);

  if (h1) {
    const rest = stripNomePrefix(full, h1);
    if (rest && rest.toLowerCase() !== full.toLowerCase()) return rest;
  }

  const rest = !isPlaceholderGroupLabel(parent) ? stripNomePrefix(full, parent) : '';
  if (rest && rest.toLowerCase() !== full.toLowerCase()) return rest;

  if (h3 && !isPlaceholderGroupLabel(h3)) return h3;
  if (h2 && !isPlaceholderGroupLabel(h2)) return h2;
  return full || produto?.codigo_interno || '—';
}

/** Anexa rótulo do grupo pai imediato a cada linha SKU (ordem da flatten). */
export function annotateSkuRowsWithParentGroup(rows) {
  const groupStack = [];
  return (rows || []).map((row) => {
    if (row.type === 'group') {
      groupStack.push({ label: row.label || '', level: row.level });
      return row;
    }
    let residualParent = '';
    for (let i = groupStack.length - 1; i >= 0; i -= 1) {
      const lab = groupStack[i].label;
      if (!isPlaceholderGroupLabel(lab)) {
        residualParent = norm(lab);
        break;
      }
    }
    if (!residualParent && groupStack.length) {
      residualParent = norm(groupStack[groupStack.length - 1].label);
    }
    return { ...row, _parentGroupLabel: residualParent };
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