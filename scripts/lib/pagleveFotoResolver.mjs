import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  buildSnapshot as buildFormigresSnapshot,
  fetchAllProdutos as fetchFormigresProdutos,
  findInSnapshot as findInFormigresSnapshot,
} from './formigresSnapshot.mjs';
import { fetchProdutoDetalhe, extractImagensFromDetalhe } from './formigresCatalog.mjs';
import { parseCarmeloGaleriaCatalogoFromHtml } from './carmeloPaginaProduto.mjs';
import { parseLumePortfolioHtml } from './lumePaginaProduto.mjs';
import { parseIncopisosImagensFromHtml } from './incopisosPaginaProduto.mjs';
import {
  fetchRochaProductPage,
  isRochaProductHtmlValid,
  pickRochaImagesFromHtml,
  rochaNamedSlugCandidates,
  rochaProductUrl,
} from './rochaPortalPagina.mjs';
import { isPlaceholderImageUrl, probeImageUrlOk } from './catalogoImagemUrl.mjs';

const UA = 'P38-PagLeve-fotos/1.0';
const HIST_JSON = path.join(process.cwd(), 'files', 'pagleve', 'classificacao', 'pagleve-estoque-2026-10-16.json');

/** Correções pontuais quando API/busca não acham ficha. */
export const FOTO_OVERRIDES = {
  '28265': {
    evidencia_url: 'https://www.formigres.com.br/produto/134',
    imagem_url: 'https://www.formigres.com.br/uploads/produtos/formigres/tavolamrhd61.jpg',
    fabricante_grupo: 'Grupo Formigres',
    marca_no_site: 'Formigres',
    fonte: 'override_tavola_mr_134',
  },
  '35692': {
    evidencia_url: 'https://www.carmelofior.com.br/produto/retif-iris-lux',
    carmelo_slug: 'retif-iris-lux',
    fonte: 'override_carmelo_iris',
  },
  '35693': {
    evidencia_url: 'https://www.carmelofior.com.br/produto/retif-laredo',
    carmelo_slug: 'retif-laredo',
    fonte: 'override_carmelo_laredo',
  },
};

export function normDesc(s) {
  return String(s || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function descCore(s) {
  return normDesc(s).replace(/^PISO /, '');
}

function curlGet(url) {
  const tls = String(url).includes('lumeceramica.com.br') ? '-k ' : '';
  try {
    return execSync(`curl ${tls}-sL --max-time 25 -A ${JSON.stringify(UA)} ${JSON.stringify(url)}`, {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    });
  } catch {
    return '';
  }
}

function metaOg(html, prop) {
  const re = new RegExp(`property="${prop}" content="([^"]+)"`, 'i');
  return String(html || '').match(re)?.[1]?.trim() || '';
}

function carmeloSlugFromModel(descricao, modelo) {
  const n = normDesc(`${modelo} ${descricao}`);
  if (n.includes('IRIS') && n.includes('LUX')) return 'retif-iris-lux';
  if (n.includes('LAREDO')) return 'retif-laredo';
  if (n.includes('LIRIO')) return 'retif-lirio-lux';
  return '';
}

export function isFotoEmprestada(row, byCodigo) {
  const obs = String(row.observacao || '');
  if (obs.includes('composicao_irmao') && !obs.includes('ficha_historica')) return true;
  const m = obs.match(/irmao=(\d+)/);
  if (!m) return false;
  const ir = byCodigo.get(m[1]);
  if (!ir?.imagem_url?.startsWith('http')) return false;
  return String(row.imagem_url || '').trim() === String(ir.imagem_url).trim();
}

export function isFotoVazia(row) {
  const img = String(row.imagem_url || '').trim();
  return !img.startsWith('http') || isPlaceholderImageUrl(img);
}

let ctxCache = null;

export async function buildFotoCtx() {
  if (ctxCache) return ctxCache;
  const prods = await fetchFormigresProdutos();
  const formigresSnap = buildFormigresSnapshot(prods);
  ctxCache = { formigresSnap };
  return ctxCache;
}

function historicHit(row) {
  try {
    if (!fs.existsSync(HIST_JSON)) return null;
    const items = JSON.parse(fs.readFileSync(HIST_JSON, 'utf8')).itens || [];
    const core = descCore(row.descricao_erp);
    return items.find((it) => descCore(it.descricao_erp || it.descricao) === core);
  } catch {
    return null;
  }
}

async function imagensFromFormigresId(id) {
  const det = await fetchProdutoDetalhe(id);
  const imgs = extractImagensFromDetalhe(det || {});
  const url = imgs[0]?.url || det?.imagem_url || '';
  return { evidencia_url: `https://www.formigres.com.br/produto/${id}`, imagem_url: url, imagens: imgs };
}

async function imagensFromCarmeloSlug(slug) {
  const url = `https://www.carmelofior.com.br/produto/${slug}`;
  const html = curlGet(url);
  const galeria = parseCarmeloGaleriaCatalogoFromHtml(html);
  const imagem_url = galeria[0]?.url || metaOg(html, 'og:image') || '';
  return {
    evidencia_url: url,
    imagem_url,
    imagens: galeria.map((g) => g.url).filter(Boolean),
    fonte: 'carmelo_html',
  };
}

async function imagensFromEvidenciaUrl(url, row) {
  if (!url?.startsWith('http')) return null;
  const html = curlGet(url);
  if (url.includes('lumeceramica.com.br/portfolio-item')) {
    const ficha = parseLumePortfolioHtml(html, url);
    if (ficha?.imagem_url) {
      return {
        evidencia_url: url,
        imagem_url: ficha.imagem_url,
        imagens: ficha.imagens || [ficha.imagem_url],
        fonte: 'lume_portfolio',
      };
    }
  }
  if (url.includes('portalgruporocha.com.br')) {
    const slug = url.split('/produtos/')[1]?.split('?')[0] || '';
    const imgs = pickRochaImagesFromHtml(html, slug);
    if (imgs[0]) {
      return { evidencia_url: url, imagem_url: imgs[0], imagens: imgs, fonte: 'rocha_html' };
    }
  }
  if (url.includes('grupoincopisos.com.br')) {
    const gallery = parseIncopisosImagensFromHtml(html);
    if (gallery[0]) {
      return { evidencia_url: url, imagem_url: gallery[0], imagens: gallery, fonte: 'incopisos_html' };
    }
  }
  const og = metaOg(html, 'og:image');
  if (og && !isPlaceholderImageUrl(og)) {
    return { evidencia_url: url, imagem_url: og, imagens: [og], fonte: 'og_image' };
  }
  return null;
}

function extraRochaSlugs(row) {
  const n = normDesc(row.descricao_erp);
  const out = [];
  if (n.includes('AVORIO') && n.includes('BEGE')) out.push('avorio-bege-hd-76', 'avorio-bege');
  if (n.includes('FENIX')) out.push('fenix');
  if (n.includes('GRAFFIATO')) out.push('graffiato-bg');
  if (n.includes('BRECCIA')) out.push('breccia-lux');
  if (n.includes('LOFT') && n.includes('BEGE')) out.push('loft-beg-ext', 'loft-bege-ext');
  return out;
}

async function tryRochaNamed(row) {
  const slugs = [...rochaNamedSlugCandidates(row.descricao_erp, row.codigo), ...extraRochaSlugs(row)];
  for (const slug of slugs) {
    const { html } = await fetchRochaProductPage(slug);
    if (!isRochaProductHtmlValid(html)) continue;
    const imgs = pickRochaImagesFromHtml(html, slug);
    if (imgs[0]) {
      return {
        evidencia_url: rochaProductUrl(slug),
        imagem_url: imgs[0],
        imagens: imgs,
        fonte: `rocha_named:${slug}`,
      };
    }
  }
  return null;
}

/**
 * @returns {Promise<{evidencia_url?:string,imagem_url?:string,imagens?:string[],fonte?:string,clearBorrowed?:boolean}|null>}
 */
export async function resolveFotoEmprestada(row, ctx) {
  const cod = String(row.codigo);
  const override = FOTO_OVERRIDES[cod];
  if (override) {
    let imagem_url = override.imagem_url || '';
    let imagens = override.imagens || [];
    if (override.carmelo_slug) {
      const car = await imagensFromCarmeloSlug(override.carmelo_slug);
      imagem_url = car.imagem_url;
      imagens = car.imagens;
    }
    if (imagem_url && !(await probeImageUrlOk(imagem_url))) imagem_url = '';
    return {
      evidencia_url: override.evidencia_url,
      imagem_url,
      imagens,
      fabricante_grupo: override.fabricante_grupo,
      marca_no_site: override.marca_no_site,
      fonte: override.fonte,
    };
  }

  const slug = carmeloSlugFromModel(row.descricao_erp, row.modelo);
  if (slug) {
    const car = await imagensFromCarmeloSlug(slug);
    if (car.imagem_url) return car;
  }

  const hit = historicHit(row);
  if (hit?.produto_url && hit?.imagem_url) {
    return {
      evidencia_url: hit.produto_url,
      imagem_url: hit.imagem_url,
      imagens: (hit.imagens || []).map((x) => x.url).filter(Boolean),
      fabricante_grupo: hit.fabricante_grupo,
      marca_no_site: hit.marca_nome,
      fonte: 'ficha_historica',
    };
  }

  const { match } = findInFormigresSnapshot(ctx.formigresSnap, row.descricao_erp || row.modelo, {
    minScore: 28,
    requireFormato: true,
  });
  if (match?.id) {
    const fg = await imagensFromFormigresId(match.id);
    if (fg.imagem_url) {
      return { ...fg, fonte: `formigres_snap:${match.id}` };
    }
  }

  const rocha = await tryRochaNamed(row);
  if (rocha) return rocha;

  const fromUrl = await imagensFromEvidenciaUrl(row.evidencia_url, row);
  if (fromUrl?.imagem_url) return fromUrl;

  return { clearBorrowed: true, imagem_url: '', imagens: [], fonte: 'sem_foto_propria' };
}

export async function resolveFotoVazia(row, ctx) {
  const cod = String(row.codigo);
  if (FOTO_OVERRIDES[cod]) return resolveFotoEmprestada(row, ctx);

  if (row.evidencia_url?.startsWith('http')) {
    const fromUrl = await imagensFromEvidenciaUrl(row.evidencia_url, row);
    if (fromUrl?.imagem_url) return fromUrl;
  }

  const hit = historicHit(row);
  if (hit?.imagem_url) {
    return {
      evidencia_url: hit.produto_url || row.evidencia_url,
      imagem_url: hit.imagem_url,
      imagens: (hit.imagens || []).map((x) => x.url).filter(Boolean),
      fonte: 'ficha_historica',
    };
  }

  const slug = carmeloSlugFromModel(row.descricao_erp, row.modelo);
  if (slug) {
    const car = await imagensFromCarmeloSlug(slug);
    if (car.imagem_url) return car;
  }

  const { match } = findInFormigresSnapshot(ctx.formigresSnap, row.descricao_erp || row.modelo, {
    minScore: 26,
    requireFormato: Boolean(row.formato),
  });
  if (match?.id) {
    const fg = await imagensFromFormigresId(match.id);
    if (fg.imagem_url) return { ...fg, fonte: `formigres_snap:${match.id}` };
  }

  const rocha = await tryRochaNamed(row);
  if (rocha) return rocha;

  return null;
}