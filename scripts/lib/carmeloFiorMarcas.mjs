/**
 * Marcas do grupo Carmelo Fior — hub + catálogos B2B por marca.
 *
 * Polos (catálogo institucional Carmelo Fior / Expo Revestir):
 * - Cecafi, Fiorano, Idealle, Porcelanato → Cordeirópolis/SP
 * - Arielle → Nossa Senhora do Socorro/SE
 * - Pisoforte → Criciúma/SC
 * - Realle → Goianinha/RN
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  CARMELO_FIOR_DEPLOY_DIR,
  carmeloFiorMarcaPublicUrl,
  carmeloFiorPublicUrlBase,
} from './catalogoCarmeloFiorDeploy.mjs';

const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');

/** @typedef {{ slug: string, label: string, marcaMatch: string[], shortLabel?: string, accent: string, accentBright: string, accentRgb: string, demoBg: string, logoFile?: string, logoPng?: string, formatoGuideFile?: string, brandSiteUrl?: string, fabricanteUf: string, poloLabel: string, fabricanteNome?: string, hint?: string }} CarmeloMarca */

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
    logoPng: 'Logo ARIELLE colorida.png',
    brandSiteUrl: 'https://www.carmelofior.com.br/produtos?category=4',
    fabricanteUf: 'SE',
    poloLabel: 'Polo SE · Nossa Senhora do Socorro',
    fabricanteNome: 'Arielle · Polo SE (Carmelo Fior)',
    hint: 'Fábrica em Sergipe (Polo SE). Marque paletes, regime Suframa e exporte o pedido em PDF.',
    formatoGuideFile: 'arielle-referencia-formatos.jpg',
  },
  {
    slug: 'cecafi',
    label: 'Cecafi',
    marcaMatch: ['Cecafi'],
    accent: '#6b7280',
    accentBright: '#4b5563',
    accentRgb: '107,114,128',
    demoBg: '#ececee',
    logoFile: 'cecafi-logo.webp',
    logoPng: 'Logo CECAFI colorida.png',
    fabricanteUf: 'SP',
    poloLabel: 'Polo SP · Cordeirópolis',
    fabricanteNome: 'Cecafi · Polo SP (Carmelo Fior)',
    hint: 'Fábrica em São Paulo (Polo SP). ICMS interestadual e incentivo Suframa usam origem SP.',
    formatoGuideFile: 'cecafi-referencia-formatos.jpg',
  },
  {
    slug: 'fiorano',
    label: 'Fiorano',
    marcaMatch: ['Fiorano', 'Fioranno'],
    accent: '#2563eb',
    accentBright: '#1d4ed8',
    accentRgb: '37,99,235',
    demoBg: '#e8eef8',
    logoFile: 'fiorano-logo.webp',
    logoPng: 'Logo FIORANNO colorida.png',
    fabricanteUf: 'SP',
    poloLabel: 'Polo SP · Cordeirópolis',
    fabricanteNome: 'Fiorano · Polo SP (Carmelo Fior)',
    hint: 'Fábrica em São Paulo (Polo SP). Regime Suframa calculado com origem SP.',
    formatoGuideFile: 'fiorano-referencia-formatos.jpg',
  },
  {
    slug: 'idealle',
    label: 'Idealle',
    marcaMatch: ['Idealle'],
    accent: '#2d8f4e',
    accentBright: '#247a42',
    accentRgb: '45,143,78',
    demoBg: '#e8f5ec',
    logoFile: 'idealle-logo.webp',
    logoPng: 'Logo IDEALLE colorida.png',
    fabricanteUf: 'SP',
    poloLabel: 'Polo SP · Cordeirópolis',
    fabricanteNome: 'Idealle · Polo SP (Carmelo Fior)',
    hint: 'Fábrica em São Paulo (Polo SP). Incentivo conforme origem SP → comprador na Amazônia.',
    formatoGuideFile: 'idealle-referencia-formatos.jpg',
  },
  {
    slug: 'pisoforte',
    label: 'Pisoforte',
    marcaMatch: ['Pisoforte'],
    accent: '#1a6fa8',
    accentBright: '#155a89',
    accentRgb: '26,111,168',
    demoBg: '#e8f2f9',
    logoFile: 'pisoforte-logo.webp',
    logoPng: 'Logo PISOFORTE colorida.png',
    fabricanteUf: 'SC',
    poloLabel: 'Polo SC · Criciúma',
    fabricanteNome: 'Pisoforte · Polo SC (Carmelo Fior)',
    hint: 'Fábrica em Santa Catarina (Polo SC). Origem SC no cálculo de ICMS e Suframa.',
    formatoGuideFile: 'pisoforte-referencia-formatos.jpg',
  },
  {
    slug: 'realle',
    label: 'Realle',
    marcaMatch: ['Realle'],
    accent: '#2f5f8f',
    accentBright: '#254d73',
    accentRgb: '47,95,143',
    demoBg: '#e9f0f7',
    logoFile: 'realle-logo.webp',
    logoPng: 'Logo Preto.png',
    fabricanteUf: 'RN',
    poloLabel: 'Polo RN · Goianinha',
    fabricanteNome: 'Realle · Polo RN (Carmelo Fior)',
    hint: 'Fábrica no Rio Grande do Norte (Polo RN). Origem nordestina no incentivo Suframa.',
    formatoGuideFile: 'realle-referencia-formatos.jpg',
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
    logoFile: 'carmelofior-porcelanato-logo.webp',
    logoPng: 'Carmelo Fior Porcelanato PNG.png',
    fabricanteUf: 'SP',
    poloLabel: 'Polo SP · Cordeirópolis',
    fabricanteNome: 'Carmelo Fior Porcelanato · Polo SP',
    hint: 'Produção no Polo SP (Cordeirópolis). Mesma lógica de origem SP no regime Suframa.',
    formatoGuideFile: 'carmelofior-porcelanato-referencia-formatos.jpg',
  },
];

const UF_NOME = {
  SP: 'São Paulo',
  SE: 'Sergipe',
  SC: 'Santa Catarina',
  RN: 'Rio Grande do Norte',
};

/** Texto curto para tour e painel Suframa. */
export function buildCarmeloRegimeOrigemText(marca) {
  const nome = UF_NOME[marca.fabricanteUf] || marca.fabricanteUf;
  return `Origem ${nome} (${marca.poloLabel}).`;
}

/** Tokens do botão Ajuda (?) do tour — cor da marca. */
export function buildCarmeloMarcaTourHelpFab(marca) {
  const bg = marca.demoBg || '#f6f5f3';
  const fg = marca.accentBright || marca.accent || '#2f2f2f';
  return {
    bg,
    bgHover: softenDemoBg(marca.demoBg || marca.accent, 0.08),
    border: softenCarmeloAccent(marca.accent, 0.15),
    fg,
    glow: `rgba(${marca.accentRgb || '58,58,58'}, 0.18)`,
  };
}

/** Metadados do PDF do pedido por marca (A4 atual — sem opção mobile). */
export function buildCarmeloMarcaPdfMeta(marca) {
  return {
    pdfBrandLogo: true,
    pdfFilenamePrefix: `pedido-${marca.slug}-carmelo-fior`,
    pdfPrintTitle: `${marca.label} — Pedido`,
    pdfPrintAccent: marca.accentBright || marca.accent,
    pdfPrintHead: '#2f2f2f',
  };
}

export function carmeloMarcaFormatoGuidePath(marca) {
  if (!marca?.formatoGuideFile) return '';
  return path.join(ASSETS, marca.formatoGuideFile);
}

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

export function countItensForMarca(itens, marca) {
  return (itens || []).filter((i) => itemMatchesCarmeloMarca(i, marca)).length;
}

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '').trim();
  if (h.length !== 6) return [58, 58, 58];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Cor de marca menos saturada — ambiente mais suave no catálogo Carmelo. */
export function softenCarmeloAccent(hex, mix = 0.32) {
  const [r, g, b] = hexToRgb(hex);
  const gray = (r + g + b) / 3;
  return rgbToHex(r + (gray - r) * mix, g + (gray - g) * mix, b + (gray - b) * mix);
}

function softenDemoBg(hex, mix = 0.18) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(255 - (255 - r) * (1 - mix), 255 - (255 - g) * (1 - mix), 255 - (255 - b) * (1 - mix));
}

export function buildCarmeloMarcaAccentCss(marca) {
  const accent = softenCarmeloAccent(marca.accent, 0.44);
  const accentBright = softenCarmeloAccent(marca.accentBright, 0.38);
  const [r, g, b] = hexToRgb(accent);
  const demoBg = softenDemoBg(marca.demoBg || marca.accent, 0.22);
  return `html[data-skin="arielle"] {
  --accent: ${accent};
  --accent-bright: ${accentBright};
  --accent-rgb: ${r},${g},${b};
  --demo-bg: ${demoBg};
}
html[data-theme="dark"][data-skin="arielle"] {
  --demo-bg: rgba(${r},${g},${b}, 0.12);
}`;
}

/** Copia logos webp para pasta de deploy do hub. */
export function copyCarmeloLogosToDeploy(deployAssetsDir = path.join(CARMELO_FIOR_DEPLOY_DIR, 'assets')) {
  fs.mkdirSync(deployAssetsDir, { recursive: true });
  const copied = [];
  for (const marca of CARMELO_FIOR_MARCAS) {
    if (!marca.logoFile) continue;
    const src = path.join(ASSETS, marca.logoFile);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(deployAssetsDir, marca.logoFile);
    if (!fs.existsSync(dest) || fs.statSync(src).mtimeMs > fs.statSync(dest).mtimeMs) {
      fs.copyFileSync(src, dest);
    }
    copied.push(marca.logoFile);
  }
  return copied;
}

/** @param {CarmeloMarca} marca @param {object} baseCfg */
export function applyCarmeloMarcaToCfg(baseCfg, marca) {
  const deployRoot = CARMELO_FIOR_DEPLOY_DIR;
  const outDeploy = path.join(deployRoot, 'marcas', marca.slug, 'index.html');
  const outHtml = path.join(
    process.cwd(),
    'docs',
    'imports-local',
    'arielle',
    `Catálogo ${marca.label} — Carmelo Fior.html`,
  );
  let logoPath = marca.logoFile ? path.join(ASSETS, marca.logoFile) : baseCfg.logoPath;
  if (marca.slug === 'fiorano') {
    const headerWebp = path.join(ASSETS, 'fiorano-logo-header.webp');
    if (fs.existsSync(headerWebp)) logoPath = headerWebp;
  }
  const hint = marca.hint || `Marca ${marca.label} · ${marca.poloLabel}.`;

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
    publicUrl: baseCfg.publicUrl
      ? `${String(baseCfg.publicUrl).replace(/\/?$/, '')}/marcas/${marca.slug}/`
      : carmeloFiorMarcaPublicUrl(marca.slug),
    title: `Catálogo ${marca.label} — Carmelo Fior`,
    h1: `${marca.label} · Pisos e Revestimentos`,
    hint,
    siteSub: `${marca.label} · ${marca.poloLabel} · Catálogo B2B`,
    brandSiteUrl: marca.brandSiteUrl || 'https://www.carmelofior.com.br/produtos',
    brandSiteLabel: `${marca.label} — Carmelo Fior`,
    pageHeadLogoAlt: marca.label,
    logoPath,
    fabricanteUf: marca.fabricanteUf,
    fabricanteNome: marca.fabricanteNome || `${marca.label} · ${marca.poloLabel}`,
    fabricantePoloLabel: marca.poloLabel,
    tourMarcaLabel: `${marca.label} · Carmelo Fior`,
    tourRegimeOrigem: buildCarmeloRegimeOrigemText(marca),
    carmeloHubUrl: carmeloFiorPublicUrlBase(),
    brandAccentCss: buildCarmeloMarcaAccentCss(marca),
    qtyKey: `carmelo-${marca.slug}-catalog-qty-v1`,
    descontoKey: `carmelo-${marca.slug}-catalog-desconto-v1`,
    regimeKey: `carmelo-${marca.slug}-regime-especial-v1`,
    groupKey: `carmelo-${marca.slug}-catalog-group-v1`,
    tourKey: `carmelo-${marca.slug}-catalog-tour-v2`,
    ...buildCarmeloMarcaPdfMeta(marca),
    themeKey: `carmelo-${marca.slug}-catalog-theme-v1`,
    carmeloMarcaSplash: true,
    hideThemeToggle: false,
  };
}