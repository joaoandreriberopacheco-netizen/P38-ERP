/**
 * Preços fictícios Gabriella — derivados da tabela Formigres/Arielle (demo B2B).
 */
import { normFmt } from './formigresCatalog.mjs';
import { resolvePrecoArielle, TABELA_ARIELLE_META } from './arielleTabelaPrecos.mjs';

/** Formato Gabriella (revestimento) → formato na tabela Formigres mais próximo. */
export const GABRIELLA_FORMATO_ALIASES = {
  '7.5x15': '34x60',
  '7.5x30.5': '34x60',
  '7.5x30': '34x60',
  '5x21.5': '34x60',
  '7x22': '34x60',
  '7.7x23.7': '34x60',
  '8.5x35': '34x60',
  '10.5x21.5': '34x60',
  '15x15': '50x50',
  '19x19': '50x50',
  '19.2x19': '50x50',
  '19.2x19.2': '50x50',
  '20x20': '50x50',
  '21x21': '61x61',
  '17x19.5': '50x50',
  '17.5x6.3': '50x50',
  '30x30': '50x50',
  '45x45': '45x45',
  '60x60': '60x60',
};

/** Revestimento de parede: um pouco abaixo do piso derivado Arielle. */
export const GABRIELLA_DESCONTO_FATOR = 0.94;

export const TABELA_GABRIELLA_META = {
  tipo: 'gabriella-ficticio-arielle-derivado',
  aviso: 'Preços demonstrativos para catálogo B2B — não são valores comerciais.',
  base: TABELA_ARIELLE_META,
  descontoFator: GABRIELLA_DESCONTO_FATOR,
  formatoAliases: GABRIELLA_FORMATO_ALIASES,
};

function normUpper(s) {
  return String(s || '').trim().toUpperCase();
}

/** Formatos Gabriella usam decimais (7.5×30.5) — `normFmt` só apanha 2–3 dígitos inteiros. */
export function normGabriellaFmt(s) {
  const direct = String(s || '').trim().toLowerCase().replace(/\s+/g, '');
  const dec = direct.match(/(\d+(?:[.,]\d+)?)[x×](\d+(?:[.,]\d+)?)/);
  if (dec) {
    return `${dec[1].replace(',', '.')}x${dec[2].replace(',', '.')}`;
  }
  return normFmt(s);
}

function isPorcelanato(prod) {
  const m = String(prod.material || prod.categoria || '').toLowerCase();
  return m.includes('porcelanato');
}

function inferPolida(prod) {
  const acab = normUpper(prod.acabamento);
  const info = normUpper(prod.acabamento_info || '');
  return /POLID|BRILH|ESMALT|ACETIN/.test(`${acab} ${info}`);
}

function mapFormato(prod) {
  const fmtOrig = normGabriellaFmt(prod.formato || prod.titulo || '');
  if (!fmtOrig) return { fmtOrig: '', fmt: '' };
  const fmt = GABRIELLA_FORMATO_ALIASES[fmtOrig] || fmtOrig;
  return { fmtOrig, fmt };
}

function buildClassifPreco(prod, linha) {
  const polida = inferPolida(prod);
  return {
    linha: linha === 'retificada' ? 'retificada' : 'bold',
    subtipo: polida ? 'polida' : 'lisa',
    variante_lisa: polida ? null : 'mate',
  };
}

function buildProdutoPreco(prod, linha) {
  const { fmtOrig, fmt } = mapFormato(prod);
  const porc = isPorcelanato(prod);
  const polida = inferPolida(prod);
  const lin = linha === 'retificada' ? 'retificada' : 'bold';

  let tipo = porc ? 'PORCELANATO RETIFICADO' : (lin === 'retificada' ? 'RETIFICADO' : 'BOLD');
  let acabamento = polida ? 'POLIDO' : 'MATE';

  if (!porc && lin === 'retificada' && fmt === '50x50') {
    tipo = 'RETIFICADO';
  }

  return {
    prod: {
      formato: fmt || fmtOrig,
      tipo,
      acabamento,
      titulo: prod.titulo || '',
      categoria: prod.categoria || '',
    },
    classif: buildClassifPreco(prod, lin),
    fmtOrig,
    material: porc ? 'porcelanato' : 'gres',
  };
}

function roundPreco(v) {
  return Math.round(v * 100) / 100;
}

/**
 * @returns {{ preco: number|null, faixa: string|null, motivo?: string, preco_base?: number|null }}
 */
export function resolvePrecoGabriella(prod, linha = 'bold') {
  const { prod: prodPreco, classif, fmtOrig, material } = buildProdutoPreco(prod, linha);
  const base = resolvePrecoArielle(prodPreco, classif);

  if (base.preco == null) {
    return {
      preco: null,
      faixa: null,
      motivo: base.motivo || 'fora-tabela',
      preco_base: null,
    };
  }

  const fator = material === 'porcelanato' ? 1 : GABRIELLA_DESCONTO_FATOR;
  const preco = roundPreco(base.preco * fator);
  const precoBase = base.preco_base != null ? roundPreco(base.preco_base * fator) : base.preco;

  const faixaMaterial = material === 'porcelanato'
    ? (classif.subtipo === 'polida' ? 'porcelanato-polido' : 'porcelanato-mate')
    : (classif.linha === 'retificada' ? 'revestimento-rt' : 'revestimento-bold');

  return {
    preco,
    faixa: `gabriella-${faixaMaterial}`,
    motivo: `ficticio;${material};${fmtOrig}->${prodPreco.formato};${base.motivo || ''}`,
    preco_base: precoBase,
  };
}