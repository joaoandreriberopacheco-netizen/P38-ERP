import { resolveTintaSkuLayersForPath } from '@/lib/catalogTintaTreePath';
import { resolveCompraAttributeLayers } from '@/lib/catalogCompraAttributeOrder';

/** Caminho «4» — classificação (de cima). */
export const CATALOG_CAMADAS_4 = Object.freeze([
  { level: 1, key: 'etapa', label: 'Etapa', short: 'E' },
  { level: 2, key: 'categoria', label: 'Categoria', short: 'C' },
  { level: 3, key: 'subcategoria', label: 'Subcategoria', short: 'S' },
  { level: 4, key: 'linha', label: 'Linha', short: 'L' },
]);

/** Caminho «3» — produto compra (de baixo). */
export const CATALOG_CAMADAS_3 = Object.freeze([
  { level: 5, key: 'comp1', label: 'Produto compra', short: 'PC' },
  { level: 6, key: 'comp2', label: 'Atributo 1', short: 'A1' },
  { level: 7, key: 'comp3', label: 'Atributo 2', short: 'A2' },
]);

export const CATALOG_CAMADAS_DEPTH = 7;

/**
 * `deepCollapse` só funde camadas 1–4 (classificação).
 * Produto compra (5), atributo 1 / formato (6) e atributo 2 / modelo (7) ficam sempre em linhas próprias.
 */
export const CATALOG_DEEP_COLLAPSE_MAX_LEVEL = CATALOG_CAMADAS_3[0].level;

const FALL = '—';

function label(value) {
  const s = String(value ?? '').trim();
  return s || FALL;
}

function tagValue(produto, prefix) {
  const tags = produto?.tags;
  if (!Array.isArray(tags)) return '';
  const re = new RegExp(`^${prefix}:(.+)$`, 'i');
  for (const t of tags) {
    const m = String(t).match(re);
    if (m) return m[1].trim();
  }
  return '';
}

/**
 * Sete segmentos para a TreeGrid — **somente colunas do Supabase** (+ tag `etapa:` opcional).
 *
 * | Camada        | Supabase                          |
 * | Etapa         | `catalogo_etapa` (coluna SQL)     |
 * | Categoria     | `catalogo_categoria`              |
 * | Subcategoria  | `campo_hierarquico_5`             |
 * | Linha         | `campo_hierarquico_4`             |
 * | Produto compra| `campo_hierarquico_1`             |
 * | Atributo 1    | `campo_hierarquico_2`             |
 * | Atributo 2    | `campo_hierarquico_3`             |
 */
export function resolveCatalogCamadasPath(produto) {
  const h1 = produto?.campo_hierarquico_1;
  if (!String(h1 ?? '').trim()) {
    return null;
  }

  const etapa = label(
    produto?.catalogo_etapa || tagValue(produto, 'etapa') || '(sem etapa cadastrada)',
  );
  const categoriaCatalogo = label(
    produto?.catalogo_categoria || produto?.categoria_nome || '(sem categoria)',
  );

  const tintaLayers = resolveTintaSkuLayersForPath(produto);
  const compraLayers = tintaLayers ?? resolveCompraAttributeLayers(produto);
  const comp1 = label(compraLayers.h1 || h1);
  const comp2 = label(compraLayers.h2);
  const comp3 = label(compraLayers.h3);

  return [
    etapa,
    categoriaCatalogo,
    label(produto?.campo_hierarquico_5),
    label(produto?.campo_hierarquico_4),
    comp1,
    comp2,
    comp3,
  ];
}