/**
 * Identidade catálogo B2B Grupo Rocha — Cerâmica (vermelho queimado) / Porcelanato (preto).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSavaneB2bLayoutCss } from './savaneBrand.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(__dirname, '..', 'catalogo', 'assets');

export const ROCHA_BRAND = {
  ceramica: '#b02a1f',
  ceramicaBright: '#8f1f16',
  ceramicaRgb: '176,42,31',
  porcelanato: '#1a1a1a',
  porcelanatoBright: '#000000',
  porcelanatoRgb: '26,26,26',
  text: '#2f2f2f',
};

export function rochaLogoPath() {
  return path.join(ASSETS, 'rocha-logo-vermelho.svg');
}

export function buildRochaBrandAccentCss() {
  const b = ROCHA_BRAND;
  return `html[data-skin="rocha"] {
  font-family: "Montserrat", "Segoe UI", system-ui, -apple-system, sans-serif;
  --accent: ${b.ceramica};
  --accent-bright: ${b.ceramicaBright};
  --accent-dim: ${b.ceramica};
  --accent-deep: ${b.ceramicaBright};
  --accent-hover: ${b.ceramicaBright};
  --accent-muted: rgba(${b.ceramicaRgb}, .12);
  --accent-soft: rgba(${b.ceramicaRgb}, .18);
  --accent-glow: rgba(${b.ceramicaRgb}, .22);
  --accent-border: rgba(${b.ceramicaRgb}, .35);
  --rocha-ceramica: ${b.ceramica};
  --rocha-porcelanato: ${b.porcelanato};
  --text-strong: ${b.text};
}`;
}

/** Mesmo chrome facet da Savane, seletor data-skin rocha. */
export function buildRochaB2bLayoutCss(heroBgDataUri = '') {
  return buildSavaneB2bLayoutCss(heroBgDataUri).replaceAll('data-skin="savane"', 'data-skin="rocha"');
}

/** Toggle Cerâmica / Porcelanato — como em portalgruporocha.com.br/produtos */
export function buildRochaMaterialToggleHtml() {
  return `<div class="rocha-material-toggle" id="rocha-material-toggle" role="tablist" aria-label="Cerâmica ou Porcelanato">
      <button type="button" class="rocha-material-toggle-btn rocha-material-toggle-btn--ceramica is-active" role="tab" id="rocha-tab-ceramica" data-rocha-material="ceramica" aria-selected="true" aria-controls="catalogo">
        <span class="rocha-toggle-brand" aria-hidden="true">ROCHA</span>
        <span class="rocha-toggle-line">Cerâmica</span>
      </button>
      <button type="button" class="rocha-material-toggle-btn rocha-material-toggle-btn--porcelanato" role="tab" id="rocha-tab-porcelanato" data-rocha-material="porcelanato" aria-selected="false" aria-controls="catalogo">
        <span class="rocha-toggle-brand" aria-hidden="true">ROCHA</span>
        <span class="rocha-toggle-line">Porcelanato</span>
      </button>
    </div>`;
}

export function buildRochaMaterialToggleCss() {
  const b = ROCHA_BRAND;
  const s = 'html[data-skin="rocha"]';
  return `
    ${s} .rocha-masthead-below {
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 0;
      background: #fff;
    }
    ${s} .rocha-material-toggle {
      display: flex;
      width: 100%;
      min-height: 56px;
      border-radius: 0;
      overflow: hidden;
      box-shadow: 0 4px 14px rgba(0,0,0,.12);
    }
    ${s} .rocha-material-toggle-btn {
      flex: 1 1 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      margin: 0;
      padding: 10px 8px;
      border: 0;
      cursor: pointer;
      color: #fff;
      font-family: "Montserrat", sans-serif;
      transition: flex-grow .45s ease, opacity .2s ease, filter .2s ease;
    }
    ${s} .rocha-material-toggle-btn--ceramica {
      background: linear-gradient(135deg, ${b.ceramica} 0%, ${b.ceramicaBright} 100%);
    }
    ${s} .rocha-material-toggle-btn--porcelanato {
      background: linear-gradient(135deg, #2d2d2d 0%, ${b.porcelanato} 100%);
      border-radius: 18px 0 0 18px;
      margin-left: -12px;
      box-shadow: -4px 0 12px rgba(0,0,0,.15);
    }
    ${s} .rocha-material-toggle-btn.is-active {
      flex-grow: 1.35;
      filter: none;
      z-index: 2;
    }
    ${s} .rocha-material-toggle-btn:not(.is-active) {
      flex-grow: 0.65;
      opacity: 0.92;
    }
    ${s} .rocha-toggle-brand {
      font-size: .95rem;
      font-weight: 800;
      letter-spacing: .14em;
      line-height: 1;
    }
    ${s} .rocha-toggle-line {
      font-size: .72rem;
      font-weight: 500;
      letter-spacing: .06em;
      opacity: .95;
    }
    ${s}[data-rocha-material="porcelanato"] .savane-masthead-menu-btn,
    ${s}[data-rocha-material="porcelanato"] .savane-masthead-tools {
      background: ${b.porcelanato};
    }
    ${s}[data-rocha-material="porcelanato"] .savane-masthead-menu-btn:hover,
    ${s}[data-rocha-material="porcelanato"] .savane-masthead-menu-btn.is-open {
      background: #000;
    }
    ${s}[data-rocha-material="ceramica"] {
      --accent: ${b.ceramica};
      --accent-bright: ${b.ceramicaBright};
    }
    ${s}[data-rocha-material="porcelanato"] {
      --accent: ${b.porcelanato};
      --accent-bright: ${b.porcelanatoBright};
    }
    ${s} details.acc.acc-linha > summary {
      display: none;
    }
    ${s} .b2b-facet-masthead-stat .site-stat {
      padding: 8px 14px 10px;
      font-size: .82rem;
    }
  `;
}

export function buildRochaMaterialToggleClientJs(storageKey = 'rocha-catalog-material-v1') {
  return `
    const ROCHA_MATERIAL_KEY = ${JSON.stringify(storageKey)};
    function rochaActiveMaterial() {
      return document.documentElement.getAttribute('data-rocha-material') || 'ceramica';
    }
    function applyRochaMaterialToggle(material) {
      const mat = material === 'porcelanato' ? 'porcelanato' : 'ceramica';
      document.documentElement.setAttribute('data-rocha-material', mat);
      try { localStorage.setItem(ROCHA_MATERIAL_KEY, mat); } catch (e) {}
      const wrap = document.getElementById('rocha-material-toggle');
      wrap?.querySelectorAll('[data-rocha-material]').forEach((btn) => {
        const on = btn.getAttribute('data-rocha-material') === mat;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.querySelectorAll('#catalogo details.acc.acc-linha').forEach((acc) => {
        const isPorc = acc.querySelector('.acc-title.linha-porcelanato');
        const isCer = acc.querySelector('.acc-title.linha-ceramica');
        const show = mat === 'porcelanato' ? !!isPorc : !!isCer;
        acc.hidden = !show;
        if (show) acc.open = true;
      });
      if (typeof applySearch === 'function') {
        applySearch(document.getElementById('search')?.value || '');
      }
    }
    function initRochaMaterialToggle() {
      let initial = 'ceramica';
      try {
        const saved = localStorage.getItem(ROCHA_MATERIAL_KEY);
        if (saved === 'porcelanato' || saved === 'ceramica') initial = saved;
      } catch (e) {}
      applyRochaMaterialToggle(initial);
      document.getElementById('rocha-material-toggle')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-rocha-material]');
        if (!btn) return;
        applyRochaMaterialToggle(btn.getAttribute('data-rocha-material'));
      });
    }
    document.addEventListener('DOMContentLoaded', () => {
      if (CATALOG_SKIN === 'rocha') initRochaMaterialToggle();
    });
  `;
}

export function buildRochaMaterialAccordionCss() {
  const b = ROCHA_BRAND;
  const s = 'html[data-skin="rocha"]';
  return `
    ${s} details.acc.acc-linha > summary {
      border-radius: 12px;
      margin-bottom: 8px;
      padding: 4px 6px;
    }
    ${s} .acc-title.linha-ceramica {
      display: block;
      width: 100%;
      padding: 12px 16px;
      border-radius: 10px;
      color: #fff;
      background: linear-gradient(135deg, ${b.ceramica} 0%, ${b.ceramicaBright} 100%);
      letter-spacing: .04em;
      text-transform: uppercase;
      font-weight: 800;
    }
    ${s} .acc-title.linha-porcelanato {
      display: block;
      width: 100%;
      padding: 12px 16px;
      border-radius: 10px;
      color: #fff;
      background: linear-gradient(135deg, #2d2d2d 0%, ${b.porcelanato} 100%);
      letter-spacing: .04em;
      text-transform: uppercase;
      font-weight: 800;
    }
    ${s} .savane-masthead-tools {
      background: ${b.ceramica};
    }
    ${s} .savane-masthead-menu-btn {
      background: ${b.ceramicaBright};
    }
  `;
}