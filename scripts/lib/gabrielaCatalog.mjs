/**
 * Catálogo Gabriella (Gabcer) — WooCommerce Store API + ficha técnica no HTML público.
 */
export const GABCER_SITE = 'https://gabcer.com.br';
const STORE_API = `${GABCER_SITE}/wp-json/wc/store/v1/products`;

function decodeHtml(s = '') {
  return String(s)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&times;/g, '×')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8211;/g, '–')
    .trim();
}

function stripTags(html = '') {
  return decodeHtml(String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

export function parseNumPt(raw = '') {
  const m = String(raw).replace(/\s/g, '').match(/([\d.,]+)/);
  if (!m) return null;
  let n = m[1];
  if (n.includes(',') && !n.includes('.')) n = n.replace(',', '.');
  else n = n.replace(/,/g, '');
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}

export function parseFormatoFromText(text = '') {
  const m = decodeHtml(text).match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?/i);
  if (!m) return '';
  return `${m[1].replace(',', '.')}x${m[2].replace(',', '.')}`.toLowerCase();
}

/** Ex.: "Bios 7.5x30.5cm Revestimento" */
export function parseCategoriaProduto(catName = '') {
  const name = decodeHtml(catName).trim();
  const m = name.match(/^(.+?)\s+(\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?)\s*cm?\s+(Revestimento|Porcelanato)/i);
  if (m) {
    return {
      colecao: m[1].trim(),
      formato: parseFormatoFromText(m[2]),
      categoria: m[3].trim(),
    };
  }
  const m2 = name.match(/^(.+?)\s+(\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?)\s*cm?/i);
  if (m2) {
    return {
      colecao: m2[1].trim(),
      formato: parseFormatoFromText(m2[2]),
      categoria: '',
    };
  }
  return { colecao: name || 'Gabriella', formato: parseFormatoFromText(name), categoria: '' };
}

export function parseTechTableFromHtml(html = '') {
  const out = {};
  const block = html.match(/section-tech[\s\S]*?<ul>([\s\S]*?)<\/ul>/i);
  if (!block) return out;
  const re = /<span>([^<:]+):<\/span>\s*([^<]*)</gi;
  let m;
  while ((m = re.exec(block[1]))) {
    const key = decodeHtml(m[1]).trim();
    const val = decodeHtml(m[2]).trim();
    if (key) out[key] = val;
  }
  return out;
}

export function parseLocalUsoFromDescription(html = '') {
  const text = stripTags(html);
  const codes = [];
  const re = /\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\b/gi;
  let m;
  while ((m = re.exec(text))) codes.push(m[1].toUpperCase());
  const usoBlock = text.match(/Locais?\s+de\s+[Uu]so([\s\S]{0,1200})/i);
  if (usoBlock) {
    let um;
    const blockRe = /\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\b/gi;
    while ((um = blockRe.exec(usoBlock[1]))) codes.push(um[1].toUpperCase());
  }
  if (/\bLP\b/i.test(text) === false && /\bpiscina/i.test(text)) codes.push('LP');
  const order = ['LA', 'LB', 'LC', 'LD', 'LE', 'LF', 'LG', 'LR', 'LS', 'LV', 'LCI', 'LEI', 'LP'];
  const uniq = [...new Set(codes)];
  uniq.sort((a, b) => order.indexOf(a) - order.indexOf(b) || a.localeCompare(b));
  return uniq.join(' ');
}

const GABRIELLA_BORDA_ACABAMENTO_RE = /^(bold|retificad[oa])$/i;
const GABRIELLA_ESTILO_SUPERFICIE_RE = /^(brilho(?:\s+afundante)?|mate)$/i;

function titleCaseFinish(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  const low = s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (low === 'brilho afundante') return 'Brilho afundante';
  if (low === 'brilho') return 'Brilho';
  if (low === 'mate') return 'Mate';
  if (/antiderrap/.test(low)) return 'Antiderrapante';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function inferSuperficieFromTitulo(titulo = '') {
  const t = String(titulo || '');
  if (/\bantiderrap|\bAD2\b|\bMRE\b/i.test(t)) return 'Antiderrapante';
  if (/\bbrilho\b/i.test(t)) return 'Brilho';
  if (/\bmate\b/i.test(t)) return 'Mate';
  return '';
}

/**
 * Gabriella mistura borda (ficha «Acabamento»: Bold/Retificado) com brilho/mate («Estilo» ou título).
 * No catálogo P38, acabamento visível = superfície (Brilho/Mate), não a borda.
 */
export function resolveGabriellaSuperficieAcabamento({ tech = {}, titulo = '', acabamentoField = '' } = {}) {
  const acabRaw = String(tech.Acabamento || acabamentoField || '').trim();
  const estiloRaw = String(tech.Estilo || '').trim();

  if (acabRaw && !GABRIELLA_BORDA_ACABAMENTO_RE.test(acabRaw)) {
    return titleCaseFinish(acabRaw);
  }
  if (estiloRaw && GABRIELLA_ESTILO_SUPERFICIE_RE.test(estiloRaw)) {
    return titleCaseFinish(estiloRaw);
  }
  const fromTitle = inferSuperficieFromTitulo(titulo);
  if (fromTitle) return fromTitle;
  return '';
}

export function mapLinhaCeramica({ titulo, categoriaNome, tech = {} }) {
  const acabBorda = String(tech.Acabamento || '').trim();
  if (/^retificad/i.test(acabBorda)) return 'retificada';
  if (/^bold$/i.test(acabBorda)) return 'bold';
  const blob = `${titulo} ${categoriaNome} ${tech.Coleção || ''} ${tech['Tamanho de Fabricação'] || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (blob.includes('retific')) return 'retificada';
  return 'bold';
}

export function mapMaterialKey(categoria = '') {
  const c = String(categoria || '').toLowerCase();
  if (c.includes('porcelanato')) return 'porcelanato';
  if (c.includes('revestimento')) return 'gres';
  return c || 'ceramica';
}

function pickImages(images = []) {
  const urls = images.map((im) => im?.src || '').filter(Boolean);
  const imagem_url = urls.find((u) => !/ambiente/i.test(u)) || urls[0] || '';
  const imagem_amb_url = urls.find((u) => /ambiente/i.test(u)) || '';
  return { urls, imagem_url, imagem_amb_url };
}

export async function fetchProductPageHtml(permalink, opts = {}) {
  const signal = opts.signal;
  const r = await fetch(permalink, { signal, headers: { 'user-agent': 'P38-CatalogoSnapshot/1.0' } });
  if (!r.ok) throw new Error(`Gabcer HTML ${r.status} ${permalink}`);
  return r.text();
}

export function enrichProductFromHtml(raw, html) {
  const tech = parseTechTableFromHtml(html);
  const cat = raw.categories?.[0]?.name || '';
  const parsedCat = parseCategoriaProduto(cat);
  const titulo = decodeHtml(raw.name || '');
  const colecao = tech.Coleção || parsedCat.colecao || 'Gabriella';
  const formato =
    parseFormatoFromText(tech['Tamanho de Fabricação'] || '') || parsedCat.formato || parseFormatoFromText(titulo);
  const categoria = tech.Categoria || parsedCat.categoria || '';
  const local_uso = parseLocalUsoFromDescription(raw.description || '') || parseLocalUsoFromDescription(html);
  const m2_por_caixa = parseNumPt(tech['M² por Caixa'] || tech['M2 por Caixa'] || '');
  const pecas_por_caixa = parseNumPt(tech['Peças por Caixa'] || '');
  const peso_kg_caixa = parseNumPt(tech['Peso por Caixa'] || '');
  const acabamento_borda = String(tech.Acabamento || '').trim();
  const estilo_fabricante = String(tech.Estilo || '').trim();
  const acabamento = resolveGabriellaSuperficieAcabamento({ tech, titulo });
  const { urls, imagem_url, imagem_amb_url } = pickImages(raw.images || []);

  return {
    id: String(raw.id),
    titulo,
    codigo: raw.sku || titulo,
    slug: raw.slug || '',
    colecao,
    colecao_slug: colecao
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    formato,
    categoria,
    material: mapMaterialKey(categoria),
    tipo_linha: mapLinhaCeramica({ titulo, categoriaNome: cat, tech }),
    acabamento,
    acabamento_borda,
    estilo_fabricante,
    acabamento_info: tech.Superfície || '',
    cor: tech.Cor || '',
    espessura_mm: parseNumPt(tech.Espessura || ''),
    monocalibre: /^sim/i.test(String(tech.Monocalibre || '')),
    m2_por_caixa,
    pecas_por_caixa,
    peso_kg_caixa,
    junta_mm: tech['Junta de Assentamento'] || '',
    local_uso,
    tech,
    marca_nome: colecao,
    imagem_url,
    imagem_amb_url,
    images: urls,
    produto_url: raw.permalink || `${GABCER_SITE}/produto/${raw.slug || raw.id}/`,
  };
}

export function normalizeGabrielaProduct(raw, html = '') {
  if (!raw?.id) return null;
  if (html) return enrichProductFromHtml(raw, html);
  const cat = raw.categories?.[0]?.name || '';
  const parsedCat = parseCategoriaProduto(cat);
  const titulo = decodeHtml(raw.name || '');
  const colecao = parsedCat.colecao || 'Gabriella';
  const { urls, imagem_url, imagem_amb_url } = pickImages(raw.images || []);
  return {
    id: String(raw.id),
    titulo,
    codigo: raw.sku || titulo,
    slug: raw.slug || '',
    colecao,
    colecao_slug: colecao
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    formato: parsedCat.formato || parseFormatoFromText(titulo),
    categoria: parsedCat.categoria || '',
    material: mapMaterialKey(parsedCat.categoria),
    tipo_linha: mapLinhaCeramica({ titulo, categoriaNome: cat, tech: {} }),
    acabamento: '',
    local_uso: parseLocalUsoFromDescription(raw.description || ''),
    m2_por_caixa: null,
    pecas_por_caixa: null,
    peso_kg_caixa: null,
    marca_nome: colecao,
    imagem_url,
    imagem_amb_url,
    images: urls,
    produto_url: raw.permalink || `${GABCER_SITE}/produto/${raw.slug || raw.id}/`,
  };
}

export async function fetchAllGabrielaProdutos(opts = {}) {
  const all = [];
  let page = 1;
  const onProgress = opts.onProgress || (() => {});
  while (true) {
    const r = await fetch(`${STORE_API}?per_page=100&page=${page}`);
    if (!r.ok) throw new Error(`Gabcer API ${r.status}`);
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

export async function enrichAllWithTechHtml(rawList, opts = {}) {
  const concurrency = opts.concurrency ?? 6;
  const onProgress = opts.onProgress || (() => {});
  const out = [];
  let i = 0;
  async function worker() {
    while (i < rawList.length) {
      const idx = i++;
      const raw = rawList[idx];
      try {
        const html = await fetchProductPageHtml(raw.permalink, opts);
        out[idx] = enrichProductFromHtml(raw, html);
      } catch (err) {
        out[idx] = normalizeGabrielaProduct(raw);
        out[idx].enrich_error = String(err?.message || err);
      }
      onProgress(idx + 1, rawList.length);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return out.filter(Boolean);
}