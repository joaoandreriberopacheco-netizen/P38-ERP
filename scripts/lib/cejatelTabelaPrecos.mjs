/**
 * Preços fictícios Cejatel — derivados da tabela Formigres no mesmo espírito Carmelo Fior (~3% abaixo).
 * Demonstração B2B até existir tabela comercial real.
 */
import { normFmt } from './formigresCatalog.mjs';
import { resolvePrecoFormigres, TABELA_FORMIGRES_META } from './formigresTabelaPrecos.mjs';
import { classificarFormigres } from './formigresClassificar.mjs';

/** Alias de formatos Cejatel → chave Formigres. */
const FORMATO_PRECO_ALIASES = {
  '53x53': '50x50',
  '59x59': '61x61',
  '60x60': '60x60',
  '66x66': '66x66',
  '67x67': '66x66',
  '68x68': '66x66',
  '30x58': '33x59',
  '31x59': '33x59',
  '56x117': '60x120',
  '19x119': '20x120',
  '29x119': '20x120',
  '58x119': '60x120',
  '50x50': '50x50',
};

/** Fator base (Carmelo Fior ≈ 97% Formigres). */
export const CEJATEL_BASE_FATOR = 0.97;

/** Ajuste fino por linha Woo (fictício). */
const MARCA_FATOR = {
  'raffinato prime': 1.06,
  'raffinato hd': 1.02,
  premier: 1.0,
  cejatel: 0.97,
};

export const TABELA_CEJATEL_META = {
  tipo: 'cejatel-ficticio-formigres-derivado',
  aviso: 'Preços demonstrativos para catálogo B2B — não são valores comerciais.',
  base: TABELA_FORMIGRES_META.tipo,
  baseFator: CEJATEL_BASE_FATOR,
  formatoAliases: FORMATO_PRECO_ALIASES,
  marcaFator: MARCA_FATOR,
};

function normFormato(raw) {
  let fmt = normFmt(raw);
  if (FORMATO_PRECO_ALIASES[fmt]) fmt = FORMATO_PRECO_ALIASES[fmt];
  return fmt;
}

function normMarca(nome = '') {
  return String(nome || '').trim().toLowerCase();
}

function marcaFator(marcaNome) {
  const k = normMarca(marcaNome);
  if (k.includes('prime')) return MARCA_FATOR['raffinato prime'];
  if (k.includes('raffinato hd') || k === 'raffinato hd') return MARCA_FATOR['raffinato hd'];
  if (k.includes('premier')) return MARCA_FATOR.premier;
  return MARCA_FATOR.cejatel;
}

function roundPreco(v) {
  return Math.round(v * 100) / 100;
}

/** Produto com acabamento mapeado para a tabela Formigres. */
function produtoParaTabela(prod) {
  const acab = String(prod?.acabamento || '').toUpperCase();
  const tipo = String(prod?.tipo || '').toUpperCase();
  let acabamentoFg = acab;
  if (acab === 'ACETINADO' || acab === 'BRILHANTE' || acab === 'ESMALTADO') acabamentoFg = 'MATE';
  return {
    ...prod,
    formato: normFormato(prod?.formato || prod?.titulo || ''),
    acabamento: acabamentoFg,
    tipo,
  };
}

/**
 * @returns {{ preco: number|null, faixa: string|null, motivo?: string, preco_base?: number|null }}
 */
export function resolvePrecoCejatel(prod, classif, options = {}) {
  const fmtOrig = normFmt(prod?.formato || prod?.titulo || '');
  const prodFg = produtoParaTabela(prod);
  const classifFg = classificarFormigres({
    tipo: prodFg.tipo,
    acabamento: prodFg.acabamento,
    titulo: prod.titulo,
  });
  if (String(prod?.acabamento || '').toUpperCase() === 'POLIDO') {
    classifFg.linha = 'polida';
  }

  const attempts = [
    { prod: prodFg, classif: classifFg, tag: 'directo' },
  ];

  if (fmtOrig === '68x68' || fmtOrig === '67x67') {
    attempts.push({
      prod: { ...prodFg, formato: '66x66', acabamento: 'MATE' },
      classif: { ...classifFg, linha: 'bold', subtipo: 'lisa' },
      tag: `${fmtOrig}->66x66`,
    });
  }

  const multMarca = marcaFator(options.marcaNome || prod.marca_nome);

  for (const attempt of attempts) {
    const base = resolvePrecoFormigres(attempt.prod, attempt.classif);
    if (base.preco == null) continue;
    const precoBruto = base.preco * CEJATEL_BASE_FATOR * multMarca;
    const preco = roundPreco(precoBruto);
    return {
      preco,
      preco_base: base.preco,
      faixa: base.faixa ? `cejatel-fict-${base.faixa}` : 'cejatel-fict',
      motivo:
        (fmtOrig !== prodFg.formato ? `alias-${fmtOrig}->${prodFg.formato};` : '')
        + `formigres-${Math.round(CEJATEL_BASE_FATOR * 100)}pct`
        + `;marca-x${multMarca}`
        + (attempt.tag !== 'directo' ? `;${attempt.tag}` : ''),
    };
  }

  return { preco: null, faixa: null, preco_base: null, motivo: 'fora-tabela-ficticia' };
}