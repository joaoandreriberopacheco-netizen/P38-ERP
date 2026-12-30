import { useMemo } from 'react';
import {
  resolveCatalogCamadasPath,
  CATALOG_CAMADAS_DEPTH,
  CATALOG_DEEP_COLLAPSE_MAX_LEVEL,
} from '@/lib/catalogCamadasPath';
import { getCatalogoComercialView, formatEstoqueApresentacao, formatQuantidadeCatalogoApresentacao, resolveCustoTotalUnitBaseProduto } from '@/lib/productUnits';
import { compareTreeLabels, sortedTreeChildEntries } from '@/lib/treeSort';
import {
  aggregatePerformanceFromSkus,
  compareCatalogSortValues,
  compareProdutosForCatalogSort,
  getGroupPerformanceSortValue,
  parseCatalogSortOrder,
} from '@/lib/catalogProdutoPerformance';

/** Nível visual "todos" no seletor de profundidade da árvore do catálogo. */
export const TREE_GRID_EXPAND_ALL_LEVEL = 99;

function sortSkus(skus, sortOrder = 'az') {
  return [...(skus || [])].sort((a, b) => compareProdutosForCatalogSort(a, b, sortOrder));
}

// ── IQR Mean: remove outliers e retorna média do miolo ───────────────────────
export function iqrMean(values) {
  if (!values || values.length === 0) return 0;
  if (values.length === 1) return values[0];
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.ceil(sorted.length * 0.75) - 1] ?? sorted[sorted.length - 1];
  const core = sorted.filter(v => v >= q1 && v <= q3);
  const used = core.length > 0 ? core : sorted;
  return used.reduce((s, v) => s + v, 0) / used.length;
}

// ── Coleta todos os SKUs descendentes de um nó ────────────────────────────────
export function collectSkus(node) {
  if (!node) return [];
  const skus = [...(node.skus || [])];
  if (node.children) {
    for (const child of Object.values(node.children)) {
      skus.push(...collectSkus(child));
    }
  }
  return skus;
}

/** Família de um só: ramo com exatamente 1 SKU — não gera linha de grupo redundante. */
export function isSoloFamilyBranch(node) {
  return collectSkus(node).length === 1;
}

// ── Custo fator-1: coluna SQL preco_custo_calculado ─────────────────────────
export function calcCusto(p) {
  return resolveCustoTotalUnitBaseProduto(p);
}

// ── Markup % sobre custo na embalagem comercial (alinha ao catálogo A29) ─────
export function calcMarkup(p) {
  const cat = getCatalogoComercialView(p);
  if (cat.precoVenda > 0 && cat.custoNaEmbalagem > 0) return cat.markupSobreCustoPct;
  if (p.preco_venda_percentual > 0) return p.preco_venda_percentual;
  return 0;
}

/**
 * Soma de estoque em linhas de grupo: mesma lógica que A29 (exibição vs base vs mistura).
 */
export function aggregateEstoqueDisplay(skus) {
  if (!skus?.length) return { mode: 'empty', quantidade: 0 };
  const rows = skus.map((p) => ({ ap: formatEstoqueApresentacao(p) }));
  const allDisp = rows.every((x) => x.ap);
  if (allDisp) {
    const s0 = rows[0].ap.sigla;
    if (rows.every((x) => x.ap.sigla === s0)) {
      const quantidade = rows.reduce((s, x) => s + x.ap.quantidade, 0);
      return {
        mode: 'display',
        quantidade,
        sigla: s0,
        rotulo: rows[0].ap.rotulo || '',
      };
    }
  }
  const allBase = rows.every((x) => !x.ap);
  if (allBase) {
    const quantidade = skus.reduce((s, p) => s + (p.estoque_atual || 0), 0);
    const sigla = (skus[0].unidade_principal || 'UN').toUpperCase();
    return { mode: 'base', quantidade, sigla };
  }
  const quantidade = skus.reduce((s, p) => s + (p.estoque_atual || 0), 0);
  return { mode: 'mixed', quantidade };
}

/** Soma metas de estoque (mín/ideal/máx) em unidade comercial quando o grupo é homogéneo. */
export function aggregateMetaEstoqueDisplay(skus, field = 'estoque_minimo') {
  if (!skus?.length) return { mode: 'empty', quantidade: 0 };
  const rows = skus.map((p) => ({
    ap: formatQuantidadeCatalogoApresentacao(p, p[field] || 0),
    base: p[field] || 0,
  }));
  const allDisp = rows.every((x) => x.ap);
  if (allDisp) {
    const s0 = rows[0].ap.sigla;
    if (rows.every((x) => x.ap.sigla === s0)) {
      const quantidade = rows.reduce((s, x) => s + x.ap.quantidade, 0);
      return { mode: 'display', quantidade, sigla: s0 };
    }
  }
  const quantidade = rows.reduce((s, x) => s + x.base, 0);
  return {
    mode: 'mixed',
    quantidade,
    sigla: (skus[0]?.unidade_principal || 'UN').toUpperCase(),
  };
}

/**
 * Cabeçalhos de grupo consecutivos com o mesmo label/nível fundem-se (A29).
 */
export function mergeAdjacentDuplicateGroupHeaders(rows) {
  if (!rows?.length) return rows || [];
  const out = [];
  let i = 0;
  while (i < rows.length) {
    const row = rows[i];
    if (row.type !== 'group') {
      out.push(row);
      i++;
      continue;
    }

    const label = row.label;
    const level = row.level;
    const firstGroup = row;
    const bucketSkuRows = [];
    i++;

    while (i < rows.length && rows[i].type === 'sku') {
      bucketSkuRows.push(rows[i]);
      i++;
    }

    let merged = false;
    while (
      i < rows.length &&
      rows[i].type === 'group' &&
      rows[i].label === label &&
      rows[i].level === level
    ) {
      merged = true;
      i++;
      while (i < rows.length && rows[i].type === 'sku') {
        bucketSkuRows.push(rows[i]);
        i++;
      }
    }

    if (!merged) {
      out.push(firstGroup);
      out.push(...bucketSkuRows);
      continue;
    }

    const products = bucketSkuRows.map((r) => r.produto);
    const agg = aggregateSkus(products);
    out.push({
      type: 'group',
      key: firstGroup.key,
      label: firstGroup.label,
      level: firstGroup.level,
      node: firstGroup.node,
      isLeafGroup: firstGroup.isLeafGroup,
      ...agg,
    });
    out.push(...bucketSkuRows);
  }
  return out;
}

// ── Agrega métricas IQR para um conjunto de SKUs ─────────────────────────────
export function aggregateSkus(skus) {
  const precos = skus.map((p) => getCatalogoComercialView(p).precoVenda).filter((v) => v > 0);
  const custos = skus.map((p) => getCatalogoComercialView(p).custoNaEmbalagem).filter((v) => v > 0);
  const valorCompras = skus.map((p) => getCatalogoComercialView(p).valorCompraNaEmbalagem).filter((v) => v > 0);
  const markups = skus.map((p) => calcMarkup(p)).filter((v) => v > 0);
  const avarias = skus.map((p) => Number(p.avaria_percentual) || 0).filter((v) => v > 0);
  const margens = skus
    .map((p) => {
      const cat = getCatalogoComercialView(p);
      return cat.precoVenda > 0 && cat.custoNaEmbalagem >= 0 ? cat.margemContribuicaoPct : 0;
    })
    .filter((v) => v > 0);
  const lastros = skus.map((p) => calcCusto(p) * (p.estoque_atual || 0));
  const perf = aggregatePerformanceFromSkus(skus);

  return {
    precoMedio:      iqrMean(precos),
    custoMedio:      iqrMean(custos),
    valorCompraMedio:iqrMean(valorCompras),
    markupMedio:     iqrMean(markups),
    avariaMedia:     iqrMean(avarias),
    margemMedia:     iqrMean(margens),
    lastroTotal:     lastros.reduce((s, v) => s + v, 0),
    estoqueTotal:    skus.reduce((s, p) => s + (p.estoque_atual || 0), 0),
    estoqueMinTotal: skus.reduce((s, p) => s + (p.estoque_minimo || 0), 0),
    estoqueIdealTotal: skus.reduce((s, p) => s + (p.estoque_ideal || 0), 0),
    estoqueMaxTotal: skus.reduce((s, p) => s + (p.estoque_maximo || 0), 0),
    pesoTotal:       skus.reduce((s, p) => s + (p.peso_kg || 0), 0),
    count: skus.length,
    criticalCount: skus.filter(p => p.ativo && (p.estoque_atual || 0) <= 0).length,
    ...perf,
  };
}

// ── Árvore por categoria de cadastro, com hierarquia h1–h4 dentro de cada grupo ─
export function buildCategoryTree(produtos) {
  const root = {};
  const byCategory = new Map();

  for (const p of produtos) {
    const custo = calcCusto(p);
    p.inventario_valorizado = custo * Math.max(0, Number(p.estoque_atual) || 0);
    const label = (p.categoria_nome || 'Sem categoria').trim() || 'Sem categoria';
    if (!byCategory.has(label)) byCategory.set(label, []);
    byCategory.get(label).push(p);
  }

  for (const [catLabel, catProducts] of byCategory) {
    const inner = buildTree(catProducts);
    const children = {};

    for (const [key, node] of Object.entries(inner)) {
      if (key === '_rootSkus') continue;
      children[key] = node;
    }

    root[catLabel] = {
      label: catLabel,
      level: 1,
      children,
      skus: inner._rootSkus || [],
    };
  }

  function precompute(nodeMap) {
    for (const node of Object.values(nodeMap)) {
      if (node.children && Object.keys(node.children).length > 0) {
        precompute(node.children);
      }
      const allSkus = collectSkus(node);
      node._agg = aggregateSkus(allSkus);
    }
  }
  precompute(root);

  return root;
}

const SEM_PRODUTO_COMPRA_KEY = '(sem produto compra)';

/** Mesma árvore 4+3; produtos sem caminho usam cadastro Supabase (H1 obrigatório). */
export function buildTreeCatalogoCamadas(produtos) {
  const root = {};
  const ORPHAN = '(sem produto compra)';

  const isTreePlaceholderSegment = (seg) => {
    const s = String(seg ?? '').trim();
    return !s || s === '—' || s === '-' || /^\(sem /i.test(s);
  };

  for (const p of produtos) {
    const custo = calcCusto(p);
    p.inventario_valorizado = custo * Math.max(0, Number(p.estoque_atual) || 0);
    const path = resolveCatalogCamadasPath(p);
    const segments = path || [SEM_PRODUTO_COMPRA_KEY, ORPHAN, '—', '—', ORPHAN, '—', '—'];

    const ensure = (parent, key, level) => {
      if (!parent[key]) parent[key] = { label: key, level, children: {}, skus: [] };
      return parent[key];
    };

    let parent = root;
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      if (i >= 4 && i <= 5 && i + 1 < segments.length) {
        const next = segments[i + 1];
        if (isTreePlaceholderSegment(next)) {
          const node = ensure(parent, seg, i + 1);
          node.skus.push(p);
          break;
        }
      }
      const isLast = i === segments.length - 1;
      const node = ensure(parent, seg, i + 1);
      if (isLast) {
        node.skus.push(p);
      } else {
        parent = node.children;
      }
    }
  }

  function precompute(nodeMap) {
    for (const node of Object.values(nodeMap)) {
      if (node.children && Object.keys(node.children).length > 0) {
        precompute(node.children);
      }
      const allSkus = collectSkus(node);
      node._agg = aggregateSkus(allSkus);
    }
  }
  precompute(root);

  return root;
}

/** @deprecated Preferir `buildTreeCatalogoCamadas` (Supabase). Alias para compat. */
export const buildTree4x3 = buildTreeCatalogoCamadas;

function compraTreeSegmentsFromProduto(produto) {
  const path = resolveCatalogCamadasPath(produto);
  if (path?.length >= 7) {
    const seg = (value) => {
      const s = String(value ?? '').trim();
      if (!s || s === '—' || s === '-') return '';
      return s;
    };
    return {
      h1: seg(path[4]) || '(sem grupo)',
      h2: seg(path[5]),
      h3: seg(path[6]),
    };
  }
  const h1 = (produto?.campo_hierarquico_1 || '(sem grupo)').trim();
  const h2 = (produto?.campo_hierarquico_2 || '').trim();
  const h3 = (produto?.campo_hierarquico_3 || '').trim();
  return { h1, h2, h3 };
}

/** produto compra (H1) → atributos (H2, H3) → SKU; H4/H5 só no rótulo de vitrine. */
export function buildTreeProdutoCompra(produtos) {
  const root = {};

  for (const p of produtos) {
    const custo = calcCusto(p);
    p.inventario_valorizado = custo * Math.max(0, Number(p.estoque_atual) || 0);
    const { h1, h2, h3 } = compraTreeSegmentsFromProduto(p);

    const ensure = (parent, key, level) => {
      if (!parent[key]) parent[key] = { label: key, level, children: {}, skus: [] };
      return parent[key];
    };

    if (!h2) {
      if (!root._rootSkus) root._rootSkus = [];
      root._rootSkus.push(p);
      continue;
    }
    const n1 = ensure(root, h1, 1);
    const n2 = ensure(n1.children, h2, 2);
    if (!h3) {
      n2.skus.push(p);
      continue;
    }
    const n3 = ensure(n2.children, h3, 3);
    n3.skus.push(p);
  }

  function precompute(nodeMap) {
    for (const node of Object.values(nodeMap)) {
      if (node.children && Object.keys(node.children).length > 0) {
        precompute(node.children);
      }
      const allSkus = collectSkus(node);
      node._agg = aggregateSkus(allSkus);
    }
  }
  precompute(root);

  return root;
}

// ── Constrói a árvore: h1-h4 são agrupadores; h5 é dado do SKU, nunca nó ─────
export function buildTree(produtos) {
  const root = {};

  for (const p of produtos) {
    const custo = calcCusto(p);
    p.inventario_valorizado = custo * Math.max(0, Number(p.estoque_atual) || 0);
    const h1 = (p.campo_hierarquico_1 || '(sem grupo)').trim();
    const h2 = (p.campo_hierarquico_2 || '').trim();
    const h3 = (p.campo_hierarquico_3 || '').trim();
    const h4 = (p.campo_hierarquico_4 || '').trim();

    const ensure = (parent, key, level) => {
      if (!parent[key]) parent[key] = { label: key, level, children: {}, skus: [] };
      return parent[key];
    };

    if (!h2) {
      if (!root._rootSkus) root._rootSkus = [];
      root._rootSkus.push(p);
      continue;
    }
    const n1 = ensure(root, h1, 1);
    const n2 = ensure(n1.children, h2, 2);
    if (!h3) { n2.skus.push(p); continue; }
    const n3 = ensure(n2.children, h3, 3);
    if (!h4) { n3.skus.push(p); continue; }
    const n4 = ensure(n3.children, h4, 4);
    n4.skus.push(p);
  }

  function precompute(nodeMap) {
    for (const node of Object.values(nodeMap)) {
      if (node.children && Object.keys(node.children).length > 0) {
        precompute(node.children);
      }
      const allSkus = collectSkus(node);
      node._agg = aggregateSkus(allSkus);
    }
  }
  precompute(root);

  return root;
}

// ── Deep Collapse: funde cadeia de filho-único sem SKUs diretos ───────────────
export function deepCollapse(node, options = {}) {
  const maxLevel = options.deepCollapseMaxLevel ?? Number.POSITIVE_INFINITY;
  if (!node || typeof node !== 'object' || Array.isArray(node) || !node.children) {
    return { label: node?.label || '', node: node ?? {} };
  }
  const nodeLevel = Number(node.level) || 0;
  if (nodeLevel >= maxLevel) {
    return { label: node.label, node };
  }
  const childKeys = Object.keys(node.children);
  if (childKeys.length === 1 && (node.skus || []).length === 0) {
    const child = node.children[childKeys[0]];
    const inner = deepCollapse(child, options);
    return {
      label: `${node.label} › ${inner.label}`,
      node: inner.node,
    };
  }
  return { label: node.label, node };
}

function resolveCollapsedKey(baseKey, startNode, targetNode) {
  if (startNode === targetNode) return baseKey;
  const children = startNode?.children;
  const childKey = children ? Object.keys(children)[0] : undefined;
  if (!childKey) return baseKey;
  return resolveCollapsedKey(
    `${baseKey}||${childKey}`,
    startNode.children[childKey],
    targetNode
  );
}

function makeSkuRow(sku, level) {
  const custo = calcCusto(sku);
  const cat = getCatalogoComercialView(sku);
  return {
    type: 'sku',
    key: sku.id,
    produto: sku,
    level,
    lastro: custo * (sku.estoque_atual || 0),
    margem: cat.precoVenda > 0 ? cat.margemContribuicaoPct : 0,
    markup: calcMarkup(sku),
  };
}

function sortTreeChildEntries(nodeMap, sortOrder = 'az') {
  const entries = sortedTreeChildEntries(nodeMap);
  const parsed = parseCatalogSortOrder(sortOrder);
  if (parsed.mode === 'name') {
    return parsed.direction === 'desc'
      ? [...entries].reverse()
      : entries;
  }
  return [...entries].sort(([, nodeA], [, nodeB]) => {
    const aggA = nodeA?._agg || aggregateSkus(collectSkus(nodeA));
    const aggB = nodeB?._agg || aggregateSkus(collectSkus(nodeB));
    const cmp = compareCatalogSortValues(
      getGroupPerformanceSortValue(aggA, sortOrder),
      getGroupPerformanceSortValue(aggB, sortOrder),
      sortOrder,
    );
    if (cmp !== 0) return cmp;
    return compareTreeLabels(nodeA?.label, nodeB?.label);
  });
}

function flattenGroupBranch(key, node, expandedKeys, parentKey, visualLevel, sortOrder = 'az', options = {}) {
  const {
    collapseSoloSkuBranches = false,
    autoExpandLeafGroups = false,
    collapseLeafGroupSingleSku = false,
  } = options;
  const rows = [];
  const rawKey = parentKey ? `${parentKey}||${key}` : key;
  const { label: collapsedLabel, node: finalNode } = deepCollapse(node, options);
  const nodeKey = resolveCollapsedKey(rawKey, node, finalNode);
  const branchSkus = collectSkus(finalNode);
  const agg = finalNode._agg || aggregateSkus(branchSkus);
  const rowLevel = visualLevel + 1;

  const isLeafGroup = Object.keys(finalNode.children || {}).length === 0;

  if (
    collapseLeafGroupSingleSku &&
    isLeafGroup &&
    branchSkus.length === 1 &&
    autoExpandLeafGroups
  ) {
    rows.push({
      ...makeSkuRow(branchSkus[0], rowLevel),
      isCollapsedLeafSku: true,
      leafGroupLabel: collapsedLabel,
    });
    return rows;
  }

  if (branchSkus.length === 1) {
    const soloSku = branchSkus[0];
    const isExpanded = expandedKeys.has(nodeKey);
    const showSoloSku =
      isExpanded || (isLeafGroup && autoExpandLeafGroups);

    if (collapseSoloSkuBranches) {
      rows.push(makeSkuRow(soloSku, rowLevel));
      return rows;
    }

    rows.push({
      type: 'group',
      key: nodeKey,
      label: collapsedLabel,
      level: rowLevel,
      node: finalNode,
      isLeafGroup,
      ...agg,
    });

    if (showSoloSku) {
      rows.push(makeSkuRow(soloSku, rowLevel + 1));
    }
    return rows;
  }

  rows.push({
    type: 'group',
    key: nodeKey,
    label: collapsedLabel,
    level: rowLevel,
    node: finalNode,
    isLeafGroup,
    ...agg,
  });

  const showDescendants = isLeafGroup && autoExpandLeafGroups
    ? true
  : expandedKeys.has(nodeKey);

  if (showDescendants) {
    const childMap = finalNode.children || {};
    if (Object.keys(childMap).length > 0) {
      rows.push(...flattenTree(childMap, expandedKeys, nodeKey, rowLevel, sortOrder, options));
    }
    for (const sku of sortSkus(finalNode.skus, sortOrder)) {
      rows.push(makeSkuRow(sku, rowLevel + 1));
    }
  }

  return rows;
}

function flattenCategoryBand(key, node, expandedKeys, sortOrder, options = {}) {
  const rows = [];
  const rawKey = key;
  const { label: collapsedLabel, node: finalNode } = deepCollapse(node, options);
  const nodeKey = resolveCollapsedKey(rawKey, node, finalNode);
  const branchSkus = collectSkus(finalNode);
  const agg = finalNode._agg || aggregateSkus(branchSkus);

  rows.push({
    type: 'group',
    key: nodeKey,
    label: collapsedLabel,
    level: 0,
    isCategoryBand: true,
    node: finalNode,
    isLeafGroup: false,
    ...agg,
  });

  if (expandedKeys.has(nodeKey)) {
    const innerOpts = { ...options, groupByCategory: false };
    const innerTree = { ...(finalNode.children || {}) };
    if (finalNode.skus?.length) innerTree._rootSkus = finalNode.skus;
    if (Object.keys(innerTree).length > 0) {
      rows.push(...flattenTree(innerTree, expandedKeys, nodeKey, 0, sortOrder, innerOpts));
    }
  }

  return rows;
}

export function flattenTree(treeNode, expandedKeys, parentKey = '', visualLevel = 0, sortOrder = 'az', options = {}) {
  const rows = [];
  const parsed = parseCatalogSortOrder(sortOrder);
  const { groupByCategory = false } = options;

  if (visualLevel === 0) {
    const rootEntries = [];
    if (!groupByCategory) {
      for (const sku of sortSkus(treeNode._rootSkus, sortOrder)) {
        rootEntries.push({ sortLabel: sku.nome || '', kind: 'orphan', sku });
      }
    }
    for (const [key, node] of sortTreeChildEntries(treeNode, sortOrder)) {
      const agg = node?._agg || aggregateSkus(collectSkus(node));
      rootEntries.push({
        sortLabel: parsed.mode === 'name' ? key : getGroupPerformanceSortValue(agg, sortOrder),
        kind: groupByCategory ? 'category' : 'group',
        key,
        node,
      });
    }
    if (parsed.mode === 'name') {
      rootEntries.sort((a, b) =>
        parsed.direction === 'desc'
          ? compareTreeLabels(b.sortLabel, a.sortLabel)
          : compareTreeLabels(a.sortLabel, b.sortLabel)
      );
    } else {
      rootEntries.sort((a, b) => {
        const cmp = compareCatalogSortValues(a.sortLabel, b.sortLabel, sortOrder);
        if (cmp !== 0) return cmp;
        const labelA = a.kind === 'orphan' ? a.sku?.nome : a.key;
        const labelB = b.kind === 'orphan' ? b.sku?.nome : b.key;
        return compareTreeLabels(labelA, labelB);
      });
    }
    for (const entry of rootEntries) {
      if (entry.kind === 'orphan') {
        rows.push(makeSkuRow(entry.sku, 1));
      } else if (entry.kind === 'category') {
        rows.push(...flattenCategoryBand(entry.key, entry.node, expandedKeys, sortOrder, options));
      } else {
        rows.push(...flattenGroupBranch(entry.key, entry.node, expandedKeys, parentKey, visualLevel, sortOrder, options));
      }
    }
    return rows;
  }

  for (const [key, node] of sortTreeChildEntries(treeNode, sortOrder)) {
    rows.push(...flattenGroupBranch(key, node, expandedKeys, parentKey, visualLevel, sortOrder, options));
  }

  return rows;
}

function resolveExpandedKeysForMasterLevel(tree, masterLevel, groupByCategory, options = {}) {
  if (!tree || typeof tree !== 'object') return new Set();
  if (!groupByCategory && masterLevel === 1) return new Set();

  const { camadasTree = false } = options;
  let targetLevel;
  if (groupByCategory) {
    targetLevel = masterLevel >= TREE_GRID_EXPAND_ALL_LEVEL ? 50 : masterLevel;
  } else if (camadasTree) {
    targetLevel =
      masterLevel >= TREE_GRID_EXPAND_ALL_LEVEL ? 50 : Math.min(masterLevel, CATALOG_CAMADAS_DEPTH);
  } else {
    targetLevel = masterLevel <= 1 ? 0 : masterLevel - 1;
  }

  const collapseOpts =
    options.deepCollapseMaxLevel != null
      ? { deepCollapseMaxLevel: options.deepCollapseMaxLevel }
      : camadasTree
        ? { deepCollapseMaxLevel: CATALOG_DEEP_COLLAPSE_MAX_LEVEL }
        : {};
  return buildExpandedForLevel(tree, targetLevel, '', 0, { groupByCategory, ...collapseOpts });
}

export function buildExpandedForLevel(treeNode, targetLevel, parentKey = '', visualLevel = 0, options = {}) {
  const keys = new Set();
  const { groupByCategory = false, deepCollapseMaxLevel } = options;
  const collapseOpts =
    deepCollapseMaxLevel != null ? { deepCollapseMaxLevel } : {};
  if (!treeNode || typeof treeNode !== 'object') return keys;

  if (groupByCategory && visualLevel === 0 && !parentKey) {
    for (const [key, node] of sortedTreeChildEntries(treeNode)) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) continue;

      const rawKey = key;
      const { node: finalNode } = deepCollapse(node, collapseOpts);
      const nodeKey = resolveCollapsedKey(rawKey, node, finalNode);
      keys.add(nodeKey);

      if (targetLevel > 0) {
        const innerTree = { ...(finalNode.children || {}) };
        if (finalNode.skus?.length) innerTree._rootSkus = finalNode.skus;
        const innerKeys = buildExpandedForLevel(
          innerTree,
          targetLevel,
          nodeKey,
          0,
          { groupByCategory: false, ...collapseOpts },
        );
        innerKeys.forEach((k) => keys.add(k));
      }
    }
    return keys;
  }

  if (visualLevel >= targetLevel) return keys;

  for (const [key, node] of sortedTreeChildEntries(treeNode)) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) continue;

    const rawKey  = parentKey ? `${parentKey}||${key}` : key;
    const { node: finalNode } = deepCollapse(node, collapseOpts);

    const nodeKey = resolveCollapsedKey(rawKey, node, finalNode);
    const rowLevel = visualLevel + 1;
    const children = finalNode.children || {};

    keys.add(nodeKey);

    if (rowLevel < targetLevel && Object.keys(children).length > 0) {
      const childKeys = buildExpandedForLevel(
        children, targetLevel, nodeKey, rowLevel, options,
      );
      childKeys.forEach(k => keys.add(k));
    }
  }
  return keys;
}

export { resolveExpandedKeysForMasterLevel };

/**
 * Assinatura só da estrutura (filtros / hierarquia) — não inclui preços nem ABCD/IEP.
 * Usada para reiniciar expansão sem colapsar a árvore quando métricas mudam.
 */
export function catalogProdutosStructureSig(produtos, { groupByCategory = false, hierarchyMode = 'cadastro' } = {}) {
  if (!produtos?.length) return '';
  if (hierarchyMode === 'produto-compra') {
    return produtos
      .map((p) => {
        const path = resolveCatalogCamadasPath(p);
        return [
          p?.id,
          (p?.catalogo_etapa || '').trim(),
          (p?.catalogo_categoria || '').trim(),
          ...(path || []),
          p?.ativo ? 1 : 0,
        ].join('|');
      })
      .filter(Boolean)
      .join('\0');
  }
  if (hierarchyMode === 'cadastro') {
    return produtos
      .map((p) =>
        [
          p?.id,
          groupByCategory ? (p?.categoria_nome || '').trim() : '',
          (p?.campo_hierarquico_1 || '').trim(),
          (p?.campo_hierarquico_2 || '').trim(),
          (p?.campo_hierarquico_3 || '').trim(),
          (p?.campo_hierarquico_4 || '').trim(),
          p?.ativo ? 1 : 0,
        ].join('|')
      )
      .filter(Boolean)
      .join('\0');
  }
  if (hierarchyMode === '4x3') {
    return catalogProdutosStructureSig(produtos, { groupByCategory: false, hierarchyMode: 'produto-compra' });
  }
  return '';
}

/** Assinatura estável: evita rebuild da árvore quando o pai recria o array sem mudar catálogo. */
function catalogTreeSignature(produtos) {
  if (!produtos?.length) return '';
  return produtos
    .map((p) =>
      [
        p?.id,
        (p?.campo_hierarquico_1 || '').trim(),
        (p?.campo_hierarquico_2 || '').trim(),
        (p?.campo_hierarquico_3 || '').trim(),
        (p?.campo_hierarquico_4 || '').trim(),
        p?.estoque_atual ?? '',
        p?.preco_custo_calculado ?? '',
        p?.preco_venda_padrao ?? '',
        p?.ativo ? 1 : 0,
      ].join('|')
    )
    .sort()
    .join('\n');
}

function categoryTreeSignature(produtos) {
  if (!produtos?.length) return '';
  return produtos
    .map((p) =>
      [
        p?.id,
        (p?.categoria_nome || '').trim(),
        (p?.campo_hierarquico_1 || '').trim(),
        (p?.campo_hierarquico_2 || '').trim(),
        (p?.campo_hierarquico_3 || '').trim(),
        (p?.campo_hierarquico_4 || '').trim(),
        p?.estoque_atual ?? '',
        p?.preco_custo_calculado ?? '',
        p?.preco_venda_padrao ?? '',
        p?.ativo ? 1 : 0,
      ].join('|')
    )
    .sort()
    .join('\n');
}

export function useTreeGrid(produtos) {
  const sig = useMemo(() => catalogTreeSignature(produtos), [produtos]);
  return useMemo(() => buildTree(produtos), [sig]);
}

export function catalogProdutoCompraOnlyStructureSig(produtos) {
  if (!produtos?.length) return '';
  return produtos
    .map((p) =>
      [
        p?.id,
        (p?.campo_hierarquico_1 || '').trim(),
        (p?.campo_hierarquico_2 || '').trim(),
        (p?.campo_hierarquico_3 || '').trim(),
        p?.ativo ? 1 : 0,
      ].join('|'),
    )
    .filter(Boolean)
    .join('\0');
}

/** Catálogo / Smart Supply: `compraTreeOnly` limita a H1–H3; por defeito usa 7 camadas (4+3). */
export function useCatalogTreeGrid(
  produtos,
  { groupByCategory = false, hierarchyMode = 'cadastro', compraTreeOnly = false } = {},
) {
  const sig = useMemo(() => {
    if (compraTreeOnly) return catalogProdutoCompraOnlyStructureSig(produtos);
    if (hierarchyMode === '4x3' || hierarchyMode === 'produto-compra') {
      return catalogProdutosStructureSig(produtos, { groupByCategory, hierarchyMode: 'produto-compra' });
    }
    return groupByCategory ? categoryTreeSignature(produtos) : catalogTreeSignature(produtos);
  }, [produtos, groupByCategory, hierarchyMode, compraTreeOnly]);
  return useMemo(() => {
    if (compraTreeOnly) return buildTreeProdutoCompra(produtos);
    if (hierarchyMode === '4x3' || hierarchyMode === 'produto-compra') return buildTreeCatalogoCamadas(produtos);
    return groupByCategory ? buildCategoryTree(produtos) : buildTree(produtos);
  }, [sig, groupByCategory, hierarchyMode, compraTreeOnly]);
}
