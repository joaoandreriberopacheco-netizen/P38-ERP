/**
 * Portal Grupo Rocha — slugs, query ?c= e título da ficha (SSR).
 */
export const ROCHA_PORTAL_BASE = 'https://www.portalgruporocha.com.br';

function inferTexturaErpRocha(descricao = '') {
  const u = String(descricao || '').toUpperCase();
  const rochaPrime = /\bROCHAPRIME\b/.test(u);
  if (/\bMATE\b/.test(u)) return 'mate';
  if (/ACETINAD/.test(u)) return 'acetinado';
  if (/GRANILHAD/.test(u)) return 'granilhado';
  if (/RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(u)) return 'polido';
  if (/BRILH/.test(u)) return 'brilhante';
  if (!rochaPrime && (/\bPROTETIVA\b|\bHD[-\s]?\d/.test(u))) return 'protetiva';
  return '';
}

function normalizeTexturaKey(raw = '') {
  const t = String(raw)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
  if (!t) return '';
  if (/polid/.test(t)) return 'polido';
  if (/granilh/.test(t)) return 'granilhado';
  if (/acetin/.test(t)) return 'acetinado';
  if (/\bmate\b/.test(t)) return 'mate';
  if (/brilh/.test(t)) return 'brilhante';
  return t.slice(0, 32);
}

function labelFromTexturaKey(key) {
  const k = String(key || '').toLowerCase();
  if (k === 'polido') return 'Polido';
  if (k === 'mate') return 'Mate';
  if (k === 'acetinado') return 'Acetinado';
  if (k === 'granilhado') return 'Granilhado';
  if (k === 'brilhante') return 'Brilhante';
  if (k === 'gotejado') return 'Gotejado';
  return key ? key.charAt(0).toUpperCase() + key.slice(1) : '';
}

/** Tipologia principal na ficha SSR / payload Nuxt. */
export function parseRochaTipologiaFromHtml(html) {
  const raw = String(html || '');
  const span = raw.match(/Tipologia:<\/span><span[^>]*>([^<]+)</i)?.[1]?.trim();
  if (span && !/^tipologia$/i.test(span)) return span;
  const m =
    raw.match(/"tipologia","Tipologia","([^"]+)"/i) ||
    raw.match(/"Tipologia","([^"]+)","(?:acetinado|granilhado|polido|mate|brilhante)"/i);
  return m?.[1]?.trim() || '';
}

/** Variantes por formato (legado: "Acetinado | 70x70cm" no HTML antigo). */
export function parseRochaTexturasPorFormato(html) {
  const map = new Map();
  for (const m of String(html || '').matchAll(
    /(Acetinado|Granilhado|Polido|Mate|Brilhante)\s*\|\s*(\d{1,3})\s*x\s*(\d{1,3})/gi,
  )) {
    const fmt = `${m[2]}x${m[3]}`.toLowerCase();
    if (!map.has(fmt)) map.set(fmt, m[1]);
  }
  return map;
}

/** Botões «82×82cm» na ficha Nuxt — formatos reais do produto (não dimensões soltas na página). */
export function parseRochaFormatosFromHtml(html) {
  const raw = String(html || '');
  const map = new Map();
  const tipologia = parseRochaTipologiaFromHtml(raw) || '';
  for (const m of raw.matchAll(/(\d{1,3})\s*x\s*(\d{1,3})\s*cm\s*<\/button>/gi)) {
    const fmt = `${m[1]}x${m[2]}`.toLowerCase();
    if (!map.has(fmt)) map.set(fmt, tipologia);
  }
  if (map.size) return map;
  return parseRochaTexturasPorFormato(raw);
}

/** Todos os códigos LU visíveis na ficha (pode haver mais de um). */
export function parseRochaLuListFromHtml(html) {
  const raw = String(html || '');
  const byCode = new Map();
  const ingest = (chunk) => {
    const text = String(chunk || '').trim();
    const m = text.match(/\b(LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\s*-\s*(.+)$/i);
    if (!m) return;
    const codigo = m[1].toUpperCase();
    const texto = m[2].replace(/["\\].*$/, '').trim();
    if (!byCode.has(codigo)) byCode.set(codigo, { codigo, texto });
  };
  for (const m of raw.matchAll(/text-muted-foreground">((?:LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\s*-\s*[^<]+)/gi)) {
    ingest(m[1]);
  }
  for (const m of raw.matchAll(
    /Locais de Uso(?:\s*\(LU\))?:<\/span><span[^>]*>((?:LA|LB|LC|LD|LE|LF|LG|LR|LS|LV|LCI|LEI|LP)\s*-\s*[^<]+)/gi,
  )) {
    ingest(m[1]);
  }
  const order = ['LA', 'LB', 'LC', 'LD', 'LE', 'LF', 'LG', 'LR', 'LS', 'LV', 'LCI', 'LEI', 'LP'];
  return [...byCode.values()].sort(
    (a, b) => order.indexOf(a.codigo) - order.indexOf(b.codigo) || a.codigo.localeCompare(b.codigo),
  );
}

export function formatRochaLocalUsoField(luList = []) {
  return luList.map((lu) => (lu.codigo ? `${lu.codigo} — ${lu.texto}` : lu.texto)).filter(Boolean).join(' | ');
}

export function rochaPeiUsoFromLuList(luList = []) {
  return luList.map((lu) => lu.codigo).filter(Boolean).join(' ');
}

/** Código comercial no portal (`?c=820861` na URL da ficha). */
export function parseRochaRefFromUrl(url = '') {
  return String(url || '').match(/[?&]c=(\d{5,})/)?.[1] || '';
}

/**
 * Textura para catálogo: prioriza formato do ERP, depois hint ERP (MATE, etc.), depois tipologia geral.
 */
export function resolveRochaTexturaCatalogo(html, { descricaoErp = '', formato = '' } = {}) {
  const erpKey = inferTexturaErpRocha(descricaoErp);
  const fmt = String(formato || '').replace(/×/g, 'x').toLowerCase();
  const byFmt = parseRochaTexturasPorFormato(html);

  if (fmt && byFmt.has(fmt)) {
    const lab = byFmt.get(fmt);
    return { label: lab, fonte: `portal_fmt:${fmt}`, erpKey, tipologia: lab };
  }

  if (erpKey && byFmt.size) {
    for (const [f, lab] of byFmt) {
      if (normalizeTexturaKey(lab) === erpKey) {
        return { label: lab, fonte: `portal_fmt_erp:${f}`, erpKey, tipologia: lab };
      }
    }
  }

  const tip = parseRochaTipologiaFromHtml(html);
  if (tip) {
    const tipKey = normalizeTexturaKey(tip);
    if (!erpKey || erpKey === tipKey || tipKey.includes(erpKey) || erpKey.includes(tipKey)) {
      return {
        label: tip.charAt(0).toUpperCase() + tip.slice(1).toLowerCase(),
        fonte: 'portal_tipologia',
        erpKey,
        tipologia: tip,
      };
    }
  }

  if (erpKey) {
    return { label: labelFromTexturaKey(erpKey), fonte: 'erp_textura', erpKey, tipologia: '' };
  }

  return { label: '', fonte: '', erpKey: '', tipologia: '' };
}

export function formatRochaLocalUsoField(luList = []) {
  return luList.map((lu) => (lu.codigo ? `${lu.codigo} — ${lu.texto}` : lu.texto)).filter(Boolean).join(' | ');
}

export function rochaPeiUsoFromLuList(luList = []) {
  return luList.map((lu) => lu.codigo).filter(Boolean).join(' ');
}

/** PR701001 no SIAH → pr70100 (remove dígito final opcional; não truncar a 4 dígitos). */
export function rochaSlugFromSiahDesc(desc) {
  const m = String(desc || '').match(/\b(PR|R)(\d{4,})\b/i);
  if (!m) return '';
  let digits = m[2];
  if (digits.length >= 5 && digits.endsWith('1')) digits = digits.slice(0, -1);
  return `${m[1].toLowerCase()}${digits}`;
}

/** Slugs a tentar no portal (código completo, SIAH sem 1 final, núcleo 4 dígitos). */
export function rochaSlugCandidatesFromErp(desc) {
  const m = String(desc || '').match(/\b(PR|R)(\d{4,})\b/i);
  if (!m) return [];
  const prefix = m[1].toLowerCase();
  let digits = m[2];
  const out = new Set();
  out.add(`${prefix}${digits}`);
  if (digits.length >= 5 && digits.endsWith('1')) out.add(`${prefix}${digits.slice(0, -1)}`);
  if (digits.length > 4) out.add(`${prefix}${digits.slice(0, 4)}`);
  return [...out];
}

/** Primeiro LU (compat). */
export function parseRochaLuFromHtml(html) {
  const list = parseRochaLuListFromHtml(html);
  if (!list.length) return { codigo: '', texto: '' };
  return list[0];
}

/** Embalagem padrão exibida na ficha (pode variar por formato no site). */
export function parseRochaEmbalagemFromHtml(html) {
  const raw = String(html || '');
  const num = (label) => {
    const m = raw.match(
      new RegExp(
        `${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:<\\/span><span[^>]*>([^<]+)`,
        'i',
      ),
    );
    if (!m) return null;
    const n = Number(String(m[1]).replace(',', '.').trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const m2 = num('M²/Caixa');
  const cx = num('Caixas/Pallet');
  const kg = num('Peso/Caixa \\(kg\\)');
  const m2Pl = m2 && cx ? Math.round(m2 * cx * 100) / 100 : null;
  return {
    m2_caixa: m2,
    cx_pallet: cx,
    m2_pallet: m2Pl,
    kg_caixa: kg,
    kg_pallet: kg && cx ? Math.round(kg * cx * 100) / 100 : null,
  };
}

/**
 * Material oficial no payload Nuxt da ficha (como no portal: abas Cerâmica / Porcelanato).
 * @returns {'ceramica'|'porcelanato'|''}
 */
export function parseRochaMaterialFromProductHtml(html, slug = '') {
  const raw = String(html || '');
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  if (s) {
    const needle = `"${s}"`;
    let pos = 0;
    while ((pos = raw.indexOf(needle, pos)) >= 0) {
      const window = raw.slice(pos, pos + 320);
      if (/"porcelanato","Porcelanato"/i.test(window)) return 'porcelanato';
      if (/"ceramica","Cerâmica"/i.test(window)) return 'ceramica';
      pos += needle.length;
    }
  }
  if (/"porcelanato","Porcelanato"/i.test(raw)) return 'porcelanato';
  return 'ceramica';
}

export function rochaMaterialLabel(key = '') {
  if (key === 'porcelanato') return 'Porcelanato';
  if (key === 'ceramica') return 'Cerâmica';
  return 'Cerâmica';
}

/** Linhas de design no portal (filtro «Linha»: Cimento, Mármore, …). */
export const ROCHA_LINHA_LABELS = {
  cimento: 'Cimento',
  decorado: 'Decorado',
  essencial: 'Essencial',
  madeira: 'Madeira',
  marmore: 'Mármore',
  pedra: 'Pedra',
};

export const ROCHA_LINHA_ORDER = [
  'cimento',
  'decorado',
  'essencial',
  'madeira',
  'marmore',
  'pedra',
  'outro',
];

function rochaLinhaSlugFromLabel(label = '') {
  const n = String(label || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
  if (/marmore/.test(n)) return 'marmore';
  for (const slug of ROCHA_LINHA_ORDER) {
    if (n === slug || n.includes(slug)) return slug;
  }
  if (!n) return '';
  return n.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'outro';
}

/** Ex.: «Mármore» na ficha SSR / payload Nuxt. */
export function parseRochaLinhaFromHtml(html, slug = '') {
  const raw = String(html || '');
  const span = raw.match(/Linha:<\/span><span[^>]*>([^<]+)</i)?.[1]?.trim();
  if (span && !/^linha$/i.test(span)) {
    return { label: span, slug: rochaLinhaSlugFromLabel(span) };
  }
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  if (s) {
    const needle = `"${s}"`;
    let pos = 0;
    while ((pos = raw.indexOf(needle, pos)) >= 0) {
      const window = raw.slice(pos, pos + 420);
      const m = window.match(/"linha","Linha","([^"]+)"/i);
      if (m?.[1]) {
        const label = m[1].trim();
        return { label, slug: rochaLinhaSlugFromLabel(label) };
      }
      pos += needle.length;
    }
  }
  const m = raw.match(/"linha","Linha","([^"]+)"/i);
  if (m?.[1]) {
    const label = m[1].trim();
    return { label, slug: rochaLinhaSlugFromLabel(label) };
  }
  return { label: '', slug: '' };
}

function rochaImageFileRole(fileName = '', slug = '') {
  const file = String(fileName || '').toLowerCase();
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  if (/-f1-/i.test(file)) return 'principal';
  if (/-f[2-9]-/i.test(file)) return 'ambiente';
  const slugVariants = rochaSlugVariants(s);
  for (const v of slugVariants) {
    if (!v) continue;
    const core = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`^${core}-\\d{9,}\\.(webp|jpg|jpeg|png)$`).test(file) && !/-f\d+-/i.test(file)) {
      return 'ambiente';
    }
  }
  return 'detalhe';
}

/** Separa faces do ambiente (ficha completa como em portalgruporocha.com.br). */
export function pickRochaImagesStructured(html, slug = '') {
  const urls = pickRochaImagesFromHtml(html, slug);
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  const structured = urls.map((url) => {
    const file = url.split('/').pop()?.split('?')[0] || '';
    const tipo = rochaImageFileRole(file, s);
    return { url, tipo };
  });
  const principal = structured.find((i) => i.tipo === 'principal') || structured[0];
  const ambientes = structured.filter((i) => i.tipo === 'ambiente');
  const dedicatedAmb =
    ambientes.find((i) => !/-f\d+-/i.test(i.url)) ||
    ambientes[0];
  const imagem_url = principal?.url || '';
  const imagem_amb_url = dedicatedAmb?.url || ambientes[0]?.url || '';
  return { structured, imagem_url, imagem_amb_url };
}

export function parseRochaCMapFromProdutosHtml(html) {
  const map = new Map();
  for (const m of String(html || '').matchAll(/produtos\/([a-z0-9-]+)\?c=(\d+)/gi)) {
    map.set(m[1].toLowerCase(), m[2]);
  }
  return map;
}

export function rochaProductUrl(slug, cMap, cOverride) {
  const s = String(slug || '').replace(/^\/+|\/+$/g, '');
  if (!s) return '';
  const c = cOverride || cMap?.get(s.toLowerCase());
  return c ? `${ROCHA_PORTAL_BASE}/produtos/${s}?c=${c}` : `${ROCHA_PORTAL_BASE}/produtos/${s}`;
}

export function rochaTitleFromHtml(html) {
  const raw = String(html || '');
  const og = raw.match(/<meta property="og:title" content="([^"]+)"/i)?.[1]?.trim();
  if (og && !isBadRochaTitle(og)) {
    return og.replace(/\s*\|\s*Grupo Rocha\s*$/i, '').trim();
  }
  const title = raw.match(/<title>([^<]+)/i)?.[1]?.trim() || '';
  const cleaned = title
    .replace(/^Grupo Rocha\s*\|\s*/i, '')
    .replace(/\s*\|\s*Grupo Rocha\s*$/i, '')
    .replace(/^404\s*-\s*/i, '')
    .trim();
  if (isBadRochaTitle(cleaned)) return '';
  return cleaned;
}

export function isBadRochaTitle(title) {
  const t = String(title || '').trim();
  if (!t || t.length < 2) return true;
  if (/404|não encontrad|not found|pagina nao encontrada/i.test(t)) return true;
  if (/^grupo rocha$/i.test(t)) return true;
  return false;
}

/** Ignora OG gerado (_og) — preferir ficheiros em api…/storage/images/. */
export function isRochaOgPlaceholder(url = '') {
  return /gruporocha\.com\.br\/_og\//i.test(String(url || ''));
}

function rochaSlugVariants(slug = '') {
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  const slugVariants = new Set();
  if (s) slugVariants.add(s);
  if (s.startsWith('hd-')) slugVariants.add(s.slice(3));
  else {
    slugVariants.add(`hd-${s}`);
  }
  if (/^r\d+$/i.test(s)) {
    slugVariants.add(`pr${s.slice(1)}`);
    slugVariants.add(s.slice(1));
  }
  if (/^pr\d+$/i.test(s)) {
    slugVariants.add(`r${s.slice(2)}`);
    slugVariants.add(s.slice(2));
  }
  // URL pública loft-beg-ext; ficheiros CDN loft-bege-ext
  if (s === 'loft-beg-ext' || s === 'loft-bege-ext') {
    slugVariants.add('loft-beg-ext');
    slugVariants.add('loft-bege-ext');
  }
  /** Ficha `loft-cinza-ext` → ambiente em CDN `loft-cinza-{ts}.webp`. */
  if (/-ext$/i.test(s)) slugVariants.add(s.replace(/-ext$/i, ''));
  return slugVariants;
}

function rochaStorageFileMatchesSlug(url, slugVariants) {
  const u = String(url).toLowerCase();
  const file = u.split('/storage/images/')[1]?.split(/[?#'"\s]/)[0] || '';
  if (!file) return false;
  for (const v of slugVariants) {
    if (!v) continue;
    if (file === v || file.startsWith(`${v}-`) || file.startsWith(`${v}.`)) return true;
    if (file.startsWith(`hd-${v}-`) || file.startsWith(`hd-${v}.`)) return true;
  }
  return false;
}

/**
 * Fotos oficiais no HTML da ficha (api.portalgruporocha.com.br/storage/images/{slug}-f1-….webp).
 * @returns {string[]} URLs únicas, principal primeiro (f1 antes de f2…)
 */
export function pickRochaImagesFromHtml(html, slug = '') {
  const raw = String(html || '');
  const slugVariants = rochaSlugVariants(slug);
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  const found = new Set();
  for (const variant of slugVariants) {
    const re = new RegExp(
      `https://api\\.portalgruporocha\\.com\\.br/storage/images/${variant}[^"'\\s]+\\.(webp|jpg|jpeg|png)`,
      'gi',
    );
    for (const m of raw.matchAll(re)) found.add(m[0]);
  }
  const reLoose = /https:\/\/api\.portalgruporocha\.com\.br\/storage\/images\/[^"'\\s]+\.(webp|jpg|jpeg|png)/gi;
  for (const m of raw.matchAll(reLoose)) {
    if (rochaStorageFileMatchesSlug(m[0], slugVariants)) found.add(m[0]);
  }
  const og = raw.match(/<meta property="og:image" content="([^"]+)"/i)?.[1]?.trim();
  if (og && !isRochaOgPlaceholder(og) && rochaStorageFileMatchesSlug(og, slugVariants)) found.add(og);
  const filtered = [...found].filter((u) => rochaStorageFileMatchesSlug(u, slugVariants));
  return filtered.sort((a, b) => {
    const fa = a.match(/-f(\d+)-/i)?.[1] || '9';
    const fb = b.match(/-f(\d+)-/i)?.[1] || '9';
    return Number(fa) - Number(fb);
  });
}

export function pickRochaImageFromHtml(html, slug = '') {
  return pickRochaImagesFromHtml(html, slug)[0] || '';
}

export function isRochaProductHtmlValid(html) {
  const raw = String(html || '');
  if (raw.length < 500) return false;
  if (/Page not found|__nuxt_error/i.test(raw)) return false;
  const title = rochaTitleFromHtml(raw);
  return Boolean(title);
}

/** Slug listado no índice /produtos com ?c= — ficha SSR pode falhar, mas URL é do catálogo oficial. */
/**
 * Busca HTML da ficha: muitos slugs (Fenix, Loft, Breccia) só respondem com ?c= do índice /produtos.
 */
const ROCHA_FETCH_UA = 'P38-ERP-catalogo/1.0';

async function defaultRochaCurlGet(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': ROCHA_FETCH_UA, Accept: 'text/html' },
  });
  return res.text();
}

/**
 * @returns {Promise<{ html: string, url: string }>}
 */
export async function fetchRochaProductPage(slug, cMap = new Map(), curlGet = defaultRochaCurlGet) {
  const s = String(slug || '').toLowerCase().replace(/\?.*$/, '');
  if (!s || typeof curlGet !== 'function') return { html: '', url: '' };
  const urls = [];
  const withC = rochaProductUrl(s, cMap);
  if (withC.includes('?c=')) urls.push(withC);
  const bare = `${ROCHA_PORTAL_BASE}/produtos/${s}`;
  if (!urls.includes(bare)) urls.push(bare);
  for (const url of urls) {
    const html = await curlGet(url);
    if (isRochaProductHtmlValid(html)) return { html, url };
  }
  const fallback = urls[0] || bare;
  return { html: await curlGet(fallback), url: fallback };
}

/** Slugs por código Tintão / nome comercial (Rochamaxx 61×116, Loft 82×82). */
export function rochaNamedSlugCandidates(desc = '', codigoTintao = '') {
  const byCode = {
    '35486': 'loft-beg-ext',
    '35487': 'loft-cinza-ext',
  };
  const out = [];
  if (byCode[String(codigoTintao)]) out.push(byCode[String(codigoTintao)]);
  const n = String(desc || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (n.includes('fenix')) out.push('fenix');
  if (n.includes('breccia')) out.push('breccia-lux');
  if (n.includes('loft bege')) out.push('loft-beg-ext', 'loft-bege-ext');
  if (n.includes('loft cinza')) out.push('loft-cinza-ext');
  return [...new Set(out)];
}

export function rochaCatalogFallbackHit(slug, cMap, label = '') {
  const s = String(slug || '').toLowerCase();
  if (!s || !cMap?.has(s)) return null;
  const url = rochaProductUrl(s, cMap);
  const name =
    label ||
    s
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  return {
    fabricante_grupo: 'Grupo Rocha',
    marca_no_site: 'Rochamaxx',
    descricao_no_site: name,
    evidencia_url: url,
    status: 'confirmado_site',
    match_metodo: `rocha_portal_indice:${s}`,
  };
}
