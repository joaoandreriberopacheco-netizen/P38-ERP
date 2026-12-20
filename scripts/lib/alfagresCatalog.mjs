/**
 * Catálogo público Alfagrês — HTML (WordPress, sem Store API exposta).
 * https://www.alfagres.com.br/produtos/
 */
import { normFmt } from './formigresCatalog.mjs';

export const ALFAGRES_SITE = 'https://www.alfagres.com.br';
export const UA = 'P38-ERP-catalogo/1.0';

function decodeHtml(s = '') {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&times;/g, '×')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8211;/g, '–')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html = '') {
  return decodeHtml(html.replace(/<[^>]+>/g, ' '));
}

export function alfagresProdutoUrl(slug) {
  const s = String(slug || '').trim();
  return s ? `${ALFAGRES_SITE}/produto/${s}/` : '';
}

/** Slugs únicos em páginas /produtos/ e /produtos/page/N/ */
export function parseAlfagresSlugsFromListHtml(html = '') {
  const slugs = new Set();
  const re = /href="(?:https?:\/\/(?:www\.)?alfagres\.com\.br)?\/produto\/([a-z0-9-]+)\/?"/gi;
  let m;
  while ((m = re.exec(html))) {
    const slug = m[1].toLowerCase();
    if (slug && slug !== 'produto') slugs.add(slug);
  }
  return [...slugs].sort();
}

export function parseAlfagresMaxListPage(html = '') {
  let max = 1;
  const re = /href="(?:https?:\/\/(?:www\.)?alfagres\.com\.br)?\/produtos\/page\/(\d+)\//gi;
  let m;
  while ((m = re.exec(html))) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

function parseMetaAfterLabel(html, label) {
  const re = new RegExp(
    `<p[^>]*>\\s*${label}\\s*:?\\s*([^<]*)</p>`,
    'i',
  );
  const m = html.match(re);
  return m ? decodeHtml(m[1]) : '';
}

function parseFormato(html = '') {
  const meta = html.match(/<p class="single-meta">Formato:\s*<a[^>]*>([^<]+)<\/a>/i);
  if (meta) return decodeHtml(meta[1]);
  return parseMetaAfterLabel(html, 'Formato');
}

/** Extrai número da face no nome do ficheiro (`Belmont-F3-…` ou `Angelin-Almond-F2-1-…`). */
export function parseAlfagresFaceIndexFromUrl(url = '') {
  const file = String(url).split('/').pop() || '';
  const m = file.match(/-F(\d+)(?:-(\d+))?/i);
  if (!m) return null;
  return { face: Number(m[1]), sub: m[2] ? Number(m[2]) : null };
}

function bestBigUrl(url = '') {
  const file = url.split('/').pop() || '';
  if (!/-\d+x\d+\./.test(file)) return url;
  return url.replace(/-\d+x\d+(\.\w+)$/i, '$1');
}

/**
 * Galeria do produto (coluna esquerda):
 * - **Faces** F1…Fn em faixas panorâmicas (`gallery-link` + fancybox)
 * - **Hero** `.target-image` (miniatura activa; muda ao clicar na grelha)
 * - **Paginação** tilesgallery (miniaturas) + fancybox (lightbox) no site
 */
export function parseAlfagresGaleriaFaces(html = '') {
  const thumbs = [];
  const re = /<a class="gallery-link"[^>]*data-target="([^"]+)"[^>]*data-big="([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    const thumb = m[1];
    const big = m[2] || bestBigUrl(thumb);
    const idx = parseAlfagresFaceIndexFromUrl(big || thumb);
    thumbs.push({
      ordem_galeria: thumbs.length + 1,
      face: idx?.face ?? null,
      sub: idx?.sub ?? null,
      thumb,
      big,
    });
  }
  const heroThumb = html.match(/<img class="target-image" src="([^"]+)"/i)?.[1] || '';
  const heroBig =
    html.match(/<a class="fancybox big-image"[^>]*href="([^"]+)"/i)?.[1] ||
    thumbs.find((t) => t.thumb === heroThumb)?.big ||
    thumbs[0]?.big ||
    '';
  const fancyboxSlides = [];
  const fRe =
    /<a class="fancybox(?: text-hide| big-image)?"[^>]*href="(https:\/\/www\.alfagres\.com\.br\/wp-content\/uploads\/[^"]+)"/gi;
  while ((m = fRe.exec(html))) {
    const url = m[1];
    if (!fancyboxSlides.includes(url)) fancyboxSlides.push(url);
  }
  const byFace = thumbs
    .filter((t) => t.face != null)
    .sort((a, b) => a.face - b.face || (a.sub || 0) - (b.sub || 0));
  const face1 = byFace.find((t) => t.face === 1) || byFace[0];
  return {
    hero_thumb: heroThumb,
    hero_big: heroBig,
    faces: thumbs,
    faces_count_html: thumbs.length,
    fancybox_slides: fancyboxSlides,
    peca_big: face1?.big || heroBig,
    peca_thumb: face1?.thumb || heroThumb,
  };
}

/** Bloco **showcase** (abaixo): fotos de ambiente e aplicações decorativas. */
export function parseAlfagresShowcaseImagens(html = '') {
  const block =
    html.match(/<div class="row wrapper showcase">([\s\S]*?)<\/div><!-- \.row -->/i)?.[1] || '';
  const urls = [];
  const imgRe = /src="(https:\/\/www\.alfagres\.com\.br\/wp-content\/uploads\/[^"]+\.(?:jpg|jpeg|png|webp))"/gi;
  let m;
  while ((m = imgRe.exec(block))) {
    if (!urls.includes(m[1])) urls.push(m[1]);
  }
  return urls.map((url) => {
    const low = url.toLowerCase();
    let tipo = 'showcase';
    if (/ambiente/i.test(low)) tipo = 'ambiente';
    else if (/transpasse|escama|espinha/i.test(low)) tipo = 'aplicacao';
    return { url, tipo };
  });
}

function parseNumeroFaces(html = '') {
  const n = parseMetaAfterLabel(html, 'Número de Faces').match(/(\d+)/);
  return n ? Number(n[1]) : null;
}

/** Paginação do texto técnico (plugin cee-enhanced-content). */
export function parseAlfagresSpecPaginacao(html = '') {
  const hasNav = /class="cee-content-nav"/.test(html);
  const pages = (html.match(/class="cee-enhanced-content"/g) || []).length;
  return { spec_paginado: hasNav, spec_blocos: Math.max(pages, 1) };
}

export function buildAlfagresImages(html = '') {
  const galeria = parseAlfagresGaleriaFaces(html);
  const showcase = parseAlfagresShowcaseImagens(html);
  const images = [];
  const seen = new Set();
  const push = (url, tipo, extra = {}) => {
    const u = String(url || '').trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    images.push({ url: u, image: u, tipo, ...extra });
  };
  push(galeria.peca_big, 'principal', { face: 1 });
  for (const f of galeria.faces) {
    push(f.big, 'face', { face: f.face, sub: f.sub, ordem_galeria: f.ordem_galeria });
  }
  for (const s of showcase) {
    push(s.url, s.tipo);
  }
  const ambiente =
    showcase.find((s) => s.tipo === 'ambiente') ||
    showcase.find((s) => s.tipo === 'showcase') ||
    null;
  return {
    galeria,
    showcase,
    images,
    imagem_url: galeria.peca_big || galeria.hero_big,
    imagem_amb_url: ambiente?.url || '',
    numero_faces_declarado: parseNumeroFaces(html),
  };
}

function parseTitle(html = '') {
  const h1 = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  if (h1) return decodeHtml(h1[1]);
  const og = html.match(/<meta property="og:title" content="([^"]+)"/i);
  if (og) return decodeHtml(og[1].replace(/\s*\|\s*Alfagrês.*$/i, ''));
  return '';
}

function parseLinhaSlug(html = '') {
  const link = html.match(/href="https?:\/\/[^"]*\/linha\/([a-z0-9-]+)\//i);
  return link ? link[1] : '';
}

export function normalizeAlfagresProduct(html, slug, url) {
  const titulo = parseTitle(html) || slug;
  const formatoRaw = parseFormato(html);
  const formato = normFmt(formatoRaw) || formatoRaw.replace(/\s*cm\s*/gi, '').replace(/\s*x\s*/gi, 'x') || '';
  const acabamento = parseMetaAfterLabel(html, 'Acabamento Superficial') || '';
  const local_uso = parseMetaAfterLabel(html, 'Local de Uso') || '';
  const tipo_uso = parseMetaAfterLabel(html, 'Tipo') || '';
  const ambiente_local = parseMetaAfterLabel(html, 'Ambiente') || '';
  const ambientes = ambiente_local || tipo_uso || '';
  const media = buildAlfagresImages(html);
  const specPag = parseAlfagresSpecPaginacao(html);
  const id = formato ? `${slug}:${formato}` : slug;
  return {
    id,
    titulo: formato ? `${titulo} · ${formato.replace(/x/g, '×')}` : titulo,
    nome_modelo: titulo,
    slug,
    formato,
    tipologia: acabamento,
    superficie: acabamento ? acabamento.toUpperCase() : '',
    acabamento,
    categoria: 'Cerâmica',
    material_portal: 'ceramica',
    local_uso,
    pei_uso: local_uso,
    tipo_uso,
    ambiente_local,
    ambientes,
    linha_slug: parseLinhaSlug(html),
    imagem_url: media.imagem_url,
    imagem_amb_url: media.imagem_amb_url,
    numero_faces: media.numero_faces_declarado,
    galeria_faces: media.galeria.faces,
    galeria_hero: { thumb: media.galeria.hero_thumb, big: media.galeria.hero_big },
    showcase_imagens: media.showcase,
    spec_paginacao: specPag,
    produto_url: url || alfagresProdutoUrl(slug),
    marca_nome: 'Alfagrês',
    referencia: '',
    images: media.images,
  };
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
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

export async function fetchAllAlfagresSlugs({ maxPages = 0 } = {}) {
  const first = await fetchHtml(`${ALFAGRES_SITE}/produtos/`);
  const lastPage = maxPages > 0 ? Math.min(maxPages, parseAlfagresMaxListPage(first)) : parseAlfagresMaxListPage(first);
  const slugs = new Set(parseAlfagresSlugsFromListHtml(first));
  for (let p = 2; p <= lastPage; p += 1) {
    const html = await fetchHtml(`${ALFAGRES_SITE}/produtos/page/${p}/`);
    for (const s of parseAlfagresSlugsFromListHtml(html)) slugs.add(s);
  }
  return [...slugs].sort();
}

export function extractImagensFromAlfagres(prod) {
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
  const faces = [];
  for (const img of prod?.images || []) {
    const tipo = String(img.tipo || 'principal').toLowerCase();
    const url = img.url || img.image;
    if (tipo === 'principal' || tipo === 'face') faces.push(url);
    else if (tipo === 'ambiente') ambientes.push(url);
    else principal.push(url);
  }
  if (prod?.galeria_hero?.big) faces.unshift(prod.galeria_hero.big);
  if (prod?.imagem_url) faces.push(prod.imagem_url);
  const peca = [...new Set(faces.filter(Boolean))];
  if (peca[0]) push(peca[0], 'principal');
  for (const u of peca.slice(1)) push(u, 'face');
  if (prod?.imagem_amb_url) ambientes.push(prod.imagem_amb_url);
  for (const s of prod?.showcase_imagens || []) {
    if (s?.url && /ambiente/i.test(s.url + (s.tipo || ''))) ambientes.push(s.url);
  }
  for (const u of [...new Set(ambientes.filter(Boolean))]) push(u, 'ambiente');
  for (const u of principal) push(u, 'detalhe');
  return out;
}

export function alfagresCatalogCardImageUrl(prod = {}) {
  const imgs = extractImagensFromAlfagres(prod);
  const peca = imgs.find((i) => i.tipo === 'principal');
  return peca?.url || prod?.imagem_url || '';
}

export async function fetchAllAlfagresProdutos({ onProgress, limit = 0, maxListPages = 0 } = {}) {
  let slugs = await fetchAllAlfagresSlugs({ maxPages: maxListPages });
  if (limit > 0) slugs = slugs.slice(0, limit);
  const produtos = [];
  let done = 0;
  await mapPool(
    slugs,
    async (slug) => {
      const url = alfagresProdutoUrl(slug);
      try {
        const html = await fetchHtml(url);
        produtos.push(normalizeAlfagresProduct(html, slug, url));
      } catch (err) {
        process.stderr.write(`  aviso ${slug}: ${err.message}\n`);
      }
      done += 1;
      if (onProgress) onProgress(done, slugs.length);
    },
    8,
  );
  return produtos;
}