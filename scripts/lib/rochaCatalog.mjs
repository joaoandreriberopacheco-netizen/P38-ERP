/**
 * Catálogo público Portal Grupo Rocha — snapshot para B2B P38.
 */
import { normFmt } from './formigresCatalog.mjs';
import {
  fetchRochaProductPage,
  isRochaProductHtmlValid,
  parseRochaCMapFromProdutosHtml,
  parseRochaEmbalagemFromHtml,
  parseRochaLuFromHtml,
  parseRochaMaterialFromProductHtml,
  parseRochaLinhaFromHtml,
  pickRochaImagesStructured,
  parseRochaTexturasPorFormato,
  parseRochaTipologiaFromHtml,
  pickRochaImagesFromHtml,
  rochaProductUrl,
  rochaTitleFromHtml,
  ROCHA_PORTAL_BASE,
} from './rochaPortalPagina.mjs';

export { ROCHA_PORTAL_BASE };
export const UA = 'P38-ERP-catalogo/1.0';

export function rochaProdutoPageUrl(prod) {
  const u = String(prod?.produto_url || '').trim();
  if (u) return u.split('#')[0];
  const slug = String(prod?.slug || '').trim();
  return slug ? `${ROCHA_PORTAL_BASE}/produtos/${slug}` : '';
}

function inferMaterialFallback(titulo = '', slug = '') {
  const u = `${titulo} ${slug}`.toUpperCase();
  if (/PORCELANATO|ROCHAMAXX HD|GRAN-(COTTON|CALACATA|ITÁLIA)/.test(u)) return 'porcelanato';
  return 'ceramica';
}

function texturaSuperficie(textura = '', tipologiaGeral = '') {
  const t = String(textura || tipologiaGeral || '').trim();
  return t ? t.toUpperCase() : '';
}

export function expandRochaHtmlToProdutos(html, slug, url) {
  const title = rochaTitleFromHtml(html) || slug;
  const material_portal =
    parseRochaMaterialFromProductHtml(html, slug) || inferMaterialFallback(title, slug);
  const tipologiaGeral = parseRochaTipologiaFromHtml(html);
  const byFmt = parseRochaTexturasPorFormato(html);
  const emb = parseRochaEmbalagemFromHtml(html);
  const lu = parseRochaLuFromHtml(html);
  const local_uso = lu.codigo ? `${lu.codigo} — ${lu.texto}` : lu.texto;
  const linhaPortal = parseRochaLinhaFromHtml(html, slug);
  const { structured, imagem_url, imagem_amb_url } = pickRochaImagesStructured(html, slug);
  const images = structured.map((row) => ({
    image: row.url,
    thumb: row.url,
    url: row.url,
    tipo: row.tipo,
  }));

  const variants =
    byFmt.size > 0
      ? [...byFmt.entries()]
      : [['', tipologiaGeral || '']];

  return variants.map(([formatoRaw, textura]) => {
    const formato = normFmt(formatoRaw) || formatoRaw || '';
    const id = formato ? `${slug}:${formato}` : slug;
    const tituloBase = title;
    const titulo = formato
      ? `${tituloBase} · ${formato.replace(/x/g, '×')}`
      : tituloBase;
    const superficie = texturaSuperficie(textura, tipologiaGeral);
    return {
      id,
      titulo,
      slug,
      formato,
      tipologia: textura || tipologiaGeral,
      superficie,
      acabamento: superficie,
      categoria: material_portal === 'porcelanato' ? 'Porcelanato' : 'Cerâmica',
      material_portal,
      retificada_hint: /\bRT\b|RETIFICAD|PORCELANATO|HD\b/i.test(`${tituloBase} ${formato}`),
      local_uso,
      m2_caixa: emb.m2_caixa,
      cx_pallet: emb.cx_pallet,
      m2_pallet: emb.m2_pallet,
      kg_caixa: emb.kg_caixa,
      kg_pallet: emb.kg_pallet,
      imagem_url,
      imagem_amb_url,
      linha_label: linhaPortal.label,
      linha_colecao: linhaPortal.slug,
      produto_url: url,
      images,
      marca_nome: 'Grupo Rocha',
      referencia: id,
    };
  });
}

export function extractImagensFromRocha(prod) {
  const out = [];
  const seen = new Set();
  const push = (url, tipo) => {
    const u = String(url || '').trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({ url: u, tipo });
  };
  let ambUrl = '';
  const faces = [];
  const detalhes = [];
  for (const img of prod?.images || []) {
    const tipo = String(img.tipo || 'principal').toLowerCase();
    const url = img.url || img.image;
    if (tipo === 'ambiente') ambUrl = url;
    else if (tipo === 'principal') faces.push(url);
    else detalhes.push(url);
  }
  if (!ambUrl && prod?.imagem_amb_url) ambUrl = prod.imagem_amb_url;
  if (ambUrl) push(ambUrl, 'ambiente');
  if (faces[0]) push(faces[0], 'principal');
  else if (prod?.imagem_url) push(prod.imagem_url, 'principal');
  for (const u of detalhes) push(u, 'detalhe');
  if (out.length <= 1) {
    for (const img of prod?.images || []) {
      const u = img.url || img.image;
      if (u) push(u, img.tipo || 'detalhe');
    }
  }
  return out;
}

async function mapPool(list, fn, concurrency = 6) {
  const results = new Array(list.length);
  let idx = 0;
  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      results[i] = await fn(list[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, list.length || 1) }, worker));
  return results;
}

async function fetchIndexHtml() {
  const res = await fetch(`${ROCHA_PORTAL_BASE}/produtos`, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  if (!res.ok) throw new Error(`Rocha /produtos: HTTP ${res.status}`);
  return res.text();
}

async function curlGetRocha(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  return res.text();
}

export async function fetchAllProdutos({ onProgress, limit } = {}) {
  const indexHtml = await fetchIndexHtml();
  const cMap = parseRochaCMapFromProdutosHtml(indexHtml);
  let slugs = [...cMap.keys()].sort();
  if (limit > 0) slugs = slugs.slice(0, limit);

  const produtos = [];
  let done = 0;
  await mapPool(
    slugs,
    async (slug) => {
      const { html, url } = await fetchRochaProductPage(slug, cMap, curlGetRocha);
      if (!isRochaProductHtmlValid(html)) {
        done += 1;
        if (onProgress) onProgress(done, slugs.length);
        return;
      }
      const rows = expandRochaHtmlToProdutos(html, slug, url || rochaProductUrl(slug, cMap));
      produtos.push(...rows);
      done += 1;
      if (onProgress) onProgress(done, slugs.length);
    },
    8,
  );

  return produtos;
}