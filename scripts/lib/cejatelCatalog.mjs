/**
 * Catálogo Cejatel — WooCommerce Store API (site público).
 */
const STORE_API = 'https://www.cejatel.com.br/wp-json/wc/store/v1/products';

export const CEJATEL_SITE = 'https://www.cejatel.com.br';

function decodeHtml(s = '') {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&times;/g, '×')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function slugFacet(s = '') {
  return decodeHtml(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function attrTerms(product, name) {
  const key = String(name || '').toLowerCase();
  const a = (product.attributes || []).find((x) => String(x.name || '').toLowerCase() === key);
  const terms = a?.terms || [];
  const out = terms.map((t) => decodeHtml(t.name || t)).filter(Boolean);
  if (!out.length && a?.value) out.push(decodeHtml(a.value));
  return out;
}

function parseNumPt(raw = '') {
  const m = String(raw).replace(/\s/g, '').match(/([\d.,]+)/);
  if (!m) return null;
  const n = m[1].includes(',') && !m[1].includes('.') ? m[1].replace(',', '.') : m[1].replace(/,/g, '');
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}

function formatoFromTitle(name = '') {
  const m = decodeHtml(name).match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)/i);
  if (!m) return '';
  return `${m[1].replace(',', '.')}x${m[2].replace(',', '.')}`.toLowerCase();
}

function mapLinhaTipo(acabamentoAttr = '') {
  const a = String(acabamentoAttr || '').toLowerCase();
  if (a.includes('retif')) return 'RETIFICADO';
  if (a.includes('bold')) return 'BOLD';
  return acabamentoAttr ? acabamentoAttr.toUpperCase() : '';
}

function mapSuperficie(superficie = '') {
  const s = String(superficie || '').trim().toUpperCase();
  if (!s) return '';
  if (s.includes('POLID')) return 'POLIDO';
  if (s.includes('BRILH')) return 'BRILHANTE';
  if (s.includes('ACETIN')) return 'ACETINADO';
  if (s.includes('ANTID')) return 'GRANILHADO';
  if (s.includes('ESMALT')) return 'ESMALTADO';
  return s;
}

function pickImages(images = []) {
  const urls = images.map((im) => im?.src || '').filter(Boolean);
  const imagem_url = urls.find((u) => !/ambiente/i.test(u)) || urls[0] || '';
  const imagem_amb_url = urls.find((u) => /ambiente/i.test(u)) || '';
  return { urls, imagem_url, imagem_amb_url };
}

export function normalizeCejatelProduct(raw) {
  if (!raw?.id) return null;
  const titulo = decodeHtml(raw.name || '');
  const formatoRaw = attrTerms(raw, 'Formato')[0] || formatoFromTitle(titulo);
  const formato = formatoRaw.replace(/\s*-\s*sacras/i, '').trim();
  const uso = attrTerms(raw, 'Classificação de Uso')[0] || '';
  const superficieRaw = attrTerms(raw, 'Superfícies')[0] || '';
  const acabamentoAttr = attrTerms(raw, 'Acabamento')[0] || '';
  const m2Caixa = parseNumPt(attrTerms(raw, 'm² por caixa')[0] || '');
  const pecasCaixa = parseNumPt(attrTerms(raw, 'Peças por Caixa')[0] || '');
  const { urls, imagem_url, imagem_amb_url } = pickImages(raw.images || []);
  const cat = (raw.categories || []).map((c) => slugFacet(c.name)).filter(Boolean)[0] || 'Cejatel';
  const marca_nome = cat;

  return {
    id: String(raw.id),
    titulo,
    codigo: raw.sku || '',
    slug: raw.slug || '',
    formato,
    acabamento: mapSuperficie(superficieRaw),
    acabamento_info: superficieRaw,
    tipo: mapLinhaTipo(acabamentoAttr),
    referencia: raw.sku || String(raw.id),
    local_uso: String(uso).trim().toUpperCase(),
    marca_nome,
    categoria: marca_nome,
    m2_por_caixa: m2Caixa,
    pecas_por_caixa: pecasCaixa,
    imagem_url,
    imagem_amb_url,
    images: urls,
    produto_url: raw.permalink || `${CEJATEL_SITE}/produto/${raw.slug || raw.id}/`,
    busca_tokens: titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, ' ')
      .split(' ')
      .filter((t) => t.length >= 2),
  };
}

export async function fetchAllCejatelProdutos(opts = {}) {
  const all = [];
  let page = 1;
  const onProgress = opts.onProgress || (() => {});
  while (true) {
    const r = await fetch(`${STORE_API}?per_page=100&page=${page}`);
    if (!r.ok) throw new Error(`Cejatel API ${r.status}`);
    const total = Number(r.headers.get('x-wp-total') || 0);
    const batch = await r.json();
    if (!Array.isArray(batch) || !batch.length) break;
    all.push(...batch);
    onProgress(all.length, total || all.length);
    if (total && all.length >= total) break;
    page += 1;
  }
  return all;
}

export function extractImagensFromCejatel(prod) {
  if (!prod) return [];
  const urls = prod.images?.length ? prod.images : [prod.imagem_url, prod.imagem_amb_url].filter(Boolean);
  if (!urls.length) return [];
  return urls.map((src, i) => ({
    url: src,
    tipo: /ambiente/i.test(src) ? 'ambiente' : i === 0 ? 'principal' : 'face',
  }));
}

export function cejatelProdutoPageUrl(prod) {
  return prod?.produto_url || `${CEJATEL_SITE}/produtos/`;
}