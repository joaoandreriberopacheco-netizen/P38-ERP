/**
 * HTML + JS cliente — filtros Savane (menu hambúrguer + sidebar; desktop hover / mobile toque).
 */
import { B2B_FACET_FILTER_SKINS } from './savaneBrand.mjs';

/** Mesma lista que o CSS facet (`b2bFacetFilterSelector` em savaneBrand.mjs). */
export const B2B_FACET_FILTER_SKINS_JS = B2B_FACET_FILTER_SKINS;

export function savaneFacetTextureUiLabel(skin = '') {
  return skin === 'savane' ? 'Tipologia' : 'Textura';
}

function railItemsForSkin(skin = '') {
  const textureLabel = savaneFacetTextureUiLabel(skin);
  const items = [
    { group: 'formato', label: 'Formato' },
    ...(skin === 'alfagres' ? [] : [{ group: 'linha', label: 'Linha' }]),
    { group: 'textura', label: textureLabel },
    { group: 'uso', label: 'Local de uso' },
    { group: 'clear', label: 'Limpar filtros' },
  ];
  return items;
}

const FILTER_LIST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>`;

function railIconHtml(group, railIcons) {
  const uri = railIcons?.[group];
  if (!uri) return '';
  return (
    `<img class="savane-filter-rail-ico-img" src="${uri}" width="24" height="24" alt="" decoding="async" ` +
    'aria-hidden="true" />'
  );
}

function railButtonsHtml({
  regimeInSidebar = false,
  tourInSidebar = false,
  discountInSidebar = false,
  skin = '',
  railIcons = null,
  facetBar = false,
} = {}) {
  const idAttr = (base) => (facetBar ? '' : ` id="${base}"`);
  const regimeBtn = regimeInSidebar
    ? `<button type="button" class="savane-filter-rail-btn savane-filter-rail-regime" data-savane-filter-group="regime"${idAttr('savane-filter-rail-regime')} title="Regime especial Suframa" aria-label="Regime especial Suframa">
        ${railIconHtml('regime', railIcons)}
        <span class="savane-filter-rail-label">Regime especial</span>
      </button>`
    : '';
  const descontoBtn = discountInSidebar
    ? `<button type="button" class="savane-filter-rail-btn savane-filter-rail-desconto" data-savane-filter-group="desconto"${idAttr('savane-filter-rail-desconto')} title="Desconto comercial" aria-label="Desconto comercial">
        ${railIconHtml('desconto', railIcons)}
        <span class="savane-filter-rail-label">Desc. comercial</span>
      </button>`
    : '';
  const head = regimeInSidebar || discountInSidebar
    ? `${regimeBtn}${descontoBtn}${(regimeBtn || descontoBtn) ? '<div class="savane-filter-rail-divider" role="separator" aria-hidden="true"></div>' : ''}`
    : '';
  const railItems = facetBar
    ? railItemsForSkin(skin).filter((it) => it.group !== 'clear')
    : railItemsForSkin(skin);
  const body = railItems.map(
    (it) =>
      `<button type="button" class="savane-filter-rail-btn" data-savane-filter-group="${it.group}" title="${it.label}" aria-label="${it.label}">` +
      railIconHtml(it.group, railIcons) +
      `<span class="savane-filter-rail-label">${it.label}</span></button>`,
  ).join('');
  const tourFooter = tourInSidebar
    ? `<div class="savane-filter-rail-divider" role="separator" aria-hidden="true"></div>` +
      `<button type="button" class="savane-filter-rail-btn savane-filter-rail-tour" data-savane-filter-group="tour"${idAttr('savane-filter-rail-tour')} title="Tour guiado do catálogo" aria-label="Tour guiado do catálogo">` +
      railIconHtml('tour', railIcons) +
      `<span class="savane-filter-rail-label">Tour guiado</span></button>`
    : '';
  return head + body + tourFooter;
}

export function buildSavaneMastheadMenuBtnHtml() {
  return `<button type="button" class="savane-masthead-menu-btn" id="savane-masthead-menu-btn" aria-expanded="false" aria-controls="savane-filter-sidebar" aria-label="Abrir menu de filtros">
    <span class="savane-masthead-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
  </button>`;
}

/** Reaparece ao rolar (hambúrguer fora da tela), no canto inferior esquerdo (ex-FAB de tema). */
export function buildB2bFacetFilterFabHtml() {
  return `<button type="button" class="b2b-facet-filter-fab" id="b2b-facet-filter-fab" aria-expanded="false" aria-controls="savane-filter-sidebar" aria-label="Abrir menu de filtros" hidden>
    <span class="savane-masthead-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
  </button>`;
}

export function buildB2bFacetSidebarDescontoHtml() {
  return `<div class="site-desconto savane-sidebar-desconto">
        <label for="desconto-pct">Desc. comercial</label>
        <div class="desconto-row">
          <input type="number" id="desconto-pct" min="0" max="100" step="0.1" inputmode="decimal" placeholder="0" aria-label="Desconto comercial em percentual" />
          <span class="pct-suffix">%</span>
        </div>
      </div>
      <p class="savane-filter-discount-summary" id="savane-filter-discount-summary" hidden></p>
      <p class="savane-filter-active-summary" id="savane-filter-active-summary" hidden></p>`;
}

export function buildB2bFacetMastheadHtml({
  menuBtnHtml,
  logoSrc,
  logoAlt,
  brandUrl,
  brandLabel,
  toolsHtml = '',
  logoWhite = false,
  leanChrome = false,
  brandDarkBar = false,
  statBelowHtml = '',
  hubNavHtml = '',
  logoLinkInnerHtml = '',
  logoIntrinsicWidth = 200,
  logoIntrinsicHeight = 45,
}) {
  const lockupCls = logoWhite
    ? 'savane-masthead-lockup savane-masthead-lockup-white'
    : 'savane-masthead-lockup';
  const mastheadCls = leanChrome
    ? `savane-masthead savane-masthead--lean${brandDarkBar ? ' savane-masthead--brand-dark' : ''}`
    : 'savane-masthead';
  const toolsBlock =
    toolsHtml && !leanChrome
      ? `<div class="savane-masthead-tools">
          ${toolsHtml}
        </div>`
      : '';
  const hubBlock =
    hubNavHtml && leanChrome
      ? `<div class="b2b-facet-masthead-hub">${hubNavHtml}</div>`
      : '';
  return `<div class="b2b-facet-masthead-block" id="b2b-facet-masthead-block">
      <div class="b2b-facet-masthead-wrap" id="b2b-facet-masthead-wrap">
        <header class="${mastheadCls}" role="banner">
          <div class="savane-masthead-logo">
            ${menuBtnHtml}
            <a class="savane-masthead-logo-link" href="${brandUrl}" target="_blank" rel="noopener noreferrer" aria-label="${brandLabel}">
              ${
                logoLinkInnerHtml
                  ? logoLinkInnerHtml
                  : `<img class="${lockupCls}" src="${logoSrc}" alt="${logoAlt}" width="${logoIntrinsicWidth}" height="${logoIntrinsicHeight}" />`
              }
            </a>
          </div>
          ${hubBlock}
          ${toolsBlock}
        </header>
      </div>
      ${statBelowHtml}
    </div>`;
}

/** Guia visual de formatos — painel do sidebar ao abrir o grupo «Formato» (Formigres + marcas Carmelo). */
export function buildB2bFormatoGuideHtml(imgDataUri = '') {
  if (!imgDataUri) return '';
  return `<div class="b2b-formato-guide" id="b2b-formato-guide" hidden>
      <p class="b2b-formato-guide-kicker">Referência de tamanhos</p>
      <button type="button" class="b2b-formato-guide-open" id="b2b-formato-guide-open" aria-label="Ampliar guia técnico de formatos">
        <img src="${imgDataUri}" width="560" height="320" alt="Guia comparativo: formatos quadrados e retangulares em escala real com silhueta de 165 cm" loading="lazy" decoding="async" />
        <span class="b2b-formato-guide-zoom" aria-hidden="true">Ampliar</span>
      </button>
    </div>`;
}

/** @deprecated use buildB2bFormatoGuideHtml */
export function buildFormigresFormatoGuideHtml(imgDataUri = '') {
  return buildB2bFormatoGuideHtml(imgDataUri);
}

export function buildSavaneFilterEdgeTabHtml() {
  return `<button type="button" class="savane-filter-edge-tab" id="savane-filter-edge-open" aria-expanded="false" aria-controls="savane-filter-sidebar" aria-label="Abrir menu de filtros">
    <span class="savane-filter-edge-tab-icon">${FILTER_LIST_SVG}</span>
    <span class="savane-filter-edge-tab-label">Filtros</span>
  </button>`;
}

export function buildSavaneFilterRailHtml(extraFilterPanelHtml = '', options = {}) {
  const {
    regimeInSidebar = false,
    tourInSidebar = false,
    discountInSidebar = false,
    regimePanelHtml = '',
    skin = '',
    railIcons = null,
  } = options;
  const descontoPanelHtml = discountInSidebar
    ? `<div class="savane-filter-desconto-body" id="savane-filter-desconto-body" hidden>
      ${buildB2bFacetSidebarDescontoHtml()}
    </div>`
    : '';
  const regimeBodyHtml =
    regimeInSidebar && regimePanelHtml
      ? `<div class="savane-filter-regime-body" id="savane-filter-regime-body" hidden>${regimePanelHtml}</div>`
      : '';
  return `
  <div class="savane-filter-backdrop" id="savane-filter-backdrop" hidden aria-hidden="true"></div>
  <aside class="savane-filter-sidebar" id="savane-filter-sidebar" aria-label="Menu de filtros" aria-hidden="true">
    <div class="savane-filter-layer savane-filter-layer-1" id="savane-filter-layer-1" aria-label="Menu principal">
      <button type="button" class="savane-filter-mobile-close" id="savane-filter-mobile-close" aria-label="Fechar menu">×</button>
      <nav class="savane-filter-rail" id="savane-filter-rail">
        ${railButtonsHtml({ regimeInSidebar, tourInSidebar, discountInSidebar, skin, railIcons })}
      </nav>
      <div class="savane-filter-rail-active" id="savane-filter-rail-active" hidden aria-label="Filtros selecionados"></div>
    </div>
    <div class="savane-filter-layer savane-filter-layer-2 savane-filter-panel" id="savane-filter-panel" aria-labelledby="savane-filter-panel-title" aria-label="Segundo nível — opções do filtro">
      <header class="savane-filter-panel-head">
        <button type="button" class="savane-filter-panel-back" id="savane-filter-panel-back" aria-label="Voltar ao menu principal">
          <span class="savane-filter-panel-back-icon" aria-hidden="true">‹</span>
        </button>
        <h2 class="savane-filter-panel-title" id="savane-filter-panel-title">Filtros</h2>
      </header>
      <p class="savane-filter-panel-hint" id="savane-filter-panel-hint"></p>
      ${extraFilterPanelHtml}
      ${descontoPanelHtml}
      ${regimeBodyHtml}
      <div class="savane-filter-tags" id="savane-filter-tags" role="group"></div>
      <div class="savane-filter-panel-actions">
        <button type="button" class="btn savane-filter-clear-group" id="savane-filter-clear-group">Limpar grupo</button>
      </div>
    </div>
  </aside>`;
}

/** Filtros mobile: mesmo menu hambúrguer do masthead (sem botões na toolbar). */
export function buildSavaneFilterToolbarMobileHtml() {
  return '';
}

/** Savane vitrine desktop — barra horizontal (mockup); mesmos ícones do rail lateral. */
export function buildSavaneVitrineFacetBarHtml(options = {}) {
  const inner = railButtonsHtml({ ...options, facetBar: true });
  return (
    '<div class="savane-vitrine-facet-bar-wrap" id="savane-vitrine-facet-bar-wrap" hidden>' +
    '<nav class="savane-vitrine-facet-bar" id="savane-vitrine-facet-bar" aria-label="Filtros do catálogo">' +
    '<div class="savane-filter-rail savane-vitrine-facet-rail">' +
    inner +
    '</div></nav>' +
    '<div class="savane-filter-rail-active savane-vitrine-facet-rail-active" id="savane-vitrine-facet-rail-active" hidden aria-label="Filtros selecionados"></div>' +
    '</div>'
  );
}

export function buildSavaneFilterSheetHtml(skin = '') {
  const textureTab = savaneFacetTextureUiLabel(skin);
  const linhaTab =
    skin === 'alfagres'
      ? ''
      : '<button type="button" class="savane-filter-sheet-tab" role="tab" data-savane-filter-group="linha">Linha</button>';
  return `
  <div class="savane-filter-sheet" id="savane-filter-sheet" aria-hidden="true" hidden>
    <div class="savane-filter-sheet-backdrop" id="savane-filter-sheet-backdrop"></div>
    <div class="savane-filter-sheet-panel" role="dialog" aria-labelledby="savane-filter-sheet-title">
      <header class="savane-filter-sheet-head">
        <h2 id="savane-filter-sheet-title">Filtros</h2>
        <button type="button" class="savane-filter-sheet-close" id="savane-filter-sheet-close" aria-label="Fechar">×</button>
      </header>
      <div class="savane-filter-sheet-tabs" id="savane-filter-sheet-tabs" role="tablist" aria-label="Grupos de filtro">
        <button type="button" class="savane-filter-sheet-tab" role="tab" data-savane-filter-group="formato">Formato</button>
        ${linhaTab}
        <button type="button" class="savane-filter-sheet-tab" role="tab" data-savane-filter-group="textura">${textureTab}</button>
        <button type="button" class="savane-filter-sheet-tab" role="tab" data-savane-filter-group="uso">Uso</button>
      </div>
      <p class="savane-filter-panel-hint" id="savane-filter-sheet-hint"></p>
      <div class="savane-filter-tags" id="savane-filter-sheet-tags"></div>
      <footer class="savane-filter-sheet-foot">
        <button type="button" class="btn" id="savane-filter-sheet-clear">Limpar grupo</button>
        <button type="button" class="btn btn-primary" id="savane-filter-sheet-done">Concluir</button>
      </footer>
    </div>
  </div>`;
}

/** JS inlined no HTML gerado (catálogo Savane). */
export function buildSavaneFilterClientJs(meta, copy) {
  const metaJs = JSON.stringify(meta).replace(/</g, '\\u003c');
  const copyJs = JSON.stringify(copy).replace(/</g, '\\u003c');
  return `
    const SAVANE_FILTER_META = ${metaJs};
    const SAVANE_FILTER_COPY = ${copyJs};
    const SAVANE_FILTER_GROUPS = (SAVANE_FILTER_COPY._filterGroups && SAVANE_FILTER_COPY._filterGroups.length)
      ? SAVANE_FILTER_COPY._filterGroups
      : ['formato', 'linha', 'textura', 'uso'];
    let savaneFilterFormato = new Set();
    let savaneFilterLinha = new Set();
    let savaneFilterTextura = new Set();
    let savaneFilterUso = new Set();
    let savaneFilterOpenGroup = 'formato';
    const savaneFilterSets = {
      formato: savaneFilterFormato,
      linha: savaneFilterLinha,
      textura: savaneFilterTextura,
      uso: savaneFilterUso,
    };
    function savaneFilterMediaMobile() {
      return typeof b2bCatalogViewportMobile === 'function'
        ? b2bCatalogViewportMobile()
        : window.matchMedia('(max-width: 720px)').matches;
    }
    function savaneFilterActiveSet(group) {
      return savaneFilterSets[group] || savaneFilterFormato;
    }
    function savaneFilterActiveCount() {
      return savaneFilterFormato.size + savaneFilterLinha.size + savaneFilterTextura.size + savaneFilterUso.size;
    }
    function savaneFilterAnyActive() {
      return savaneFilterActiveCount() > 0;
    }
    const B2B_FACET_FILTER_SKINS = ${JSON.stringify(B2B_FACET_FILTER_SKINS_JS)};
    function b2bFacetFiltersEnabled() {
      return B2B_FACET_FILTER_SKINS.indexOf(CATALOG_SKIN) >= 0;
    }
    function savaneRowPassesFacetFilters(row) {
      if (!b2bFacetFiltersEnabled()) return true;
      const fmt = row.dataset.savaneFormato || '';
      const lin = row.dataset.savaneLinha || '';
      const tex = row.dataset.savaneTextura || '';
      const uso = row.dataset.savaneUso || '';
      if (savaneFilterFormato.size && !savaneFilterFormato.has(fmt)) return false;
      if (savaneFilterLinha.size && !savaneFilterLinha.has(lin)) return false;
      if (savaneFilterTextura.size && !savaneFilterTextura.has(tex)) return false;
      if (savaneFilterUso.size) {
        const rowCodes = String(uso || '').split(/\\s+/).filter(Boolean);
        if (!rowCodes.length || !rowCodes.some((c) => savaneFilterUso.has(c))) return false;
      }
      return true;
    }
    function savaneDataAttrs(item) {
      if (!b2bFacetFiltersEnabled()) return '';
      return ' data-savane-formato="' + esc(item.filter_fmt || '') + '"' +
        ' data-savane-linha="' + esc(item.filter_linha || '') + '"' +
        ' data-savane-textura="' + esc(item.filter_textura || '') + '"' +
        ' data-savane-uso="' + esc(item.filter_uso || '') + '"';
    }
    function savaneFilterMetaList(group) {
      const key = group === 'linha' ? 'linhas' : group === 'uso' ? 'usos' : group === 'textura' ? 'texturas' : 'formatos';
      return (SAVANE_FILTER_META && SAVANE_FILTER_META[key]) || [];
    }
    function savaneFormatoSection(id) {
      const m = String(id || '').match(/(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/i);
      if (!m) return 'outro';
      return Number(m[1]) === Number(m[2]) ? 'quadrado' : 'retangular';
    }
    function savaneFormatoSectionLabel(sec) {
      if (sec === 'quadrado') return 'Quadrado';
      if (sec === 'retangular') return 'Retangular';
      return 'Outros formatos';
    }
    const SAVANE_FORMATO_RULER_KEYS = { '27x113': 1, '18x113': 1, '56x113': 1 };
    function savaneFormatoSortMeta(id) {
      const m = String(id || '').match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/i);
      if (!m) {
        return {
          ruler: false,
          minSide: Number.POSITIVE_INFINITY,
          maxSide: Number.POSITIVE_INFINITY,
          area: Number.POSITIVE_INFINITY,
        };
      }
      const w = Number(m[1]);
      const h = Number(m[2]);
      const minSide = Math.min(w, h);
      const maxSide = Math.max(w, h);
      const ratio = maxSide / minSide;
      const fmtKey = w + 'x' + h;
      const ruler = ratio > 3 || Object.prototype.hasOwnProperty.call(SAVANE_FORMATO_RULER_KEYS, fmtKey);
      return { ruler, minSide, maxSide, area: w * h };
    }
    function savaneFilterSortFormatoList(list) {
      return [...list].sort((a, b) => {
        const ka = savaneFormatoSortMeta(a.id);
        const kb = savaneFormatoSortMeta(b.id);
        if (ka.ruler !== kb.ruler) return ka.ruler ? -1 : 1;
        if (ka.minSide !== kb.minSide) return ka.minSide - kb.minSide;
        if (ka.maxSide !== kb.maxSide) return ka.maxSide - kb.maxSide;
        if (ka.area !== kb.area) return ka.area - kb.area;
        return String(a.label || '').localeCompare(String(b.label || ''), 'pt-BR');
      });
    }
    function savaneFilterTagLabel(group, id) {
      const list = savaneFilterMetaList(group);
      const hit = list.find((e) => e.id === id);
      if (!hit) return String(id || '');
      if (group === 'uso') return hit.code || hit.badge || hit.label;
      return hit.label || id;
    }
    function savaneFilterUsoLegendTagHtml(entry, on) {
      const badge = entry.badge || entry.code || entry.id;
      const detail = entry.detail || entry.label || '';
      return '<button type="button" class="savane-filter-tag savane-filter-tag--legend' + (on ? ' is-on' : '') + '" data-savane-tag="' + esc(entry.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="savane-filter-tag-badge" aria-hidden="true">' + esc(badge) + '</span>' +
        '<span class="savane-filter-tag-copy">' + esc(detail) + '</span>' +
        '</button>';
    }
    function savaneVitrineFacetBarEnabled() {
      return (
        document.documentElement.getAttribute('data-savane-layout') === 'vitrine' &&
        document.documentElement.getAttribute('data-skin') === 'savane' &&
        typeof b2bCatalogViewportMobile === 'function' &&
        !b2bCatalogViewportMobile()
      );
    }
    function savaneFilterSyncFacetBarVisibility() {
      const wrap = document.getElementById('savane-vitrine-facet-bar-wrap');
      if (!wrap) return;
      const on = savaneVitrineFacetBarEnabled();
      wrap.hidden = !on;
      document.documentElement.classList.toggle('savane-vitrine-facet-bar-on', on);
      if (on) savaneSyncSidebarTop();
    }
    function savaneFilterRenderRailActiveBadges() {
      const chipHtml = savaneFilterBuildRailActiveChipHtml();
      const targets = [
        document.getElementById('savane-filter-rail-active'),
        document.getElementById('savane-vitrine-facet-rail-active'),
      ].filter(Boolean);
      if (!targets.length) return;
      for (const el of targets) {
        el.hidden = !chipHtml;
        el.innerHTML = chipHtml || '';
      }
    }
    function savaneFilterBuildRailActiveChipHtml() {
      const chips = [];
      for (const group of SAVANE_FILTER_GROUPS) {
        const set = savaneFilterActiveSet(group);
        for (const id of set) {
          chips.push({ group, id, label: savaneFilterTagLabel(group, id) });
        }
      }
      if (typeof regimeState !== 'undefined' && regimeState && regimeState.enabled) {
        chips.push({ group: 'regime', id: 'on', label: 'Suframa' });
      }
      const com = typeof descontoComercialPct !== 'undefined' ? descontoComercialPct : 0;
      const inc = typeof descontoIncentivoPct === 'function' ? descontoIncentivoPct() : 0;
      if (com > 0) chips.push({ group: 'desconto', id: 'comercial', label: 'Desc. ' + fmtDecimal(com, 1) + '%' });
      if (inc > 0) chips.push({ group: 'desconto', id: 'suframa', label: 'Suframa ' + fmtDecimal(inc, 1) + '%' });
      if (!chips.length) return '';
      return chips
        .map(
          (c) =>
            '<button type="button" class="savane-filter-rail-chip" data-savane-rail-chip-group="' +
            esc(c.group) +
            '" data-savane-rail-chip-id="' +
            esc(c.id) +
            '" aria-label="Remover filtro ' +
            esc(c.label) +
            '">' +
            '<span class="savane-filter-rail-chip-label">' +
            esc(c.label) +
            '</span>' +
            '<span class="savane-filter-rail-chip-x" aria-hidden="true">×</span>' +
            '</button>',
        )
        .join('');
    }
    function savaneFilterRemoveRailChip(group, id) {
      if (group === 'regime') {
        if (typeof regimeState !== 'undefined' && regimeState) {
          regimeState.enabled = false;
          if (typeof commitRegimeChange === 'function') commitRegimeChange();
          if (typeof populateRegimeDialogForm === 'function') populateRegimeDialogForm();
          if (typeof syncRegimeDialogUi === 'function') syncRegimeDialogUi();
        }
        savaneFilterUpdateSidebarSummary();
        applySearch(document.getElementById('search')?.value || '');
        return;
      }
      if (group === 'desconto') {
        if (id === 'comercial' && typeof setDesconto === 'function') setDesconto(0);
        savaneFilterUpdateSidebarSummary();
        return;
      }
      const set = savaneFilterActiveSet(group);
      if (set.has(id)) set.delete(id);
      savaneFilterSyncPanelUi(savaneFilterOpenGroup || group);
      savaneFilterUpdateSidebarSummary();
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterRenderTags(container, group) {
      if (!container) return;
      container.classList.toggle('savane-filter-tags--uso-legend', group === 'uso');
      container.classList.toggle('savane-filter-tags--grid', group !== 'uso');
      const selected = savaneFilterActiveSet(group);
      let list = savaneFilterMetaList(group);
      if (group === 'formato') list = savaneFilterSortFormatoList(list);
      let lastSec = null;
      container.innerHTML = list.map((entry) => {
        let head = '';
        if (group === 'formato') {
          const sec = savaneFormatoSection(entry.id);
          if (sec !== lastSec) {
            lastSec = sec;
            head = '<p class="savane-filter-section-label">' + esc(savaneFormatoSectionLabel(sec)) + '</p>';
          }
        }
        const on = selected.has(entry.id);
        if (group === 'uso') {
          return head + savaneFilterUsoLegendTagHtml(entry, on);
        }
        return head + '<button type="button" class="savane-filter-tag' + (on ? ' is-on' : '') + '" data-savane-tag="' + esc(entry.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(entry.label) + '</button>';
      }).join('');
    }
    function savaneFilterSidebarFilterLabels() {
      const out = [];
      const map = [
        ['formato', savaneFilterFormato, 'formatos'],
        ['linha', savaneFilterLinha, 'linhas'],
        ['textura', savaneFilterTextura, 'texturas'],
        ['uso', savaneFilterUso, 'usos'],
      ].filter(([group]) => SAVANE_FILTER_GROUPS.indexOf(group) >= 0);
      for (const [, set, metaKey] of map) {
        if (!set.size) continue;
        const list = (SAVANE_FILTER_META && SAVANE_FILTER_META[metaKey]) || [];
        const labels = [...set].map((id) => {
          const hit = list.find((e) => e.id === id);
          if (!hit) return id;
          if (metaKey === 'usos') return hit.code || hit.badge || hit.label;
          return hit.label;
        });
        if (labels.length) out.push(labels.join(', '));
      }
      return out;
    }
    function savaneFilterUpdateSidebarSummary() {
      const filtEl = document.getElementById('savane-filter-active-summary');
      if (filtEl) {
        const parts = savaneFilterSidebarFilterLabels();
        if (parts.length) {
          filtEl.hidden = false;
          filtEl.textContent = 'Filtros ativos: ' + parts.join(' · ');
        } else {
          filtEl.hidden = true;
          filtEl.textContent = '';
        }
      }
      const discEl = document.getElementById('savane-filter-discount-summary');
      if (discEl && typeof descontoAcumuladoPct === 'function') {
        const com = typeof descontoComercialPct !== 'undefined' ? descontoComercialPct : 0;
        const inc = typeof descontoIncentivoPct === 'function' ? descontoIncentivoPct() : 0;
        const acum = descontoAcumuladoPct();
        if (com > 0 || inc > 0) {
          discEl.hidden = false;
          let txt = 'Descontos: comercial ' + fmtDecimal(com, 2) + '%';
          if (inc > 0) txt += ' · Suframa ' + fmtDecimal(inc, 2) + '%';
          txt += ' (acumulado ' + fmtDecimal(acum, 2) + '%)';
          discEl.textContent = txt;
        } else {
          discEl.hidden = true;
          discEl.textContent = '';
        }
      }
      savaneFilterUpdateRailState();
    }
    function savaneFilterSyncPanelUi(group) {
      const copy = (SAVANE_FILTER_COPY && SAVANE_FILTER_COPY[group]) || { title: 'Filtros', hint: '' };
      const title =
        group === 'clear'
          ? 'Limpar filtros'
          : group === 'desconto'
            ? 'Desconto comercial'
            : group === 'regime'
              ? 'Regime Suframa'
              : (copy.title || 'Filtros');
      const texWord = (SAVANE_FILTER_COPY && SAVANE_FILTER_COPY._clearHintTextureWord) || 'textura';
      const hint = group === 'clear'
        ? ('Remove todas as escolhas de formato, linha, ' + texWord + ' e uso.')
        : group === 'desconto'
          ? 'Percentual negociado com a marca. Soma com o incentivo Suframa quando o regime estiver ativo.'
          : group === 'regime'
            ? 'Incentivo fiscal para compradores na ZFM, ALC ou Amazônia Ocidental. Ajuste UF, destino e regime tributário.'
            : (copy.hint || '');
      const panel = document.getElementById('savane-filter-panel');
      const sheet = document.getElementById('savane-filter-sheet');
      const titlePanel = document.getElementById('savane-filter-panel-title');
      const titleSheet = document.getElementById('savane-filter-sheet-title');
      if (titlePanel) titlePanel.textContent = title;
      if (titleSheet) titleSheet.textContent = title;
      const hintPanel = document.getElementById('savane-filter-panel-hint');
      const hintSheet = document.getElementById('savane-filter-sheet-hint');
      if (hintPanel) hintPanel.textContent = hint;
      if (hintSheet) hintSheet.textContent = hint;
      const deskTags = document.getElementById('savane-filter-tags');
      const descontoBody = document.getElementById('savane-filter-desconto-body');
      const regimeBody = document.getElementById('savane-filter-regime-body');
      const actions = document.querySelector('#savane-filter-panel .savane-filter-panel-actions');
      if (group === 'desconto') {
        if (descontoBody) descontoBody.hidden = false;
        if (regimeBody) regimeBody.hidden = true;
        if (deskTags) {
          deskTags.innerHTML = '';
          deskTags.hidden = true;
        }
        if (actions) actions.hidden = true;
        savaneFilterUpdateSidebarSummary();
      } else if (group === 'regime') {
        if (regimeBody) regimeBody.hidden = false;
        if (descontoBody) descontoBody.hidden = true;
        if (deskTags) {
          deskTags.innerHTML = '';
          deskTags.hidden = true;
        }
        if (actions) actions.hidden = true;
        if (typeof populateRegimeDialogForm === 'function') populateRegimeDialogForm();
        if (typeof syncRegimeDialogUi === 'function') syncRegimeDialogUi();
      } else if (group === 'clear') {
        if (descontoBody) descontoBody.hidden = true;
        if (regimeBody) regimeBody.hidden = true;
        if (deskTags) {
          deskTags.hidden = false;
          deskTags.innerHTML = '<button type="button" class="savane-filter-tag savane-filter-clear-all-btn" data-savane-clear-all="1">Limpar tudo agora</button>';
        }
        if (actions) actions.hidden = true;
      } else {
        if (descontoBody) descontoBody.hidden = true;
        if (regimeBody) regimeBody.hidden = true;
        if (deskTags) deskTags.hidden = false;
        if (actions) actions.hidden = false;
        savaneFilterRenderTags(deskTags, group);
      }
      savaneFilterRenderTags(document.getElementById('savane-filter-sheet-tags'), group);
      if (panel) panel.dataset.group = group;
      if (sheet) sheet.dataset.group = group;
      document.querySelectorAll('.savane-filter-sheet-tab[data-savane-filter-group]').forEach((tab) => {
        const g = tab.getAttribute('data-savane-filter-group');
        tab.classList.toggle('is-active', g === group);
        tab.classList.toggle('is-on', savaneFilterActiveSet(g).size > 0);
        tab.setAttribute('aria-selected', g === group ? 'true' : 'false');
      });
      const formatoGuide = document.getElementById('b2b-formato-guide');
      if (formatoGuide) {
        formatoGuide.hidden = group !== 'formato';
      }
    }
    function savaneFilterUpdateRailState() {
      document.querySelectorAll('.savane-filter-rail-btn[data-savane-filter-group]').forEach((btn) => {
        const g = btn.getAttribute('data-savane-filter-group');
        if (g === 'clear') {
          btn.classList.toggle('is-active', savaneFilterAnyActive());
          return;
        }
        if (g === 'regime') {
          const on = typeof regimeState !== 'undefined' && regimeState && regimeState.enabled;
          btn.classList.toggle('is-active', !!on);
          return;
        }
        if (g === 'desconto') {
          const com = typeof descontoComercialPct !== 'undefined' ? descontoComercialPct : 0;
          const inc = typeof descontoIncentivoPct === 'function' ? descontoIncentivoPct() : 0;
          btn.classList.toggle('is-active', com > 0 || inc > 0);
          btn.classList.toggle('is-open', g === savaneFilterOpenGroup);
          return;
        }
        if (g === 'tour') return;
        const set = savaneFilterActiveSet(g);
        btn.classList.toggle('is-active', set.size > 0);
        btn.classList.toggle('is-open', g === savaneFilterOpenGroup);
      });
      const badge = document.getElementById('savane-filter-toolbar-badge');
      const clearBtn = document.getElementById('savane-filter-toolbar-clear');
      const n = savaneFilterActiveCount();
      if (badge) {
        if (n > 0) {
          badge.hidden = false;
          badge.textContent = String(n);
        } else {
          badge.hidden = true;
        }
      }
      if (clearBtn) clearBtn.classList.toggle('is-active', n > 0);
      savaneFilterRenderRailActiveBadges();
    }
    function savaneSyncSidebarTop() {
      const masthead =
        document.getElementById('b2b-facet-masthead-wrap') ||
        document.querySelector('.savane-masthead');
      let h = 0;
      if (masthead) h = Math.max(h, Math.round(masthead.getBoundingClientRect().bottom));
      const facetWrap = document.getElementById('savane-vitrine-facet-bar-wrap');
      if (facetWrap && !facetWrap.hidden) {
        h = Math.max(h, Math.round(facetWrap.getBoundingClientRect().bottom));
      } else if (masthead) {
        h = Math.max(0, Math.round(masthead.getBoundingClientRect().height));
      }
      const tool = document.querySelector('#app-shell .wrap.savane-wrap-with-filters > .toolbar');
      if (facetWrap && !facetWrap.hidden && tool) {
        h = Math.max(h, Math.round(tool.getBoundingClientRect().bottom));
      }
      document.documentElement.style.setProperty('--savane-masthead-h', h + 'px');
    }
    function savaneFilterCloseLevel2Panel() {
      document.getElementById('savane-filter-sidebar')?.classList.remove('is-level2-open');
      savaneFilterUpdateRailState();
    }
    function savaneFilterBackdropClick() {
      const side = document.getElementById('savane-filter-sidebar');
      if (savaneFilterMediaMobile() && side?.classList.contains('is-level2-open')) {
        savaneFilterCloseLevel2Panel();
        return;
      }
      savaneCloseFilterMenu();
    }
    function savaneFilterOpenDesktop(group) {
      savaneFilterOpenGroup = group;
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      document.getElementById('savane-filter-sidebar')?.classList.add('is-level2-open');
    }
    function savaneFilterClearFromRail() {
      if (!savaneFilterAnyActive()) return;
      savaneFilterClearAll();
      savaneFilterOpenGroup = 'formato';
      document.getElementById('savane-filter-sidebar')?.classList.remove('is-level2-open');
    }
    function savaneFilterHoverDesktopGroup(group) {
      if (savaneFilterMediaMobile()) return;
      if (group === 'clear' || group === 'tour') {
        document.getElementById('savane-filter-sidebar')?.classList.remove('is-level2-open');
        return;
      }
      if (group === 'desconto' || group === 'regime') {
        savaneFilterOpenDesktop(group);
        return;
      }
      savaneFilterOpenGroup = group;
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      document.getElementById('savane-filter-sidebar')?.classList.add('is-level2-open');
    }
    function savaneFilterCollapseDesktopSidebar() {
      if (savaneFilterMediaMobile()) return;
      document.getElementById('savane-filter-sidebar')?.classList.remove('is-level2-open');
    }
    function savaneFilterSyncMenuTriggers(open) {
      const btn = document.getElementById('savane-masthead-menu-btn');
      const edge = document.getElementById('savane-filter-edge-open');
      const fab = document.getElementById('b2b-facet-filter-fab');
      btn?.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn?.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu de filtros');
      btn?.classList.toggle('is-open', open);
      edge?.setAttribute('aria-expanded', open ? 'true' : 'false');
      edge?.classList.toggle('is-sidebar-open', open);
      fab?.setAttribute('aria-expanded', open ? 'true' : 'false');
      fab?.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu de filtros');
      fab?.classList.toggle('is-menu-open', open);
      document.body.classList.toggle('savane-filter-menu-open', open && savaneFilterMediaMobile());
    }
    function initB2bFacetFilterFab() {
      const fab = document.getElementById('b2b-facet-filter-fab');
      const menuBtn = document.getElementById('savane-masthead-menu-btn');
      if (!fab || !menuBtn || !b2bFacetFiltersEnabled()) return;
      fab.hidden = false;
      const syncFabVisibility = (visible) => {
        fab.classList.toggle('is-visible', visible);
      };
      if (typeof IntersectionObserver !== 'function') {
        syncFabVisibility(true);
      } else {
        const obs = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            syncFabVisibility(!entry.isIntersecting);
          },
          { threshold: 0, root: null, rootMargin: '0px' },
        );
        obs.observe(menuBtn);
        window.addEventListener(
          'resize',
          () => {
            syncFabVisibility(menuBtn.getBoundingClientRect().bottom < 0);
          },
          { passive: true },
        );
        window.addEventListener(
          'scroll',
          () => {
            syncFabVisibility(menuBtn.getBoundingClientRect().bottom < 0);
          },
          { passive: true },
        );
      }
      fab.addEventListener('click', () => savaneToggleFilterMenu());
    }
    function initSavaneFilterSidebarSwipe() {
      const side = document.getElementById('savane-filter-sidebar');
      if (!side) return;
      let startX = 0;
      let startY = 0;
      let startT = 0;
      let tracking = false;
      let dragging = false;
      const SWIPE_MIN_PX = 56;
      const SWIPE_MIN_VEL = 0.35;
      const HORIZ_RATIO = 1.35;

      side.addEventListener(
        'touchstart',
        (e) => {
          if (!savaneFilterMediaMobile()) return;
          if (!side.classList.contains('is-menu-open')) return;
          if (e.touches.length !== 1) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          startT = Date.now();
          tracking = true;
          dragging = false;
        },
        { passive: true },
      );

      side.addEventListener(
        'touchmove',
        (e) => {
          if (!tracking || !savaneFilterMediaMobile()) return;
          const x = e.touches[0].clientX;
          const y = e.touches[0].clientY;
          const dx = x - startX;
          const dy = y - startY;
          if (!dragging) {
            if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
            if (Math.abs(dx) < Math.abs(dy) * HORIZ_RATIO) {
              tracking = false;
              return;
            }
            if (dx > 4) {
              tracking = false;
              return;
            }
            dragging = true;
            side.classList.add('is-swipe-dragging');
          }
          if (!dragging) return;
          const tx = Math.min(0, Math.max(dx, -side.offsetWidth));
          side.style.transform = 'translateX(' + tx + 'px)';
          const fade = Math.max(0, 1 + tx / Math.max(side.offsetWidth, 1));
          side.style.opacity = String(fade);
          e.preventDefault();
        },
        { passive: false },
      );

      const endSwipe = (e) => {
        if (!tracking && !dragging) return;
        const wasDragging = dragging;
        tracking = false;
        dragging = false;
        if (!wasDragging) return;
        const x = e.changedTouches[0].clientX;
        const dx = x - startX;
        const dt = Math.max(Date.now() - startT, 1);
        const vel = -dx / dt;
        savaneFilterSidebarResetSwipeTransform();
        if (dx < -SWIPE_MIN_PX || (dx < -24 && vel > SWIPE_MIN_VEL)) savaneCloseFilterMenu();
      };

      side.addEventListener('touchend', endSwipe, { passive: true });
      side.addEventListener('touchcancel', () => {
        tracking = false;
        if (dragging) savaneFilterSidebarResetSwipeTransform();
        dragging = false;
      });
    }
    function savaneFilterSidebarResetSwipeTransform() {
      const side = document.getElementById('savane-filter-sidebar');
      if (!side) return;
      side.style.transform = '';
      side.style.opacity = '';
      side.classList.remove('is-swipe-dragging');
    }
    function savaneToggleFilterMenu(forceOpen) {
      const side = document.getElementById('savane-filter-sidebar');
      const backdrop = document.getElementById('savane-filter-backdrop');
      if (!side) return;
      const open = forceOpen != null ? forceOpen : !side.classList.contains('is-menu-open');
      if (!open) savaneFilterSidebarResetSwipeTransform();
      side.classList.toggle('is-menu-open', open);
      side.setAttribute('aria-hidden', open ? 'false' : 'true');
      savaneFilterSyncMenuTriggers(open);
      if (backdrop) {
        backdrop.hidden = !open;
        backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      if (!open) {
        side.classList.remove('is-level2-open');
        if (savaneFilterMediaMobile()) savaneFilterCloseSheet();
      } else savaneSyncSidebarTop();
    }
    function savaneCloseFilterMenu() {
      savaneToggleFilterMenu(false);
    }
    function savaneFilterOpenSheet(group) {
      savaneFilterOpenGroup = group;
      const sheet = document.getElementById('savane-filter-sheet');
      if (sheet) {
        sheet.hidden = false;
        sheet.setAttribute('aria-hidden', 'false');
        document.body.classList.add('savane-filter-sheet-open');
        savaneFilterSyncPanelUi(group);
      }
      savaneFilterUpdateRailState();
    }
    function savaneFilterCloseSheet() {
      const sheet = document.getElementById('savane-filter-sheet');
      if (sheet) {
        sheet.hidden = true;
        sheet.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('savane-filter-sheet-open');
      savaneFilterUpdateRailState();
    }
    function savaneFilterClearAll() {
      savaneFilterFormato.clear();
      savaneFilterLinha.clear();
      savaneFilterTextura.clear();
      savaneFilterUso.clear();
      savaneFilterSyncPanelUi(savaneFilterOpenGroup);
      savaneFilterUpdateRailState();
      savaneFilterUpdateSidebarSummary();
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterClearGroup() {
      const group = savaneFilterOpenGroup;
      savaneFilterActiveSet(group).clear();
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      savaneFilterUpdateSidebarSummary();
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterToggleTag(group, id) {
      const set = savaneFilterActiveSet(group);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      savaneFilterUpdateSidebarSummary();
      applySearch(document.getElementById('search')?.value || '');
    }
    function initSavaneFilters() {
      if (!b2bFacetFiltersEnabled() || !SAVANE_FILTER_META) return;
      savaneSyncSidebarTop();
      window.addEventListener('resize', savaneSyncSidebarTop);
      const mastheadWrap = document.getElementById('b2b-facet-masthead-wrap');
      if (mastheadWrap && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => savaneSyncSidebarTop()).observe(mastheadWrap);
      }
      savaneFilterSyncPanelUi('formato');
      savaneFilterUpdateRailState();
      savaneFilterUpdateSidebarSummary();
      const side = document.getElementById('savane-filter-sidebar');
      const rail = document.getElementById('savane-filter-rail');
      document.getElementById('savane-masthead-menu-btn')?.addEventListener('click', () => savaneToggleFilterMenu());
      document.getElementById('savane-filter-edge-open')?.addEventListener('click', () => savaneToggleFilterMenu());
      const backdropEl = document.getElementById('savane-filter-backdrop');
      backdropEl?.addEventListener('click', savaneFilterBackdropClick);
      backdropEl?.addEventListener('touchend', (e) => {
        if (!savaneFilterMediaMobile()) return;
        e.preventDefault();
        savaneFilterBackdropClick();
      }, { passive: false });
      document.getElementById('savane-filter-mobile-close')?.addEventListener('click', (e) => {
        e.preventDefault();
        savaneCloseFilterMenu();
      });
      document.getElementById('savane-filter-panel-back')?.addEventListener('click', (e) => {
        e.preventDefault();
        savaneFilterCloseLevel2Panel();
      });
      const menuBtn = document.getElementById('savane-masthead-menu-btn');
      document.addEventListener('pointerdown', (e) => {
        if (!side?.classList.contains('is-menu-open')) return;
        if (!savaneFilterMediaMobile()) return;
        const t = e.target;
        if (side.contains(t)) return;
        if (menuBtn?.contains(t)) return;
        if (document.getElementById('b2b-facet-filter-fab')?.contains(t)) return;
        savaneCloseFilterMenu();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const sideOpen = document.getElementById('savane-filter-sidebar')?.classList.contains('is-menu-open');
        if (sideOpen) savaneCloseFilterMenu();
        else if (savaneFilterMediaMobile()) savaneFilterCloseSheet();
      });
      side?.addEventListener('mouseleave', () => {
        savaneFilterCollapseDesktopSidebar();
      });
      rail?.addEventListener('mouseover', (e) => {
        const btn = e.target.closest('[data-savane-filter-group]');
        if (!btn || savaneFilterMediaMobile() || savaneVitrineFacetBarEnabled()) return;
        savaneFilterHoverDesktopGroup(btn.getAttribute('data-savane-filter-group'));
      });
      function savaneFilterOnRailChipClick(e) {
        const chip = e.target.closest('[data-savane-rail-chip-group]');
        if (!chip) return;
        e.preventDefault();
        savaneFilterRemoveRailChip(
          chip.getAttribute('data-savane-rail-chip-group'),
          chip.getAttribute('data-savane-rail-chip-id'),
        );
      }
      document.getElementById('savane-filter-rail-active')?.addEventListener('click', savaneFilterOnRailChipClick);
      document.getElementById('savane-vitrine-facet-rail-active')?.addEventListener('click', savaneFilterOnRailChipClick);
      function savaneFilterOnRailBtnClick(e, opts) {
        opts = opts || {};
        const btn = e.target.closest('[data-savane-clear-all]');
        if (btn) {
          savaneFilterClearAll();
          return;
        }
        const groupBtn = e.target.closest('.savane-filter-rail-btn[data-savane-filter-group]');
        if (!groupBtn) return;
        const group = groupBtn.getAttribute('data-savane-filter-group');
        if (group === 'clear') {
          e.preventDefault();
          savaneFilterClearFromRail();
          return;
        }
        if (group === 'regime') {
          e.preventDefault();
          if (typeof openRegimeDialog === 'function') {
            openRegimeDialog('edit');
          } else {
            savaneFilterOpenDesktop('regime');
          }
          return;
        }
        if (group === 'tour') {
          e.preventDefault();
          savaneCloseFilterMenu();
          if (typeof window.startCatalogTourFromMenu === 'function') window.startCatalogTourFromMenu();
          return;
        }
        if (group === 'desconto') {
          e.preventDefault();
          savaneFilterOpenDesktop(group);
          return;
        }
        if (savaneFilterMediaMobile()) {
          savaneFilterOpenDesktop(group);
          return;
        }
        if (opts.vitrineFacetBar && savaneVitrineFacetBarEnabled()) {
          e.preventDefault();
          savaneToggleFilterMenu(true);
          savaneFilterOpenDesktop(group);
        }
      }
      rail?.addEventListener('click', (e) => savaneFilterOnRailBtnClick(e, { vitrineFacetBar: false }));
      document
        .querySelector('#savane-vitrine-facet-bar .savane-vitrine-facet-rail')
        ?.addEventListener('click', (e) => savaneFilterOnRailBtnClick(e, { vitrineFacetBar: true }));
      window.addEventListener('resize', savaneFilterSyncFacetBarVisibility, { passive: true });
      savaneFilterSyncFacetBarVisibility();
      document.getElementById('savane-filter-sheet-tabs')?.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-savane-filter-group]');
        if (!tab) return;
        savaneFilterOpenDesktop(tab.getAttribute('data-savane-filter-group'));
      });
      document.getElementById('savane-filter-clear-group')?.addEventListener('click', savaneFilterClearGroup);
      document.getElementById('savane-filter-tags')?.addEventListener('click', (e) => {
        if (e.target.closest('[data-savane-clear-all]')) {
          savaneFilterClearAll();
          return;
        }
        const tag = e.target.closest('[data-savane-tag]');
        if (!tag) return;
        savaneFilterToggleTag(savaneFilterOpenGroup, tag.getAttribute('data-savane-tag'));
      });
      document.getElementById('savane-filter-sheet-tags')?.addEventListener('click', (e) => {
        const tag = e.target.closest('[data-savane-tag]');
        if (!tag) return;
        savaneFilterToggleTag(savaneFilterOpenGroup, tag.getAttribute('data-savane-tag'));
      });
      document.getElementById('savane-filter-sheet-close')?.addEventListener('click', savaneFilterCloseSheet);
      document.getElementById('savane-filter-sheet-backdrop')?.addEventListener('click', savaneFilterCloseSheet);
      document.getElementById('savane-filter-sheet-done')?.addEventListener('click', savaneFilterCloseSheet);
      document.getElementById('savane-filter-sheet-clear')?.addEventListener('click', savaneFilterClearGroup);
      initB2bFacetFilterFab();
      initSavaneFilterSidebarSwipe();
    }
  `;
}

/** CSS em savaneBrand — export só títulos dos grupos para JS */
export function savaneFilterGroupCopy(skin = '') {
  const textureTitle = savaneFacetTextureUiLabel(skin);
  const textureHint =
    skin === 'savane'
      ? 'Tipologia Savane (ex.: Brilhante, Acetinado, Rústicos) — como no site oficial; não altera a ordem da lista.'
      : 'Rótulos do fabricante (não altera a ordem da lista).';
  const clearTextureWord = skin === 'savane' ? 'tipologia' : 'textura';
  const linhaHint =
    skin === 'rocha'
      ? 'Linhas de design do portal (Cimento, Mármore, Madeira, …) — como em portalgruporocha.com.br.'
      : 'Bold ou Retificada — conforme classificação do catálogo.';
  const usoHint =
    skin === 'alfagres'
      ? 'Classes institucionais Alfagrês (1 a 5) — um badge por produto (regra «quem pode mais, pode menos»).'
      : 'Código NBR ou texto do fabricante, quando existir.';
  const texturaHintAlfagres =
    skin === 'alfagres'
      ? 'Linhas visuais do site (Madeira, Marmorizada, Granilhada, …) — não confundir com Mate/Brilhante superficial.'
      : textureHint;
  const out = {
    formato: { title: 'Formato', hint: 'Marque um ou vários formatos (ex.: 90×90, 45×45).' },
    textura: { title: textureTitle, hint: texturaHintAlfagres },
    _clearHintTextureWord: clearTextureWord,
    uso: { title: 'Local de uso', hint: usoHint },
  };
  if (skin !== 'alfagres') {
    out.linha = { title: 'Linha', hint: linhaHint };
  } else {
    out._filterGroups = ['formato', 'textura', 'uso'];
  }
  return out;
}