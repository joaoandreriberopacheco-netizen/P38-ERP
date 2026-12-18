/** Preços demonstrativos catálogo Grupo Rocha (portfolio P38). */
import { resolvePrecoSavane, TABELA_SAVANE_META } from './savaneTabelaPrecos.mjs';

export const TABELA_ROCHA_META = {
  tipo: 'rocha-estimativa-m2',
  base: TABELA_SAVANE_META,
  nota: 'Estimativa portfolio P38; não vincula ao Grupo Rocha',
};

export function resolvePrecoRocha(prod, classif = {}) {
  const fakeSavane = {
    ...prod,
    categoria: classif.linha === 'porcelanato' ? 'Porcelanato' : prod.categoria || 'Cerâmica',
  };
  const fakeClassif = {
    linha: classif.linha_rt || 'bold',
    subtipo: classif.subtipo,
    variante_lisa: classif.variante_lisa,
  };
  return resolvePrecoSavane(fakeSavane, fakeClassif);
}