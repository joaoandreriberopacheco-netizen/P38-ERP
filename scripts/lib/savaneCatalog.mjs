/**
 * API Savane (savane.com.br) — Product/ProductController.
 * Portfolio white-label P38.
 */
import { normFmt, stripAccents } from './formigresCatalog.mjs';

export const SAVANE_BASE = 'https://www.savane.com.br';
export const SAVANE_IMAGE_BASE = `${SAVANE_BASE}/public/images/products`;
export const UA = 'P38-ERP-catalogo/1.0';

function parseSetCookie(headers) {
  const raw = headers.getSetCookie ? headers.getSetCookie() : [];
  return raw.map((c) => c.split(';')[0]).join('; ');
}

export async function bootstrapSession() {
  const res = await fetch(`${SAVANE_BASE}/produtos`, { headers: { 'User-Agent': UA } });
  const text = await res.text();
  const token = text.match(/request\.tk="([^"]+)"/)?.[1];
  if (!token) throw new Error('Savane: Transaction-Token não encontrado');
  return { token, cookies: parseSetCookie(res.headers) };
}

async function postController(token, cookies, action, body = {}) {
  const res = await fetch(`${SAVANE_BASE}/transaction/Product/ProductController/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Transaction-Token': token,
      'User-Agent': UA,
      Cookie: cookies,
      Referer: `${SAVANE_BASE}/produtos`,
      Origin: SAVANE_BASE,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!String(json.status || '').startsWith('2')) {
    throw new Error(`Savane ProductController/${action}: ${json.error?.message || json.status}`);
  }
  return json.data;
}

export function savaneImageUrl(file) {
  if (!file) return '';
  if (String(file).startsWith('http')) return file;
  return `${SAVANE_IMAGE_BASE}/${file}`;
}

export function savaneProdutoPageUrl(prod) {
  const slug = String(prod?.slug || '').trim();
  return slug ? `${SAVANE_BASE}/produto/${slug}` : '';
}

function attrValues(attributes, titleRe) {
  return (attributes || [])
    .filter((a) => titleRe.test(String(a.title_attribute || '')))
    .map((a) => String(a.content || '').trim())
    .filter(Boolean);
}

function firstAttr(attributes, titleRe) {
  return attrValues(attributes, titleRe)[0] || '';
}

/** "90X90 POLIDO" → { formato: "90x90", superficie: "POLIDO", retificada: false } */
export function parsePackageFormato(raw = '') {
  const s = String(raw || '').trim().replace(/,/g, '.');
  const m = s.match(/(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)/);
  const fmt = m
    ? normFmt(`${Math.round(parseFloat(m[1]))}x${Math.round(parseFloat(m[2]))}`)
      || `${Math.round(parseFloat(m[1]))}x${Math.round(parseFloat(m[2]))}`.toLowerCase()
    : '';
  const tail = s.replace(/^\d+\s*[xX×]\s*\d+\s*/i, '').trim();
  const superficie = tail.toUpperCase() || '';
  return { formato: fmt, superficie, retificada: /\bRT\b/i.test(s) };
}

export function normalizeProduto(raw) {
  if (!raw?.id) return null;
  const pkg = raw.package || {};
  const parsedFmt = parsePackageFormato(pkg.formato || raw.title || '');
  const categoria = String(raw.categories?.[0]?.title || '').trim();
  const tipologia = firstAttr(raw.attributes, /^Tipologia$/i);
  const acabamentoLinha = firstAttr(raw.attributes, /^Acabamento$/i);
  const localUso = firstAttr(raw.attributes, /Local de Uso/i);
  const img = (raw.images || []).find((i) => i.image) || raw.images?.[0];
  const imagem_url = savaneImageUrl(img?.image || img?.image_thumb);
  const superficie = parsedFmt.superficie
    || String(tipologia || '').toUpperCase()
    || '';

  return {
    id: String(raw.id),
    titulo: String(raw.title || '').trim(),
    slug: String(raw.slug || '').trim(),
    sku: String(raw.sku || '').trim(),
    categoria,
    tipo: categoria,
    formato: parsedFmt.formato,
    superficie,
    tipologia,
    acabamento: superficie.includes('POLID') ? 'POLIDO'
      : superficie.includes('ACETIN') ? 'ACETINADO'
      : superficie.includes('EXTERN') ? 'EXTERNO'
      : superficie.includes('RELEVO') ? 'RELEVO'
      : superficie || tipologia,
    acabamento_info: tipologia,
    acabamento_linha: acabamentoLinha,
    local_uso: localUso,
    retificada_hint: parsedFmt.retificada,
    package: pkg,
    m2_caixa: pkg.m2_caixa != null ? Number(pkg.m2_caixa) : null,
    m2_pallet: pkg.m2_pallet != null ? Number(pkg.m2_pallet) : null,
    pc_caixa: pkg.pc_caixa != null ? Number(pkg.pc_caixa) : null,
    cx_pallet: pkg.cx_pallet != null ? Number(pkg.cx_pallet) : null,
    kg_caixa: pkg.kg_caixa != null ? Number(pkg.kg_caixa) : null,
    kg_pallet: pkg.kg_pallet != null ? Number(pkg.kg_pallet) : null,
    imagem_url,
    produto_url: savaneProdutoPageUrl(raw),
    images: (raw.images || []).map((i) => ({
      image: i.image,
      thumb: i.image_thumb,
      url: savaneImageUrl(i.image || i.image_thumb),
    })),
    marca_nome: 'Savane',
    referencia: String(raw.sku || raw.id),
  };
}

export function extractImagensFromSavane(prod) {
  const urls = [];
  const seen = new Set();
  for (const img of prod?.images || []) {
    const url = img.url || savaneImageUrl(img.image || img.thumb);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
  }
  if (!urls.length && prod?.imagem_url) urls.push(prod.imagem_url);

  const out = [];
  if (urls[0]) out.push({ url: urls[0], tipo: 'principal' });
  if (urls[1]) out.push({ url: urls[1], tipo: 'ambiente' });
  for (let i = 2; i < urls.length; i += 1) out.push({ url: urls[i], tipo: 'detalhe' });
  return out;
}

export async function fetchAllProdutos({ onProgress } = {}) {
  const session = await bootstrapSession();
  const all = [];
  let pag = 1;
  let totalPages = 1;

  while (pag <= totalPages && pag <= 30) {
    const data = await postController(session.token, session.cookies, 'index', {
      status: 1,
      pag,
      prp: 50,
      title: '',
      id_attribute: [],
      id_category: [],
      id_package: [],
    });
    totalPages = Number(data.totalPages) || 1;
    const batch = data.results || [];
    all.push(...batch);
    if (onProgress) onProgress(all.length, data.totalResults || all.length);
    if (!batch.length) break;
    pag += 1;
  }

  return all.map(normalizeProduto).filter(Boolean);
}

export function tokenizeTitulo(titulo) {
  return stripAccents(titulo)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 2);
}