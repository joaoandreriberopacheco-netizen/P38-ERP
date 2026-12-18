/**
 * Identidade Grupo Rocha — portal oficial portalgruporocha.com.br
 * Vermelho #cd131d, logotipos em /img/logos/, favicon do portal.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'catalogo', 'assets');

/** Cores e tipografia extraídas do CSS do portal (primária #cd131d). */
export const ROCHA_BRAND = {
  primary: '#cd131d',
  primaryDark: '#a80f18',
  primaryRgb: '205,19,29',
  text: '#111111',
  muted: '#666666',
  mutedLight: '#999999',
  border: '#e8e8e8',
  surface: '#ffffff',
  surfaceMuted: '#f0f0f0',
  demoBg: '#fafafa',
  splashBg: 'linear-gradient(165deg, #ffffff 0%, #f5f5f5 55%, #f0f0f0 100%)',
  logoVermelhoFile: 'rocha-logo-vermelho.svg',
  logoFile: 'rocha-logo.svg',
  logoCeramicaFile: 'rocha-logo-ceramica.png',
  logoPorcelanatoFile: 'rocha-logo-porcelanato.png',
  favicon32File: 'rocha-favicon-32.png',
  favicon64File: 'rocha-favicon-64.png',
};

export function rochaLogoPath() {
  return path.join(ASSETS, ROCHA_BRAND.logoVermelhoFile);
}

export function rochaLogoMastheadPath() {
  return path.join(ASSETS, ROCHA_BRAND.logoFile);
}

export function rochaFormatoGuidePath() {
  return path.join(ASSETS, 'rocha-referencia-formatos.png');
}

export function rochaFaviconPath() {
  return path.join(ASSETS, ROCHA_BRAND.favicon32File);
}

export function rochaFaviconLgPath() {
  return path.join(ASSETS, ROCHA_BRAND.favicon64File);
}

export function buildRochaFaviconLinksHtml(favicon32DataUri, favicon64DataUri) {
  const lg = favicon64DataUri || favicon32DataUri;
  const sm = favicon32DataUri || favicon64DataUri;
  if (!sm && !lg) return '';
  return [
    lg ? `<link rel="icon" type="image/png" sizes="180x180" href="${lg}" />` : '',
    sm ? `<link rel="icon" type="image/png" sizes="32x32" href="${sm}" />` : '',
    lg ? `<link rel="shortcut icon" href="${lg}" />` : '',
  ]
    .filter(Boolean)
    .join('\n  ');
}

export function buildRochaBrandAccentCss() {
  const b = ROCHA_BRAND;
  return `html[data-skin="rocha"] {
  font-family: "Inter", "Montserrat", "Segoe UI", system-ui, -apple-system, sans-serif;
  --accent: ${b.primary};
  --accent-bright: ${b.primaryDark};
  --accent-dim: ${b.primary};
  --accent-deep: ${b.primaryDark};
  --accent-hover: ${b.primaryDark};
  --accent-muted: rgba(${b.primaryRgb}, .1);
  --accent-soft: rgba(${b.primaryRgb}, .16);
  --accent-glow: rgba(${b.primaryRgb}, .22);
  --accent-border: rgba(${b.primaryRgb}, .32);
  --text-strong: ${b.text};
  --muted: ${b.muted};
}
html[data-skin="rocha"] .acc-title,
html[data-skin="rocha"] .b2b-facet-masthead-logo,
html[data-skin="rocha"] .savane-filter-group-title {
  font-family: "Montserrat", "Inter", sans-serif;
  letter-spacing: .02em;
}`;
}

/** Mesmo chrome facet da Savane, seletor data-skin rocha. */
export function buildRochaB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="rocha"');
}

/** Lista única por formato; filtro «Linha» na sidebar. */
export function buildRochaCatalogLayoutCss() {
  const b = ROCHA_BRAND;
  const s = 'html[data-skin="rocha"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-masthead-tools {
      background: ${b.primary};
    }
    ${s} .savane-masthead-menu-btn {
      background: ${b.primaryDark};
    }
    ${s} .b2b-facet-masthead-logo img {
      max-height: 40px;
      width: auto;
    }
    ${s} .b2b-facet-masthead-stat .site-stat {
      padding: 8px 14px 10px;
      font-size: .82rem;
    }
    ${s} .load-logo-rocha img {
      max-width: min(280px, 72vw);
      height: auto;
    }
  `;
}