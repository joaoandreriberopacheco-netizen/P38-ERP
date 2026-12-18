/** Preços demonstrativos catálogo Grupo Rocha (portfolio P38). */
import { resolvePrecoSavane, TABELA_SAVANE_META } from './savaneTabelaPrecos.mjs';

export const TABELA_ROCHA_META = {
  tipo: 'rocha-estimativa-m2',
  base: TABELA_SAVANE_META,
  nota: 'Estimativa portfolio P38; não vincula ao Grupo Rocha',
};

function rochaMaterialKey(prod = {}, classif = {}) {
  const fromProd = String(prod.material_portal || classif.material_portal || '').toLowerCase();
  if (fromProd === 'porcelanato') return 'porcelanato';
  if (String(prod.categoria || '').toLowerCase().includes('porcelanato')) return 'porcelanato';
  return 'ceramica';
}

function fallbackPrecoRochaM2(material, formato = '') {
  const m = String(formato || '').match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/i);
  const area = m
    ? Math.round(parseFloat(m[1].replace(',', '.')) * parseFloat(m[2].replace(',', '.')))
    : 2500;
  if (material === 'porcelanato') {
    if (area >= 9000) return 94.9;
    if (area >= 6400) return 82.9;
    return 71.9;
  }
  if (area >= 6000) return 44.9;
  if (area >= 3600) return 36.9;
  if (area >= 2000) return 28.9;
  return 22.9;
}

export function resolvePrecoRocha(prod, classif = {}) {
  const material = rochaMaterialKey(prod, classif);
  const fakeSavane = {
    ...prod,
    categoria: material === 'porcelanato' ? 'Porcelanato' : prod.categoria || 'Cerâmica',
    material_portal: material,
  };
  const fakeClassif = {
    linha: classif.linha_rt || (material === 'porcelanato' ? 'retificada' : 'bold'),
    subtipo: classif.subtipo,
    variante_lisa: classif.variante_lisa,
  };
  const base = resolvePrecoSavane(fakeSavane, fakeClassif);
  if (base.preco != null && base.preco > 0) return base;
  const preco = fallbackPrecoRochaM2(material, prod.formato || prod.formato_label);
  return {
    preco,
    faixa: `rocha-ficticio-${material}`,
    motivo: 'estimativa-portfolio-p38;nao-oficial',
    preco_base: preco,
    emb: base.emb,
  };
}