/**
 * Árvore catálogo — tintas: H1 produto+marca · H2 formato · H3 cor (como cerâmica: PC · formato · modelo).
 * Corrige cadastros legados (cor/marca nos campos errados) só para o caminho da TreeGrid.
 */

const FALL_LABEL = '—';

const CORES_TINTA = new Set([
  'BRANCO',
  'PRETO',
  'CINZA',
  'AZUL',
  'VERMELHO',
  'VERDE',
  'AMARELO',
  'MARROM',
  'BEGE',
  'ROSA',
  'LARANJA',
  'VINHO',
  'CREME',
  'GELO',
  'NEVE',
  'FUMO',
  'GRAFITE',
  'TABACO',
  'CAMURCA',
  'PALHA',
]);

const MARCAS_TINTA = new Set([
  'HIDRACOR',
  'IQUINE',
  'HIPERCOR',
  'HYPERCOR',
  'SUVINIL',
  'CORAL',
  'EUCATEX',
  'DELACRYL',
  'BASF',
  'SHERWIN',
  'LUX',
  'QUARTZOLIT',
  'VEDACIT',
  'VIAPOL',
  'DURATEX',
  'SIKA',
  'TEKBOND',
  'HENKEL',
  'COLORGIN',
  'RENNER',
  'METALICA',
  'CITYCOLOR',
]);

function normKey(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function layerLabel(value) {
  const s = String(value ?? '').trim();
  return s || FALL_LABEL;
}

function isMarcaTinta(token) {
  return MARCAS_TINTA.has(normKey(token));
}

function isCorTinta(token) {
  return CORES_TINTA.has(normKey(token));
}

export function isTintaCatalogProduto(produto) {
  const h1 = normKey(produto?.campo_hierarquico_1);
  const h2 = normKey(produto?.campo_hierarquico_2);
  const h3 = normKey(produto?.campo_hierarquico_3);
  const nome = normKey(produto?.nome);
  if (h1.startsWith('TINTA') || h1.includes('P/ PISO')) return true;
  if (nome.includes('TINTA')) return true;
  if (h2 === 'TINTA' || h3 === 'TINTA') return true;
  if (isCorTinta(h1) && (isMarcaTinta(h2) || isMarcaTinta(h3))) return true;
  return false;
}

function looksLikeFormatoTinta(value) {
  const t = String(value ?? '').trim();
  if (!t) return false;
  if (/GAL[AÃ]O|BALDE|LATA|AVULSO|SPRAY/i.test(t)) return true;
  if (/\d+[,.]?\d*\s*(ML|L|GL|KG|G)\b/i.test(t)) return true;
  return false;
}

function normalizeFormatoTinta(fmt = '') {
  let f = String(fmt).replace(/^\(|\)$/g, '').trim();
  if (!f) return '';
  f = f.replace(/(\d),(\d)\s*([A-Za-z]+)/, '$1,$2 $3');
  f = f.replace(/(\d)\s*(ML|L|GL|KG|G)\b/gi, (_, n, u) => `${n} ${u.toUpperCase()}`);
  return f.replace(/\s+/g, ' ').trim();
}

function extractFormatoFromNome(nome = '') {
  const s = String(nome);
  const paren = s.match(/\(([^)]+)\)/);
  if (paren) return normalizeFormatoTinta(paren[1]);
  const inline = s.match(/\b(\d+[,.]?\d*\s*(?:ML|L|GL))\b/i);
  return inline ? normalizeFormatoTinta(inline[1]) : '';
}

function detectMarcaFromProduto(produto) {
  const c2 = produto?.campo_hierarquico_2;
  const c3 = produto?.campo_hierarquico_3;
  const nome = produto?.nome;
  for (const raw of [c3, c2, produto?.marca]) {
    const t = String(raw ?? '').trim();
    if (t && isMarcaTinta(t)) return t;
  }
  const n = normKey(nome);
  for (const m of MARCAS_TINTA) {
    if (n.includes(m)) return m;
  }
  return '';
}

function extractCorFromNome(nome, marca, formato) {
  const dash = String(nome).match(/\s[-–—]\s+(.+)$/);
  if (dash) return dash[1].trim();

  let tail = String(nome ?? '').trim();
  if (formato) {
    const escaped = formato.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    tail = tail.replace(new RegExp(`\\(\\s*${escaped}\\s*\\)`, 'gi'), ' ');
    tail = tail.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), ' ');
  }

  const mk = normKey(marca);
  if (mk) {
    const idx = normKey(tail).lastIndexOf(mk);
    if (idx >= 0) {
      const cor = tail.slice(idx + marca.length).replace(/^[\s#\-–—]+/, '').trim();
      if (cor && !looksLikeFormatoTinta(cor)) return cor;
    }
  }

  const afterParen = String(nome).match(/\)\s+(.+)$/);
  if (afterParen) {
    const cand = afterParen[1].trim();
    if (isCorTinta(cand)) return cand;
    return cand;
  }

  const words = tail.split(/\s+/).filter(Boolean);
  for (let i = words.length - 1; i >= 0; i -= 1) {
    if (isCorTinta(words[i])) return words[i];
  }
  return '';
}

function buildProdutoCompraFromNome(nome, marca) {
  let head = String(nome ?? '').trim();
  const paren = head.indexOf('(');
  if (paren > 0) head = head.slice(0, paren).trim();
  head = head.replace(/\s[-–—]\s+.+$/, '').trim();

  const idxTinta = head.search(/\bTINTA\b/i);
  if (idxTinta >= 0) {
    head = head.slice(idxTinta).trim();
  } else if (/P\/\s*PISO/i.test(head)) {
    head = `TINTA ${head}`.replace(/\s+/g, ' ').trim();
  }

  if (marca && !normKey(head).includes(normKey(marca))) {
    head = `${head} ${marca}`.trim();
  }
  return head;
}

function mergeMarcaIntoComp1(c1, marca) {
  let out = String(c1 ?? '').trim();
  if (!out) return out;
  if (marca && !normKey(out).includes(normKey(marca))) {
    out = `${out} ${marca}`.trim();
  }
  return out;
}

function stripMarcaFromSlot(value, marca) {
  if (!value || !marca) return value;
  if (normKey(value) === normKey(marca)) return '';
  return value;
}

/**
 * @returns {{ h1: string, h2: string, h3: string } | null}
 */
export function resolveTintaSkuLayersForPath(produto) {
  if (!isTintaCatalogProduto(produto)) return null;

  let c1 = String(produto?.campo_hierarquico_1 ?? '').trim();
  let c2 = String(produto?.campo_hierarquico_2 ?? '').trim();
  let c3 = String(produto?.campo_hierarquico_3 ?? '').trim();
  const nome = String(produto?.nome ?? '').trim();
  const marca = detectMarcaFromProduto(produto);

  const inverted =
    isCorTinta(c1)
    || (isMarcaTinta(c2) && !normKey(c1).startsWith('TINTA'))
    || normKey(c3) === 'TINTA'
    || (isCorTinta(c1) && normKey(c3).includes('TINTA'))
    || (isMarcaTinta(c2) && isCorTinta(c1));

  if (inverted) {
    const cor =
      (isCorTinta(c1) && c1)
      || (isCorTinta(c3) && c3)
      || extractCorFromNome(nome, marca, extractFormatoFromNome(nome));
    const pcFromNome = buildProdutoCompraFromNome(nome, marca);
    c1 =
      pcFromNome
      || (normKey(c3).includes('TINTA') ? c3 : '')
      || buildProdutoCompraFromNome(`${c3} ${nome}`, marca);
    c2 =
      (looksLikeFormatoTinta(c2) && c2)
      || (looksLikeFormatoTinta(c3) && c3)
      || extractFormatoFromNome(nome);
    c3 = cor;
  } else {
    if (!normKey(c1).startsWith('TINTA')) {
      c1 = buildProdutoCompraFromNome(nome, marca) || c1;
    } else {
      c1 = mergeMarcaIntoComp1(c1, marca);
    }
    c2 = stripMarcaFromSlot(c2, marca);
    c3 = stripMarcaFromSlot(c3, marca);
    if (!looksLikeFormatoTinta(c2)) {
      const fmt = extractFormatoFromNome(nome);
      if (fmt) c2 = fmt;
    }
    if (!c3 || isMarcaTinta(c3)) {
      const cor = extractCorFromNome(nome, marca, c2);
      if (cor) c3 = cor;
    }
  }

  return {
    h1: layerLabel(c1),
    h2: layerLabel(c2),
    h3: layerLabel(c3),
  };
}