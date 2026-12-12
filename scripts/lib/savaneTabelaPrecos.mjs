/**
 * Preços demo Savane (portfolio P38) — R$/m² por formato (~R$ 42).
 */
import { normFmt } from './formigresCatalog.mjs';
import { resolveEmbalagemSavane } from './savaneEmbalagem.mjs';

export const TABELA_SAVANE_META = {
  id: 'savane-demo-brl-m2',
  moeda: 'BRL',
  unidadeCatalogo: 'm2',
  nota: 'Valores demonstrativos portfolio P38 — não vinculam a Savane',
  atualizadoEm: '2026-12-12',
};

const PRECO_DEMO_M2 = {
  '31x54': 39.5,
  '37x74': 40.0,
  '56x113': 42.5,
  '71x71': 41.0,
  '72x72': 42.0,
  '90x90': 44.0,
  '91x91': 44.5,
};

const AJUSTE_LINHA = { retificada: 1.5, bold: 0 };

export function resolvePrecoSavane(prod, classif) {
  const fmt = normFmt(prod?.formato || '');
  let base = PRECO_DEMO_M2[fmt] ?? 40;
  if (classif?.linha === 'retificada') base += AJUSTE_LINHA.retificada;
  if (classif?.acabamento_label === 'Polida') base += 2;
  const emb = resolveEmbalagemSavane(prod);
  return {
    preco: Math.round(base * 100) / 100,
    faixa: classif?.linha || 'bold',
    motivo: fmt ? `demo formato ${fmt}` : 'demo padrão',
    preco_base: base,
    emb,
  };
}