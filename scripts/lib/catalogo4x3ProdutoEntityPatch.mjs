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

export function normUpper(s) {
  const t = String(s ?? '').trim();
  return t ? t.toUpperCase() : null;
}

export function formatCategoriaNome(codigo) {
  const c = String(codigo || '').trim().toUpperCase();
  const nome = CANONICAL_BY_CODE[c];
  return nome ? `${c} - ${nome}` : null;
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

export function build4x3CatalogTags(row, existingTags = []) {
  const base = Array.isArray(existingTags) ? [...existingTags] : [];
  const add = [];
  if (row.codigo_4x) add.push(`4x3:${String(row.codigo_4x).trim().toUpperCase()}`);
  if (row.etapa) add.push(`etapa:${String(row.etapa).trim()}`);
  if (row.caminho) add.push(`caminho:${String(row.caminho).trim()}`);
  const merged = new Set(base.map((t) => String(t).trim()).filter(Boolean));
  for (const t of add) {
    merged.add(t);
  }
  return [...merged];
}

/**
 * Patch para `produto` a partir de uma linha do manifesto / Excel.
 * @param {object} row
 * @param {{ categoriaIdByNome?: Map<string, string> }} [ctx]
 */
export function produtoPatchFromCatalogo4x3Row(row, ctx = {}) {
  const h1 = String(row.comp1 || '').trim();
  if (!h1) return null;

  const nome = String(row.novo_sku || row.sku_atual || '').trim();
  const catCode = inferCatalogCategoryCode(row);
  const categoria_nome = catCode ? formatCategoriaNome(catCode) : null;
  let categoria_id = null;
  if (categoria_nome && ctx.categoriaIdByNome) {
    categoria_id = ctx.categoriaIdByNome.get(normUpper(categoria_nome)) || null;
  }

  return {
    catalogo_etapa: normUpper(row.etapa),
    catalogo_categoria: normUpper(row.categoria),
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
  // `catalogo_etapa` / `catalogo_categoria` não são colunas em `produto` (só tags + H1–H5).
  const scalarKeys = [
    'nome',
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
    const a = existing[key] == null ? null : String(existing[key]).trim().toUpperCase();
    const b = patch[key] == null ? null : String(patch[key]).trim().toUpperCase();
    if (a !== b) return true;
  }
  if (patch._tagsMerge?.length) {
    const cur = new Set((existing.tags || []).map((t) => String(t).trim().toUpperCase()));
    for (const t of patch._tagsMerge) {
      if (!cur.has(String(t).trim().toUpperCase())) return true;
    }
  }
  return false;
}