/**
 * Busca SMART SUPPLY — texto tem de existir na descrição de vitrine (produto compra + atributos).
 * Prefixo # pesquisa só rótulo de grupo (produto compra).
 */

function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/** Campos que entram na descrição pesquisável (sem drill 4× / categoria solta). */
export function smartSupplyStrictDescription(produto, displayName = '') {
  const parts = [
    displayName,
    produto?.campo_hierarquico_1,
    produto?.campo_hierarquico_2,
    produto?.campo_hierarquico_3,
    produto?.nome,
    produto?.codigo_interno,
  ]
    .map((p) => String(p ?? '').trim())
    .filter(Boolean);
  return norm(parts.join(' '));
}

export function parseSmartSupplySearch(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { text: '', groupMode: false };
  if (trimmed.startsWith('#')) {
    return { text: norm(trimmed.slice(1)), groupMode: true };
  }
  return { text: norm(trimmed), groupMode: false };
}

/** Todos os tokens da busca têm de aparecer na descrição. */
export function strictDescriptionMatches(descNormalized, queryNormalized) {
  if (!queryNormalized) return true;
  const tokens = queryNormalized.split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  return tokens.every((t) => descNormalized.includes(t));
}

export function filterSmartSupplyRows(rows, rawQuery, { describeSku, describeGroup }) {
  const { text, groupMode } = parseSmartSupplySearch(rawQuery);
  if (!text) return rows;

  const groupByKey = new Map();
  const parentOfSku = new Map();

  for (const row of rows) {
    if (row.type === 'group') groupByKey.set(row.key, row);
  }

  const matchingSkuKeys = new Set();
  const matchingGroupKeys = new Set();

  for (const row of rows) {
    if (row.type === 'group') {
      const label = norm(describeGroup ? describeGroup(row) : row.label);
      if (groupMode && strictDescriptionMatches(label, text)) {
        matchingGroupKeys.add(row.key);
      }
      continue;
    }
    const desc = describeSku
      ? norm(describeSku(row))
      : smartSupplyStrictDescription(row.produto);
    if (strictDescriptionMatches(desc, text)) {
      matchingSkuKeys.add(row.key);
      if (row._smartSupplyParentKey) matchingGroupKeys.add(row._smartSupplyParentKey);
    }
  }

  if (groupMode) {
    return rows.filter((row) => {
      if (row.type === 'group') return matchingGroupKeys.has(row.key);
      return matchingSkuKeys.has(row.key);
    });
  }

  return rows.filter((row) => {
    if (row.type === 'group') {
      return matchingGroupKeys.has(row.key);
    }
    return matchingSkuKeys.has(row.key);
  });
}