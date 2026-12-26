import { getCatalogo4x3Row } from '@/lib/catalogo4x3Client';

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

const FALL = '—';

function label(value) {
  const s = String(value ?? '').trim();
  return s || FALL;
}

function etapaFromTags(produto) {
  const tags = produto?.tags;
  if (!Array.isArray(tags)) return '';
  for (const t of tags) {
    const m = String(t).match(/^etapa:(.+)$/i);
    if (m) return m[1].trim();
  }
  return '';
}

/**
 * Sete segmentos para a TreeGrid: etapa → … → comp3.
 * Mapa Excel 4×3 quando existir; senão H4/H5 + H1–H3 + categoria do Supabase.
 */
export function resolveCatalogCamadasPath(produto) {
  const row = getCatalogo4x3Row(produto);
  if (row) {
    return [
      label(row.etapa),
      label(row.categoria),
      label(row.subcategoria),
      label(row.linha),
      label(row.comp1),
      label(row.comp2),
      label(row.comp3),
    ];
  }

  const h1 = produto?.campo_hierarquico_1;
  if (!String(h1 ?? '').trim()) {
    return null;
  }

  const etapa = label(etapaFromTags(produto) || 'Cadastro (sem etapa no mapa)');
  const categoria = label(produto?.categoria_nome || '(sem categoria)');
  return [
    etapa,
    categoria,
    label(produto?.campo_hierarquico_5),
    label(produto?.campo_hierarquico_4),
    label(h1),
    label(produto?.campo_hierarquico_2),
    label(produto?.campo_hierarquico_3),
  ];
}