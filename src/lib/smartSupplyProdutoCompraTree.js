import { aggregateSkus, collectSkus } from '@/components/produtos/treegrid/useTreeGrid';

function sortSkus(skus, sortOrder = 'az') {
  const list = [...(skus || [])];
  list.sort((a, b) => {
    const na = String(a?.nome || a?.codigo_interno || '').localeCompare(
      String(b?.nome || b?.codigo_interno || ''),
      'pt-BR',
      { sensitivity: 'base' },
    );
    return sortOrder === 'za' ? -na : na;
  });
  return list;
}
import { TREE_GRID_EXPAND_ALL_LEVEL } from '@/components/produtos/treegrid/LevelControl';

function compareTreeLabels(a = '', b = '') {
  return String(a).localeCompare(String(b), 'pt-BR', { sensitivity: 'base' });
}

function makeSkuRow(produto, level, parentKey) {
  return {
    type: 'sku',
    key: `sku::${produto.id}`,
    produto,
    level,
    _smartSupplyParentKey: parentKey,
  };
}

/**
 * Árvore produto compra em 2 níveis: grupo = H1, folhas = SKUs (atributos em linha própria).
 * Ignora pastas H2/H3 intermédias (todos os SKUs sob o produto compra).
 */
export function flattenProdutoCompraSmartSupply(tree, expandedKeys, sortOrder = 'az') {
  const rows = [];
  if (!tree || typeof tree !== 'object') return rows;

  const rootSkus = tree._rootSkus;
  if (Array.isArray(rootSkus) && rootSkus.length) {
    for (const sku of sortSkus(rootSkus, sortOrder)) {
      rows.push(makeSkuRow(sku, 1, null));
    }
  }

  const keys = Object.keys(tree)
    .filter((k) => k !== '_rootSkus')
    .sort((a, b) => compareTreeLabels(tree[a]?.label || a, tree[b]?.label || b));

  for (const key of keys) {
    const node = tree[key];
    if (!node || typeof node !== 'object') continue;
    const nodeKey = key;
    const skus = collectSkus(node);
    if (!skus.length) continue;
    const agg = node._agg || aggregateSkus(skus);

    rows.push({
      type: 'group',
      key: nodeKey,
      label: node.label || key,
      level: 1,
      node,
      isLeafGroup: false,
      ...agg,
    });

    if (expandedKeys.has(nodeKey)) {
      for (const sku of sortSkus(skus, sortOrder)) {
        rows.push(makeSkuRow(sku, 2, nodeKey));
      }
    }
  }

  return rows;
}

export function resolveSmartSupplyProdutoCompraExpanded(tree, masterLevel) {
  const keys = new Set();
  if (!tree || masterLevel <= 1) return keys;
  for (const key of Object.keys(tree)) {
    if (key === '_rootSkus') continue;
    keys.add(key);
  }
  return keys;
}

export function clampSmartSupplyTreeLevel(level) {
  if (level === TREE_GRID_EXPAND_ALL_LEVEL) return TREE_GRID_EXPAND_ALL_LEVEL;
  if (level <= 1) return 1;
  return 2;
}

/** Rótulo da linha atributo/SKU (ex.: 25, 32, 40…). */
export function smartSupplyAttributeRowLabel(produto, fallbackLabel) {
  const h2 = String(produto?.campo_hierarquico_2 ?? '').trim();
  const h3 = String(produto?.campo_hierarquico_3 ?? '').trim();
  if (h2 && h3) {
    return { main: h2, sub: h3, compact: `${h2} · ${h3}` };
  }
  if (h2) {
    return { main: h2, sub: produto?.codigo_interno || '', compact: h2 };
  }
  const main = fallbackLabel || produto?.nome || '—';
  return { main, sub: produto?.codigo_interno || '', compact: main };
}