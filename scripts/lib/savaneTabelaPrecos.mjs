/**
 * Preços Savane (portfolio) — estimativa pela tabela Arielle (−3% Formigres).
 * Cerâmica (semi grês) → faixas cerâmica Bold/RT; porcelanato → premium mate/polido.
 */
import {
  resolvePrecoArielle,
  TABELA_ARIELLE_META,
} from './arielleTabelaPrecos.mjs';
import { normFmt } from './formigresCatalog.mjs';
import { resolveEmbalagemSavane } from './savaneEmbalagem.mjs';

export const TABELA_SAVANE_META = {
  tipo: 'savane-arielle-derivado',
  base: TABELA_ARIELLE_META,
  moeda: 'BRL',
  unidadeCatalogo: 'm2',
  nota: 'Estimativa portfolio P38 — paridade Arielle (bold/RT, cerâmica/porcelanato); não vincula à Savane',
  atualizadoEm: '2026-12-12',
};

/** Formato Savane → formato na tabela Formigres/Arielle. */
const SAVANE_FORMATO_PRECO_ALIASES = {
  '38x39': '50x50',
  '39x39': '50x50',
  '31x54': '32x45',
  '30x53': '32x45',
  '53x53': '50x50',
  '18x113': '20x120',
  '27x113': '20x120',
  '56x113': '60x120',
  '71x71': '66x66',
  '72x72': '66x66',
  '90x90': '88x88',
  '91x91': '88x88',
  '45x91': '60x120',
  '37x74': '37x74',
};

function normUpper(s) {
  return String(s || '').trim().toUpperCase();
}

function isPorcelanato(prod) {
  return normUpper(prod.categoria).includes('PORCELANATO');
}

function inferFormatoSavane(prod) {
  const fromField = normFmt(prod?.formato || '');
  if (fromField) return fromField;
  const blob = normUpper(`${prod?.titulo} ${prod?.slug} ${prod?.package?.formato || ''}`);
  const m = blob.match(/(\d+(?:[.,]\d+)?)\s*[xX×]\s*(\d+(?:[.,]\d+)?)/);
  if (m) {
    return normFmt(`${Math.round(parseFloat(m[1].replace(',', '.')))}x${Math.round(parseFloat(m[2].replace(',', '.')))}`)
      || '';
  }
  /** Packing list: FULGET EXTERNO 38,5×38,5 cm (semi grês). */
  if (/FULGET|EXTERNO/.test(blob)) return '39x39';
  return '';
}

function mapFormatoPreco(prod) {
  const fmtOrig = inferFormatoSavane(prod);
  if (!fmtOrig) return '';
  if (SAVANE_FORMATO_PRECO_ALIASES[fmtOrig]) return SAVANE_FORMATO_PRECO_ALIASES[fmtOrig];
  return fmtOrig;
}

/**
 * Adapta item Savane ao resolvedor Arielle/Formigres.
 */
function buildProdutoPrecoSavane(prod, classif) {
  const fmtOrig = inferFormatoSavane(prod);
  let formato = fmtOrig ? (SAVANE_FORMATO_PRECO_ALIASES[fmtOrig] || fmtOrig) : '';
  const porc = isPorcelanato(prod);
  const polida = classif?.subtipo === 'polida'
    || /POLID/.test(normUpper(prod.superficie))
    || /POLID/.test(normUpper(prod.acabamento));

  let linha = classif?.linha || (porc ? 'retificada' : 'bold');
  let tipo = porc ? 'PORCELANATO RETIFICADO' : 'BOLD';
  let acabamento = polida ? 'POLIDO' : 'MATE';

  if (!porc) {
    /** Semi grês: packing 53×53 CLASSIC [RET] — cerâmica retificada. */
    if (fmtOrig === '53x53' && (/\bRET\b/.test(normUpper(prod.titulo)) || classif?.linha === 'retificada')) {
      linha = 'retificada';
      tipo = 'RETIFICADO';
      formato = '60x60';
    } else if (fmtOrig === '37x74' && linha === 'retificada') {
      tipo = 'RETIFICADO';
      formato = '33x59';
    } else if (fmtOrig === '37x74') {
      tipo = 'BOLD';
      formato = '34x60';
    } else if ((fmtOrig === '38x39' || fmtOrig === '39x39') && !formato) {
      formato = '50x50';
    }
  }

  const classifPreco = {
    ...classif,
    linha,
    subtipo: polida ? 'polida' : classif?.subtipo || 'lisa',
    variante_lisa: polida ? null : (classif?.variante_lisa ?? 'mate'),
  };

  return {
    prod: {
      formato,
      tipo,
      acabamento,
      titulo: prod.titulo || '',
      categoria: prod.categoria || '',
    },
    classif: classifPreco,
    material: porc ? 'porcelanato' : 'ceramica',
    fmtOrig,
  };
}

export function resolvePrecoSavane(prod, classif) {
  const emb = resolveEmbalagemSavane(prod);
  const { prod: prodPreco, classif: classifPreco, material, fmtOrig } = buildProdutoPrecoSavane(prod, classif);
  const base = resolvePrecoArielle(prodPreco, classifPreco);

  if (base.preco == null) {
    return {
      preco: null,
      faixa: null,
      motivo: base.motivo || 'fora-tabela-arielle',
      preco_base: null,
      emb,
    };
  }

  const faixaMaterial = material === 'porcelanato'
    ? (classifPreco.subtipo === 'polida' ? 'porcelanato-polido' : 'porcelanato-mate')
    : (classifPreco.linha === 'retificada' ? 'ceramica-rt' : 'ceramica-bold');

  return {
    preco: base.preco,
    faixa: `savane-${faixaMaterial}`,
    motivo: `arielle-estimado;${material};${fmtOrig}->${prodPreco.formato};${base.motivo || ''}`,
    preco_base: base.preco_base ?? null,
    emb,
  };
}