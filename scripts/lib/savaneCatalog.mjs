/**
 * API Savane (savane.com.br) — Product/ProductController.
 * Portfolio white-label P38.
 */
import { normFmt, stripAccents } from './formigresCatalog.mjs';

export const SAVANE_BASE = 'https://www.savane.com.br';
export const SAVANE_IMAGE_BASE = `${SAVANE_BASE}/public/images/products`;
/** Fotos de ambiente (botão AMBIENTE no site) — pasta separada das faces f1…fN. */
export const SAVANE_AMBIENT_IMAGE_BASE = `${SAVANE_IMAGE_BASE}/ambients`;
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

export function savaneAmbientImageUrl(file) {
  if (!file) return '';
  if (String(file).startsWith('http')) return file;
  return `${SAVANE_AMBIENT_IMAGE_BASE}/${file}`;
}

/** Mesma regra da vitrine / lightbox — URL aponta para pasta ou nome de ambiente. */
export function savaneUrlLooksAmbiente(url = '') {
  const u = String(url || '').toLowerCase();
  if (!u) return false;
  return (
    u.includes('/ambients/') ||
    u.includes('/ambient/') ||
    u.includes('imgamb') ||
    u.includes('-amb.') ||
    u.includes('ambiente')
  );
}

function savaneNormTokens(str = '') {
  return stripAccents(String(str || '').toLowerCase())
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Placeholder / genérico — mostra “branco” ou 404 no catálogo. */
export function savaneAmbienteUrlRejected(url = '') {
  const u = String(url || '').toLowerCase();
  if (!u) return true;
  if (u.includes('no-image')) return true;
  if (/\/ambients\/1-[a-f0-9]{6,}\.png(?:\?|$)/i.test(u)) return true;
  return false;
}

export function savaneAmbienteNameTokens(prod = {}) {
  const raw = savaneNormTokens(
    prod.titulo || prod.catalogo_nome_modelo || prod.descricao || prod.nome || '',
  );
  const stop = new Set([
    'retificada',
    'bold',
    'extra',
    'acetinado',
    'brilhante',
    'polida',
    'mate',
    'externo',
    'relevo',
    'semi',
    'gres',
    'porcelanato',
  ]);
  return raw.split(/\s+/).filter((w) => w.length >= 4 && !stop.has(w));
}

function savanePrincipalImageHash(prod = {}) {
  const u = String(prod.imagem_url || prod.images?.[0]?.url || '').toLowerCase();
  const m = u.match(/([a-f0-9]{32})_original/);
  return m ? m[1] : '';
}

/** Pontua URL de ambiente vs nome do produto (maior = melhor). */
export function savaneScoreAmbienteUrlForProd(prod, url) {
  if (savaneAmbienteUrlRejected(url)) return -1e9;
  const u = savaneNormTokens(url).replace(/\s+/g, '');
  let score = savaneUrlLooksAmbiente(url) ? 36 : 8;
  const hash = savanePrincipalImageHash(prod);
  if (hash && u.includes(hash)) score += 220;
  for (const t of savaneAmbienteNameTokens(prod)) {
    if (u.includes(t)) score += 110;
    else if (t.startsWith('terrazz') && u.includes('terrazz')) score += 75;
    else if (t.startsWith('calacatt') && u.includes('calacat')) score += 75;
  }
  const name = savaneNormTokens(prod.titulo || prod.catalogo_nome_modelo || prod.descricao || '');
  const conflicts = [
    ['grigio', 'grafite'],
    ['grigio', 'grafito'],
    ['bianco', 'grafite'],
    ['amazon', 'wood'],
    ['amazon', 'taupe'],
    ['travertino', 'anticato'],
    ['travertino', 'vaticano'],
    ['corten', 'oxyde'],
  ];
  for (const [a, b] of conflicts) {
    if (name.includes(a) && u.includes(b)) score -= 900;
    if (name.includes(b) && u.includes(a)) score -= 900;
  }
  return score;
}

export function savanePickBestAmbienteUrl(prod, urls) {
  const list = [...new Set((urls || []).map((u) => String(u || '').trim()).filter(Boolean))];
  if (!list.length) return '';
  let best = '';
  let bestSc = -Infinity;
  for (const u of list) {
    const sc = savaneScoreAmbienteUrlForProd(prod, u);
    if (sc > bestSc) {
      bestSc = sc;
      best = u;
    }
  }
  if (bestSc < 20) return '';
  return best;
}

/** Recoloca ou remove ambiente após extrair galeria (corrige API errada). */
export function repairSavaneCatalogImagens(prod, imagens) {
  const list = (imagens || []).filter((i) => i && i.tipo !== 'ambiente');
  const ambCandidates = [
    ...(imagens || []).filter((i) => i?.tipo === 'ambiente').map((i) => i.url),
    ...(prod?.ambients || []).map((a) => a.url || savaneAmbientImageUrl(a.image || a.image_thumb)),
    prod?.imagem_amb_url,
  ];
  for (const img of prod?.images || []) {
    const url = img.url || savaneImageUrl(img.image || img.thumb || img.image_thumb);
    if (url && savaneUrlLooksAmbiente(url)) ambCandidates.push(url);
  }
  const best = savanePickBestAmbienteUrl(prod, ambCandidates);
  if (!best) return list;
  const principalIdx = list.findIndex((i) => i.tipo === 'principal');
  const insertAt = principalIdx >= 0 ? principalIdx + 1 : 0;
  list.splice(insertAt, 0, { url: best, tipo: 'ambiente' });
  return list;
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
    imagem_amb_url: savaneAmbientImageUrl(
      raw.ambients?.[0]?.image || raw.ambients?.[0]?.image_thumb || '',
    ),
    produto_url: savaneProdutoPageUrl(raw),
    images: (raw.images || []).map((i) => ({
      image: i.image,
      thumb: i.image_thumb,
      url: savaneImageUrl(i.image || i.image_thumb),
    })),
    ambients: (raw.ambients || []).map((a) => ({
      image: a.image,
      image_thumb: a.image_thumb,
      url: savaneAmbientImageUrl(a.image || a.image_thumb),
    })),
    marca_nome: 'Savane',
    referencia: String(raw.sku || raw.id),
  };
}

export function extractImagensFromSavane(prod) {
  const out = [];
  const seen = new Set();
  const push = (url, tipo) => {
    const u = String(url || '').trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({ url: u, tipo });
  };

  const faceUrls = [];
  const ambientFromImages = [];
  for (const img of prod?.images || []) {
    const url = img.url || savaneImageUrl(img.image || img.thumb || img.image_thumb);
    if (!url) continue;
    if (savaneUrlLooksAmbiente(url) || String(img.tipo || '').toLowerCase() === 'ambiente') {
      const u = String(url).trim();
      if (u && !ambientFromImages.includes(u)) ambientFromImages.push(u);
    } else {
      faceUrls.push(url);
    }
  }
  if (!faceUrls.length && prod?.imagem_url && !savaneUrlLooksAmbiente(prod.imagem_url)) {
    faceUrls.push(prod.imagem_url);
  }

  if (faceUrls[0]) push(faceUrls[0], 'principal');

  const ambCandidates = [];
  for (const a of prod?.ambients || []) {
    ambCandidates.push(a.url || savaneAmbientImageUrl(a.image || a.image_thumb));
  }
  ambCandidates.push(...ambientFromImages);
  if (prod?.imagem_amb_url) ambCandidates.push(prod.imagem_amb_url);
  const bestAmb = savanePickBestAmbienteUrl(prod, ambCandidates);
  if (bestAmb) push(bestAmb, 'ambiente');

  for (let i = 1; i < faceUrls.length; i += 1) {
    push(faceUrls[i], 'detalhe');
  }
  return out;
}

/** Ficha individual (quando a listagem não traz ambients[]). */
export async function fetchProdutoDetail(id, session) {
  const sess = session || (await bootstrapSession());
  return postController(sess.token, sess.cookies, 'show', { id: String(id) });
}

/**
 * Preenche ambients[] a partir de ProductController/show para produtos só com faces.
 * @returns {{ produtos: ReturnType<normalizeProduto>[], filled: number }}
 */
export async function enrichSavaneProdutosAmbients(produtos, { onProgress } = {}) {
  const session = await bootstrapSession();
  const out = [];
  let filled = 0;
  let done = 0;
  for (const p of produtos || []) {
    let next = p;
    const hasAmb =
      (Array.isArray(p?.ambients) && p.ambients.some((a) => a?.image || a?.url)) ||
      (p?.imagem_amb_url && savaneUrlLooksAmbiente(p.imagem_amb_url));
    if (!hasAmb && p?.id) {
      try {
        const raw = await fetchProdutoDetail(p.id, session);
        const norm = normalizeProduto(raw);
        if (
          norm &&
          ((norm.ambients?.length && norm.ambients.some((a) => a.url)) || norm.imagem_amb_url)
        ) {
          next = { ...p, ambients: norm.ambients, imagem_amb_url: norm.imagem_amb_url };
          filled += 1;
        }
      } catch {
        /* mantém produto da listagem */
      }
    }
    out.push(next);
    done += 1;
    if (onProgress) onProgress(done, produtos.length);
  }
  return { produtos: out, filled };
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