/**
 * Marcas do grupo Carmelo Fior — hub + catálogos B2B por marca.
 */
import path from 'node:path';

const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');

/** @typedef {{ slug: string, label: string, marcaMatch: string[], shortLabel?: string, accent: string, accentBright: string, accentRgb: string, demoBg: string, logoFile?: string, brandSiteUrl?: string, fabricanteUf?: string, fabricanteNome?: string, hint?: string }} CarmeloMarca */

/** @type {CarmeloMarca[]} */
export const CARMELO_FIOR_MARCAS = [
  {
    slug: 'arielle',
    label: 'Arielle',
    marcaMatch: ['Arielle'],
    accent: '#23674c',
    accentBright: '#1a5239',
    accentRgb: '35,103,76',
    demoBg: '#e8f3ee',
    logoFile: 'arielle-logo.webp',
    brandSiteUrl: 'https://www.carmelofior.com.br/produtos?category=4',
    fabricanteUf: 'SE',
    fabricanteNome: 'Arielle · Polo SE (Carmelo Fior)',
    hint: 'Marque paletes, regime Suframa (Polo SE) e exporte o pedido em PDF.',
  },
  {
    slug: 'cecafi',
    label: 'Cecafi',
    marcaMatch: ['Cecafi'],
    accent: '#1d4f7c',
    accentBright: '#163d61',
    accentRgb: '29,79,124',
    demoBg: '#e8eef5',
    fabricanteUf: 'SP',
    fabricanteNome: 'Cecafi · Carmelo Fior',
  },
  {
    slug: 'fiorano',
    label: 'Fiorano',
    marcaMatch: ['Fiorano', 'Fioranno'],
    accent: '#5c3d2e',
    accentBright: '#4a3125',
    accentRgb: '92,61,46',
    demoBg: '#f3ebe6',
    fabricanteUf: 'SP',
    fabricanteNome: 'Fiorano · Carmelo Fior',
  },
  {
    slug: 'idealle',
    label: 'Idealle',
    marcaMatch: ['Idealle'],
    accent: '#6b2d5c',
    accentBright: '#55244a',
    accentRgb: '107,45,92',
    demoBg: '#f5eaf2',
    fabricanteUf: 'SP',
    fabricanteNome: 'Idealle · Carmelo Fior',
  },
  {
    slug: 'pisoforte',
    label: 'Pisoforte',
    marcaMatch: ['Pisoforte'],
    accent: '#8b4513',
    accentBright: '#6d3610',
    accentRgb: '139,69,19',
    demoBg: '#f8efe6',
    fabricanteUf: 'SP',
    fabricanteNome: 'Pisoforte · Carmelo Fior',
  },
  {
    slug: 'realle',
    label: 'Realle',
    marcaMatch: ['Realle'],
    accent: '#2f5f8f',
    accentBright: '#254d73',
    accentRgb: '47,95,143',
    demoBg: '#e9f0f7',
    fabricanteUf: 'SP',
    fabricanteNome: 'Realle · Carmelo Fior',
  },
  {
    slug: 'carmelofior-porcelanato',
    label: 'Carmelo Fior Porcelanato',
    shortLabel: 'Porcelanato',
    marcaMatch: ['CarmeloFior Porcelanato', 'Carmelo Fior Porcelanato'],
    accent: '#3a3a3a',
    accentBright: '#262626',
    accentRgb: '58,58,58',
    demoBg: '#ececec',
    fabricanteUf: 'SP',
    fabricanteNome: 'Carmelo Fior Porcelanato',
  },
];

export function getCarmeloMarcaBySlug(slug) {
  const s = String(slug || '').trim().toLowerCase();
  return CARMELO_FIOR_MARCAS.find((m) => m.slug === s) || null;
}

export function normalizeMarcaKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** @param {{ marca_nome?: string }} item @param {CarmeloMarca} marca */
export function itemMatchesCarmeloMarca(item, marca) {
  const key = normalizeMarcaKey(item?.marca_nome);
  return (marca.marcaMatch || []).some((m) => normalizeMarcaKey(m) === key);
}

/** @param {CarmeloMarca} marca */
export function countItensForMarca(itens, marca) {
  return (itens || []).filter((i) => itemMatchesCarmeloMarca(i, marca)).length;
}

/** @param {CarmeloMarca} marca */
export function buildCarmeloMarcaAccentCss(marca) {
  return `html[data-skin="arielle"] {
  --accent: ${marca.accent};
  --accent-bright: ${marca.accentBright};
  --accent-rgb: ${marca.accentRgb};
  --demo-bg: ${marca.demoBg};
}`;
}

/** @param {import('./carmeloFiorMarcas.mjs').CarmeloMarca} marca @param {object} baseCfg */
export function applyCarmeloMarcaToCfg(baseCfg, marca) {
  const deployRoot = path.join(process.cwd(), 'deploy', 'catalogo-arielle');
  const outDeploy = path.join(deployRoot, 'marcas', marca.slug, 'index.html');
  const outHtml = path.join(
    process.cwd(),
    'docs',
    'imports-local',
    'arielle',
    `Catálogo ${marca.label} — Carmelo Fior.html`,
  );
  const logoPath = marca.logoFile ? path.join(ASSETS, marca.logoFile) : baseCfg.logoPath;

  return {
    ...baseCfg,
    marcaSlug: marca.slug,
    marcaFilter: marca,
    outDeploy,
    outHtml,
    outPdfThumbs: path.join(
      process.cwd(),
      'docs',
      'imports-local',
      'arielle',
      `catalogo-${marca.slug}-pdf-thumbs.json`,
    ),
    publicUrl: `${(baseCfg.publicUrl || 'https://catalogo-arielle-p38.vercel.app/').replace(/\/?$/, '')}/marcas/${marca.slug}/`,
    title: `Catálogo ${marca.label} — Carmelo Fior`,
    h1: `${marca.label} · Pisos e Revestimentos`,
    hint: marca.hint || `Marca ${marca.label} · Grupo Carmelo Fior · paletes e carrinho B2B.`,
    siteSub: `${marca.label} · Carmelo Fior · Catálogo B2B`,
    brandSiteUrl: marca.brandSiteUrl || 'https://www.carmelofior.com.br/produtos',
    brandSiteLabel: `${marca.label} — Carmelo Fior`,
    logoPath,
    fabricanteUf: marca.fabricanteUf || 'SP',
    fabricanteNome: marca.fabricanteNome || `${marca.label} · Carmelo Fior`,
    carmeloHubUrl: '../..',
    brandAccentCss: buildCarmeloMarcaAccentCss(marca),
    qtyKey: `carmelo-${marca.slug}-catalog-qty-v1`,
    descontoKey: `carmelo-${marca.slug}-catalog-desconto-v1`,
    regimeKey: `carmelo-${marca.slug}-regime-especial-v1`,
    groupKey: `carmelo-${marca.slug}-catalog-group-v1`,
    tourKey: `carmelo-${marca.slug}-catalog-tour-v1`,
    themeKey: `carmelo-${marca.slug}-catalog-theme-v1`,
  };
}