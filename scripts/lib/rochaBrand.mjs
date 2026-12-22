/**
 * Identidade Grupo Rocha — vermelho queimado + carvão, toque aquarela.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'catalogo', 'assets');

export const ROCHA_BRAND = {
  /** Vermelho queimado (aquarela) */
  primary: '#b83226',
  primaryDark: '#8f261c',
  primaryRgb: '184,50,38',
  /** Carvão */
  charcoal: '#2c2c2c',
  charcoalDeep: '#1a1a1a',
  charcoalRgb: '44,44,44',
  text: '#1f1f1f',
  muted: '#5c5c5c',
  mutedLight: '#8a8a8a',
  border: '#e5e0dc',
  surface: '#ffffff',
  surfaceMuted: '#f4f0ec',
  demoBg: '#f7f3ef',
  splashBg:
    'radial-gradient(ellipse 120% 80% at 12% 0%, rgba(184,50,38,.14) 0%, transparent 55%), radial-gradient(ellipse 90% 70% at 88% 100%, rgba(44,44,44,.1) 0%, transparent 50%), linear-gradient(165deg, #faf8f6 0%, #f3efeb 100%)',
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
  --accent-deep: ${b.charcoalDeep};
  --accent-hover: ${b.primaryDark};
  --accent-muted: rgba(${b.primaryRgb}, .11);
  --accent-soft: rgba(${b.primaryRgb}, .17);
  --accent-glow: rgba(${b.primaryRgb}, .2);
  --accent-border: rgba(${b.primaryRgb}, .28);
  --text-strong: ${b.text};
  --muted: ${b.muted};
  --bg: ${b.demoBg};
  --surface: ${b.surface};
  --surface-2: ${b.surfaceMuted};
}
html[data-skin="rocha"] body {
  background: ${b.demoBg};
  background-image: radial-gradient(ellipse 85% 55% at 5% 10%, rgba(${b.primaryRgb},.07), transparent 60%), radial-gradient(ellipse 70% 50% at 95% 90%, rgba(${b.charcoalRgb},.06), transparent 55%);
}
html[data-skin="rocha"] .acc-title,
html[data-skin="rocha"] .b2b-facet-masthead-logo,
html[data-skin="rocha"] .savane-filter-group-title {
  font-family: "Montserrat", "Inter", sans-serif;
  letter-spacing: .02em;
}
html[data-skin="rocha"] .catalog-textura-badge,
html[data-skin="rocha"] .b2b-filter-tag.is-on {
  background: rgba(${b.primaryRgb}, .12);
  color: ${b.primaryDark};
  border-color: rgba(${b.primaryRgb}, .22);
}`;
}

export function buildRochaB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="rocha"');
}

export function buildRochaCatalogLayoutCss() {
  const b = ROCHA_BRAND;
  const s = 'html[data-skin="rocha"]';
  return `
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .savane-masthead-tools {
      background: ${b.charcoalDeep};
    }
    ${s} .btn-primary {
      background: ${b.primary};
      border-color: ${b.primary};
      color: #fff;
    }
    ${s} .btn-primary:hover {
      background: ${b.primaryDark};
      border-color: ${b.primaryDark};
    }
    ${s} .savane-masthead-menu-btn {
      background: ${b.primary};
    }
    ${s} .savane-masthead-menu-btn:hover,
    ${s} .savane-masthead-menu-btn.is-open {
      background: ${b.primaryDark};
    }
    ${s} .b2b-facet-filter-fab {
      background: ${b.primary};
    }
    ${s} .b2b-facet-filter-fab:hover {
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
    ${s} .catalog-card-thumb-btn img.catalog-thumb-trim {
      border-radius: 12px;
      box-shadow: 0 10px 28px rgba(${b.charcoalRgb}, .12);
    }
  `;
}