/**
 * Mapa Excel 4×3 → colunas da entidade `produto` (mesmos campos do ProdutoFormCompleto).
 *
 * | Formulário              | Coluna Supabase        | Excel 4×3      |
 * | Produto compra          | campo_hierarquico_1    | comp1          |
 * | Atributo 1              | campo_hierarquico_2    | comp2          |
 * | Atributo 2              | campo_hierarquico_3    | comp3          |
 * | Linha catálogo          | campo_hierarquico_4    | linha          |
 * | Subcategoria catálogo   | campo_hierarquico_5    | subcategoria   |
 * | Descrição (vitrine)     | nome                   | novo_sku       |
 * | Categoria (lista A–J)   | categoria_id / _nome   | etapa+categoria|
 * | Código área 4×3         | area_codigo            | codigo_4x      |
 */
import { etapaSemPrefixo } from './catalogo3x3Map.mjs';

const CANONICAL_BY_CODE = {
  A: 'MATERIAIS BÁSICOS',
  B: 'COBERTURAS E FORROS',
  C: 'HIDRÁULICA BRUTA',
  D: 'ELÉTRICA BRUTA',
  E: 'PISOS E REVESTIMENTOS',
  F: 'ESQUADRIAS E FERRAGENS',
  G: 'PINTURA E QUÍMICOS',
  H: 'ACABAMENTOS PARA ÁREAS MOLHADAS',
  I: 'ILUMINAÇÃO E ACABAMENTOS',
  J: 'FERRAMENTAS E CONSUMÍVEIS',
};

/** Nome vitrine a partir da linha Excel/Supercharger (comp1+2+3 antes de descricao curta). */
export function resolveNomeCatalogo4x3FromRow(row = {}) {
  const novo = String(row.novo_sku || row.sku_atual || '').trim();
  if (novo) return novo;
  const joined = [row.comp1, row.comp2, row.comp3]
    .map((s) => String(s ?? '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();
  if (joined) return joined;
  return String(row.descricao_concatenada || '').trim();
}

/** Evita substituir nome rico (legado) por só o comp1 no sync. */
/** Não apagar comp2/comp3 no Supabase quando o Excel/Supercharger vem vazio. */
export function shouldApplyCatalogo4x3CompUpdate(existingVal, nextVal) {
  const next = String(nextVal ?? '').trim();
  if (!next) return false;
  return true;
}

export function shouldApplyCatalogo4x3NomeUpdate(existingNome, nextNome) {
  const cur = String(existingNome ?? '').trim();
  const next = String(nextNome ?? '').trim();
  if (!next) return false;
  if (!cur) return true;
  if (next.length >= cur.length) return true;
  const curU = cur.toUpperCase();
  const nextU = next.toUpperCase();
  if (curU.startsWith(nextU) && cur.length > next.length) return false;
  return false;
}

export function normUpper(s) {
  const t = String(s ?? '').trim();
  return t ? t.toUpperCase() : null;
}

/** Etapa/categoria drill — preserva capitalização do cadastro. */
export function normCatalogLabel(s) {
  const t = String(s ?? '').trim();
  return t || null;
}

export function formatCategoriaNome(codigo) {
  const c = String(codigo || '').trim().toUpperCase();
  const nome = CANONICAL_BY_CODE[c];
  return nome ? `${c} - ${nome}` : null;
}

/** Supercharger / Excel: coluna `categoria` no formato «A - NOME». */
export function categoriaNomeFromExcelRow(row = {}) {
  const raw = String(row.categoria || '').trim();
  if (/^[A-J]\s*-\s*.+/i.test(raw)) {
    const letter = raw.charAt(0).toUpperCase();
    const rest = raw.slice(1).trim();
    return rest.startsWith('-') ? `${letter}${rest}`.toUpperCase() : raw.toUpperCase();
  }
  const catCode = inferCatalogCategoryCode(row);
  return catCode ? formatCategoriaNome(catCode) : null;
}

/** Infere letra A–J a partir do caminho 4×3 (etapa + categoria + contexto). */
export function inferCatalogCategoryCode(row = {}) {
  const e = etapaSemPrefixo(row.etapa).toLowerCase();
  const cat = String(row.categoria || '').toLowerCase();
  const sub = String(row.subcategoria || '').toLowerCase();
  const lin = String(row.linha || '').toLowerCase();

  if (!e && !cat) return null;

  if (e.includes('edifica')) return 'A';
  if (e.includes('transversal') || e.includes('diversos')) return 'J';
  if (e.includes('instala')) {
    if (cat.includes('elétric') || cat.includes('eletric')) return 'D';
    return 'C';
  }
  if (e.includes('acabament')) {
    if (cat.includes('revest') || cat.includes('pisos') || lin.includes('cerâm') || lin.includes('ceram')) {
      return 'E';
    }
    if (cat.includes('forro') || cat.includes('cobertura')) return 'B';
    if (cat.includes('pintura') || lin.includes('pintura') || sub.includes('tinta')) return 'G';
    if (cat.includes('porta') || cat.includes('esquadria') || lin.includes('porta')) return 'F';
    if (cat.includes('elétric') || cat.includes('eletric') || sub.includes('ilumina')) return 'I';
    if (cat.includes('hidr') || sub.includes('torneira') || sub.includes('louça') || sub.includes('chuveiro')) {
      return 'H';
    }
    if (cat.includes('calçamento') || cat.includes('calcamento')) return 'E';
    return 'H';
  }
  return null;
}

const TAG_PREFIXES_REPLACE_ON_SYNC = ['etapa:', 'caminho:'];

/** Tags após sync Excel: remove etapa/caminho antigos e aplica os do ficheiro. */
export function mergeCatalogTagsAfter4x3Sync(existingTags, mergeTags = []) {
  const filtered = (existingTags || []).filter((t) => {
    const s = String(t).trim().toLowerCase();
    return !TAG_PREFIXES_REPLACE_ON_SYNC.some((p) => s.startsWith(p));
  });
  const set = new Set(filtered.map((t) => String(t).trim()).filter(Boolean));
  for (const t of mergeTags) set.add(String(t).trim());
  return [...set];
}

function tagSetKey(tags) {
  return [...(tags || [])]
    .map((t) => String(t).trim().toUpperCase())
    .filter(Boolean)
    .sort()
    .join('\0');
}

export function build4x3CatalogTags(row, existingTags = []) {
  const base = Array.isArray(existingTags) ? [...existingTags] : [];
  const add = [];
  if (row.codigo_4x) add.push(`4x3:${String(row.codigo_4x).trim().toUpperCase()}`);
  // etapa/caminho vivem em colunas + FKs (não tags)
  const merged = new Set(base.map((t) => String(t).trim()).filter(Boolean));
  for (const t of add) {
    merged.add(t);
  }
  return [...merged];
}

/**
 * Patch para `produto` a partir de uma linha do manifesto / Excel.
 * @param {object} row
 * @param {{ categoriaIdByNome?: Map<string, string>, taxonomyMaps?: object }} [ctx]
 */
export function produtoPatchFromCatalogo4x3Row(row, ctx = {}) {
  const h1 = String(row.comp1 || '').trim();
  if (!h1) return null;

  const nome = resolveNomeCatalogo4x3FromRow(row);
  const categoria_nome = categoriaNomeFromExcelRow(row);
  let categoria_id = null;
  if (categoria_nome && ctx.categoriaIdByNome) {
    categoria_id = ctx.categoriaIdByNome.get(normUpper(categoria_nome)) || null;
  }

  const fkPatch = {};
  if (ctx.taxonomyMaps && ctx.resolveFkIdsForExcelRow) {
    const fk = ctx.resolveFkIdsForExcelRow(row, ctx.taxonomyMaps);
    fkPatch.catalogo_subcategoria_id = fk.catalogo_subcategoria_id;
    fkPatch.catalogo_linha_id = fk.catalogo_linha_id;
  }

  return {
    catalogo_etapa: normCatalogLabel(row.etapa),
    catalogo_categoria: normCatalogLabel(row.categoria),
    ...fkPatch,
    campo_hierarquico_1: h1.toUpperCase(),
    campo_hierarquico_2: normUpper(row.comp2),
    campo_hierarquico_3: normUpper(row.comp3),
    campo_hierarquico_4: normUpper(row.linha),
    campo_hierarquico_5: normUpper(row.subcategoria),
    ...(nome ? { nome: nome.toUpperCase() } : {}),
    ...(categoria_nome ? { categoria_nome } : {}),
    ...(categoria_id ? { categoria_id } : {}),
    ...(row.codigo_4x ? { area_codigo: String(row.codigo_4x).trim().toUpperCase() } : {}),
    _tagsMerge: build4x3CatalogTags(row),
  };
}

export function patchDiffers(existing, patch) {
  const scalarKeys = [
    'nome',
    'catalogo_etapa',
    'catalogo_categoria',
    'catalogo_subcategoria_id',
    'catalogo_linha_id',
    'campo_hierarquico_1',
    'campo_hierarquico_2',
    'campo_hierarquico_3',
    'campo_hierarquico_4',
    'campo_hierarquico_5',
    'categoria_nome',
    'categoria_id',
    'area_codigo',
  ];
  for (const key of scalarKeys) {
    if (!(key in patch)) continue;
    const a = existing[key] == null ? null : String(existing[key]).trim();
    const b = patch[key] == null ? null : String(patch[key]).trim();
    if (key.endsWith('_id')) {
      if (a !== b) return true;
    } else if ((a || '').toUpperCase() !== (b || '').toUpperCase()) {
      return true;
    }
  }
  if (patch._tagsMerge) {
    const merged = mergeCatalogTagsAfter4x3Sync(existing.tags, patch._tagsMerge);
    if (tagSetKey(existing.tags) !== tagSetKey(merged)) return true;
  }
  return false;
}