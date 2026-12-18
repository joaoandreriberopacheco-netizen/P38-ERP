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
  parseRochaFormatosFromHtml,
  parseRochaLuListFromHtml,
  formatRochaLocalUsoField,
  rochaPeiUsoFromLuList,
  parseRochaRefFromUrl,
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

function ambienteSortKey(url = '') {
  const file = String(url).split('/').pop() || '';
  if (!/-f\d+-/i.test(file)) return `0:${file}`;
  const n = file.match(/-f(\d+)-/i)?.[1] || '9';
  return `1:${n.padStart(2, '0')}:${file}`;
}

export function expandRochaHtmlToProdutos(html, slug, url) {
  const title = rochaTitleFromHtml(html) || slug;
  const material_portal =
    parseRochaMaterialFromProductHtml(html, slug) || inferMaterialFallback(title, slug);
  const tipologiaGeral = parseRochaTipologiaFromHtml(html);
  const byFmt = parseRochaFormatosFromHtml(html);
  const emb = parseRochaEmbalagemFromHtml(html);
  const luList = parseRochaLuListFromHtml(html);
  const local_uso = formatRochaLocalUsoField(luList);
  const pei_uso = rochaPeiUsoFromLuList(luList);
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
      nome_modelo: tituloBase,
      slug,
      formato,
      tipologia: textura || tipologiaGeral,
      superficie,
      acabamento: superficie,
      categoria: material_portal === 'porcelanato' ? 'Porcelanato' : 'Cerâmica',
      material_portal,
      retificada_hint: /\bRT\b|RETIFICAD|PORCELANATO|HD\b/i.test(`${tituloBase} ${formato}`),
      local_uso,
      pei_uso,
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
      referencia: parseRochaRefFromUrl(url) || '',
    };
  });
}

/**
 * Galeria catálogo: **peça (f1)** primeiro, depois **ambientes**.
 * O card usa só a peça (`principal`).
 */
export function extractImagensFromRocha(prod) {
  const out = [];
  const seen = new Set();
  const push = (url, tipo) => {
    const u = String(url || '').trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({ url: u, tipo });
  };
  const principal = [];
  const ambientes = [];
  const detalhes = [];
  for (const img of prod?.images || []) {
    const tipo = String(img.tipo || 'principal').toLowerCase();
    const url = img.url || img.image;
    if (tipo === 'principal') principal.push(url);
    else if (tipo === 'ambiente') ambientes.push(url);
    else detalhes.push(url);
  }
  if (prod?.imagem_amb_url) ambientes.push(prod.imagem_amb_url);
  if (principal[0]) push(principal[0], 'principal');
  else if (prod?.imagem_url) push(prod.imagem_url, 'principal');
  [...new Set(ambientes)]
    .sort((a, b) => ambienteSortKey(a).localeCompare(ambienteSortKey(b)))
    .forEach((u) => push(u, 'ambiente'));
  for (const u of detalhes) push(u, 'detalhe');
  return out;
}

/** Capa do card — sempre foto da peça. */
export function rochaCatalogCardImageUrl(prod = {}) {
  const imgs = extractImagensFromRocha(prod);
  const peca = imgs.find((i) => i.tipo === 'principal');
  return peca?.url || prod?.imagem_url || '';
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

// re-export for pagleve / scripts
export { pickRochaImagesFromHtml };