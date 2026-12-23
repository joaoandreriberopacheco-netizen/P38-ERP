/**
 * Marcas do grupo Cejatel — hub + catálogos B2B (consolidado + por linha Woo).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  CEJATEL_DEPLOY_DIR,
  cejatelMarcaPublicUrl,
  cejatelPublicUrlBase,
} from './catalogoCejatelDeploy.mjs';
const ASSETS = path.join(process.cwd(), 'scripts', 'catalogo', 'assets');
const FORMATO_GUIDE = 'cejatel-referencia-formatos.jpg';
const FAVICON_32 = 'cejatel-favicon-32.png';
const FAVICON_64 = 'cejatel-favicon-64.png';

export function cejatelFaviconPath() {
  return path.join(ASSETS, FAVICON_32);
}

export function cejatelFaviconLgPath() {
  return path.join(ASSETS, FAVICON_64);
}

export function buildCejatelFaviconLinksHtml(favicon32DataUri, favicon64DataUri) {
  const lg = favicon64DataUri || favicon32DataUri;
  const sm = favicon32DataUri || favicon64DataUri;
  if (!sm && !lg) return '';
  return [
    lg ? `<link rel="icon" type="image/png" sizes="180x180" href="${lg}" />` : '',
    sm ? `<link rel="icon" type="image/png" sizes="32x32" href="${sm}" />` : '',
    lg ? `<link rel="apple-touch-icon" href="${lg}" />` : '',
    lg ? `<link rel="shortcut icon" href="${lg}" />` : '',
  ]
    .filter(Boolean)
    .join('\n  ');
}

/** @typedef {{ slug: string, label: string, shortLabel?: string, marcaMatch?: string[], consolidado?: boolean, accent: string, accentBright: string, accentRgb: string, demoBg: string, logoFile?: string, logoSourcePdf?: string, formatoGuideFile?: string, brandSiteUrl?: string, fabricanteUf: string, poloLabel: string, fabricanteNome?: string, hint?: string }} CejatelMarca */

/** @type {CejatelMarca[]} */
export const CEJATEL_MARCAS = [
  {
    slug: 'todas',
    label: 'Todas as marcas',
    shortLabel: 'Todas',
    consolidado: true,
    accent: '#c45c2e',
    accentBright: '#9a4520',
    accentRgb: '196,92,46',
    demoBg: '#faf0e8',
    logoFile: 'cejatel-grupo-logo.webp',
    logoSourcePdf: 'Logomarca Cejatel 50 anos fundo branco.pdf',
    formatoGuideFile: FORMATO_GUIDE,
    brandSiteUrl: 'https://www.cejatel.com.br/produtos/',
    fabricanteUf: 'SC',
    poloLabel: 'Jaguaruna/SC',
    fabricanteNome: 'Grupo Cejatel',
    hint: 'Catálogo consolidado — 149 referências. Filtre por formato, uso e superfície.',
  },
  {
    slug: 'cejatel',
    label: 'Cejatel',
    marcaMatch: ['Cejatel'],
    accent: '#c45c2e',
    accentBright: '#9a4520',
    accentRgb: '196,92,46',
    demoBg: '#faf0e8',
    logoFile: 'cejatel-logo.webp',
    logoSourcePdf: 'Logo Cejatel Simples.pdf',
    formatoGuideFile: FORMATO_GUIDE,
    brandSiteUrl: 'https://www.cejatel.com.br/produtos/',
    fabricanteUf: 'SC',
    poloLabel: 'Jaguaruna/SC',
    fabricanteNome: 'Cejatel · Jaguaruna/SC',
    hint: 'Linha Cejatel — origem Santa Catarina no regime Suframa.',
  },
  {
    slug: 'raffinato-hd',
    label: 'Raffinato HD',
    marcaMatch: ['Raffinato HD'],
    accent: '#0057a8',
    accentBright: '#004786',
    accentRgb: '0,87,168',
    demoBg: '#e8f1fa',
    logoFile: 'raffinato-hd-logo.webp',
    logoSourcePdf: 'Logo Raffinato - cor.pdf',
    formatoGuideFile: FORMATO_GUIDE,
    fabricanteUf: 'SC',
    poloLabel: 'Jaguaruna/SC',
    fabricanteNome: 'Raffinato HD · Cejatel',
    hint: 'Linha Raffinato HD.',
  },
  {
    slug: 'raffinato-prime',
    label: 'Raffinato Prime',
    marcaMatch: ['Raffinato Prime'],
    accent: '#1f1f1f',
    accentBright: '#0d0d0d',
    accentRgb: '31,31,31',
    demoBg: '#f2f2f2',
    logoFile: 'raffinato-prime-logo.webp',
    logoSourcePdf: 'Logomarca Raffinato Prime - Final.pdf',
    formatoGuideFile: FORMATO_GUIDE,
    fabricanteUf: 'SC',
    poloLabel: 'Jaguaruna/SC',
    fabricanteNome: 'Raffinato Prime · Cejatel',
    hint: 'Grandes formatos 19×119, 29×119, 58×119.',
  },
  {
    slug: 'premier',
    label: 'Premier',
    marcaMatch: ['Premier'],
    accent: '#006b54',
    accentBright: '#005544',
    accentRgb: '0,107,84',
    demoBg: '#e8f5f1',
    logoFile: 'premier-logo.webp',
    logoSourcePdf: 'Logomarca Premier-1.pdf',
    formatoGuideFile: FORMATO_GUIDE,
    fabricanteUf: 'SC',
    poloLabel: 'Jaguaruna/SC',
    fabricanteNome: 'Premier · Cejatel',
    hint: 'Linha Premier.',
  },
];

const UF_NOME = { SC: 'Santa Catarina' };

export function buildCejatelRegimeOrigemText(marca) {
  const nome = UF_NOME[marca.fabricanteUf] || marca.fabricanteUf;
  return `Origem ${nome} (${marca.poloLabel}).`;
}

export function buildCejatelMarcaTourHelpFab(marca) {
  const bg = marca.demoBg || '#f6f5f3';
  const fg = marca.accentBright || marca.accent || '#2f2f2f';
  return {
    bg,
    bgHover: bg,
    border: marca.accent,
    fg,
    glow: `rgba(${marca.accentRgb || '58,58,58'}, 0.18)`,
  };
}

export function buildCejatelMarcaPdfMeta(marca) {
  return {
    pdfBrandLogo: true,
    pdfFilenamePrefix: `pedido-${marca.slug}-cejatel`,
    pdfPrintTitle: `${marca.label} — Pedido`,
    pdfPrintAccent: marca.accentBright || marca.accent,
    pdfPrintHead: '#2f2f2f',
  };
}

export function cejatelMarcaFormatoGuidePath(marca) {
  if (!marca?.formatoGuideFile) return '';
  return path.join(ASSETS, marca.formatoGuideFile);
}

export function getCejatelMarcaBySlug(slug) {
  const s = String(slug || '').trim().toLowerCase();
  return CEJATEL_MARCAS.find((m) => m.slug === s) || null;
}

export function normalizeMarcaKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** @param {{ marca_nome?: string }} item @param {CejatelMarca} marca */
export function itemMatchesCejatelMarca(item, marca) {
  if (marca.consolidado) return true;
  const key = normalizeMarcaKey(item?.marca_nome);
  return (marca.marcaMatch || []).some((m) => normalizeMarcaKey(m) === key);
}

export function copyCejatelLogosToDeploy(deployAssetsDir = path.join(CEJATEL_DEPLOY_DIR, 'assets')) {
  fs.mkdirSync(deployAssetsDir, { recursive: true });
  const copied = [];
  for (const marca of CEJATEL_MARCAS) {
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

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '').trim();
  if (h.length !== 6) return [58, 58, 58];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r, g, b) {
  const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function softenCejatelAccent(hex, mix = 0.32) {
  const [r, g, b] = hexToRgb(hex);
  const gray = (r + g + b) / 3;
  return rgbToHex(r + (gray - r) * mix, g + (gray - g) * mix, b + (gray - b) * mix);
}

function softenDemoBg(hex, mix = 0.18) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(255 - (255 - r) * (1 - mix), 255 - (255 - g) * (1 - mix), 255 - (255 - b) * (1 - mix));
}

export function buildCejatelMarcaAccentCss(marca) {
  const accent = softenCejatelAccent(marca.accent, 0.44);
  const accentBright = softenCejatelAccent(marca.accentBright, 0.38);
  const [r, g, b] = hexToRgb(accent);
  const demoBg = softenDemoBg(marca.demoBg || marca.accent, 0.22);
  return `html[data-skin="cejatel"] {
  --accent: ${accent};
  --accent-bright: ${accentBright};
  --accent-rgb: ${r},${g},${b};
  --demo-bg: ${demoBg};
}
html[data-theme="dark"][data-skin="cejatel"] {
  --demo-bg: rgba(${r},${g},${b}, 0.12);
}`;
}

/** @param {CejatelMarca} marca @param {object} baseCfg */
export function applyCejatelMarcaToCfg(baseCfg, marca) {
  const deployRoot = CEJATEL_DEPLOY_DIR;
  const outDeploy = path.join(deployRoot, 'marcas', marca.slug, 'index.html');
  const outHtml = path.join(
    process.cwd(),
    'docs',
    'imports-local',
    'cejatel',
    `Catálogo ${marca.label} — Cejatel.html`,
  );
  const logoPath = marca.logoFile ? path.join(ASSETS, marca.logoFile) : baseCfg.logoPath;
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
      'cejatel',
      `catalogo-${marca.slug}-pdf-thumbs.json`,
    ),
    publicUrl: cejatelMarcaPublicUrl(marca.slug),
    title: marca.consolidado ? 'Cejatel — Todas as marcas' : `Catálogo ${marca.label} — Cejatel`,
    h1: marca.consolidado ? 'Grupo Cejatel · Pisos e Revestimentos' : `${marca.label} · Pisos e Revestimentos`,
    hint,
    siteSub: marca.consolidado
      ? 'Grupo Cejatel · Catálogo B2B consolidado'
      : `${marca.label} · ${marca.poloLabel} · Catálogo B2B`,
    brandSiteUrl: marca.brandSiteUrl || 'https://www.cejatel.com.br/produtos/',
    brandSiteLabel: `${marca.label} — Cejatel`,
    pageHeadLogoAlt: marca.label,
    logoPath: fs.existsSync(logoPath) ? logoPath : baseCfg.logoPath,
    fabricanteUf: marca.fabricanteUf,
    fabricanteNome: marca.fabricanteNome || `${marca.label} · ${marca.poloLabel}`,
    fabricantePoloLabel: marca.poloLabel,
    tourMarcaLabel: `${marca.label} · Cejatel`,
    tourRegimeOrigem: buildCejatelRegimeOrigemText(marca),
    cejatelHubUrl: cejatelPublicUrlBase(),
    brandAccentCss: buildCejatelMarcaAccentCss(marca),
    qtyKey: `cejatel-${marca.slug}-catalog-qty-v1`,
    descontoKey: `cejatel-${marca.slug}-catalog-desconto-v1`,
    regimeKey: `cejatel-${marca.slug}-regime-especial-v1`,
    groupKey: `cejatel-${marca.slug}-catalog-group-v1`,
    tourKey: `cejatel-${marca.slug}-catalog-tour-v2`,
    ...buildCejatelMarcaPdfMeta(marca),
    themeKey: `cejatel-${marca.slug}-catalog-theme-v1`,
    carmeloMarcaSplash: true,
    hideThemeToggle: true,
  };
}