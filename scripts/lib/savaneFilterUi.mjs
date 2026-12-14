/**
 * HTML + JS cliente — filtros Savane (rail desktop / bottom mobile).
 */

export function buildSavaneFilterRailHtml() {
  return `
  <nav class="savane-filter-rail" id="savane-filter-rail" aria-label="Filtros do catálogo">
    <button type="button" class="savane-filter-rail-btn" data-savane-filter-group="clear" title="Limpar filtros" aria-label="Limpar filtros">
      <span class="savane-filter-rail-ico" aria-hidden="true">◎</span>
    </button>
    <button type="button" class="savane-filter-rail-btn" data-savane-filter-group="formato" title="Formato" aria-label="Filtrar por formato">
      <span class="savane-filter-rail-ico" aria-hidden="true">▦</span>
    </button>
    <button type="button" class="savane-filter-rail-btn" data-savane-filter-group="linha" title="Acabamento Bold / Retificada" aria-label="Filtrar acabamento">
      <span class="savane-filter-rail-ico" aria-hidden="true">◆</span>
    </button>
    <button type="button" class="savane-filter-rail-btn" data-savane-filter-group="textura" title="Textura" aria-label="Filtrar textura">
      <span class="savane-filter-rail-ico" aria-hidden="true">◇</span>
    </button>
    <button type="button" class="savane-filter-rail-btn" data-savane-filter-group="uso" title="Local de uso (NBR)" aria-label="Filtrar local de uso">
      <span class="savane-filter-rail-ico" aria-hidden="true">◉</span>
    </button>
  </nav>
  <aside class="savane-filter-panel" id="savane-filter-panel" aria-labelledby="savane-filter-panel-title" hidden>
    <header class="savane-filter-panel-head">
      <h2 class="savane-filter-panel-title" id="savane-filter-panel-title">Filtros</h2>
      <button type="button" class="savane-filter-panel-close" id="savane-filter-panel-close" aria-label="Fechar painel">×</button>
    </header>
    <p class="savane-filter-panel-hint" id="savane-filter-panel-hint"></p>
    <div class="savane-filter-tags" id="savane-filter-tags" role="group"></div>
    <div class="savane-filter-panel-actions">
      <button type="button" class="btn savane-filter-clear-group" id="savane-filter-clear-group">Limpar grupo</button>
    </div>
  </aside>`;
}

export function buildSavaneFilterMobileHtml() {
  return `
  <nav class="savane-filter-bottom" id="savane-filter-bottom" aria-label="Filtros">
    <button type="button" class="savane-filter-bottom-btn" data-savane-filter-group="formato"><span>Formato</span></button>
    <button type="button" class="savane-filter-bottom-btn" data-savane-filter-group="linha"><span>Acab.</span></button>
    <button type="button" class="savane-filter-bottom-btn" data-savane-filter-group="textura"><span>Textura</span></button>
    <button type="button" class="savane-filter-bottom-btn" data-savane-filter-group="uso"><span>Uso</span></button>
    <button type="button" class="savane-filter-bottom-btn" data-savane-filter-group="clear"><span>Limpar</span></button>
  </nav>
  <div class="savane-filter-sheet" id="savane-filter-sheet" aria-hidden="true" hidden>
    <div class="savane-filter-sheet-backdrop" id="savane-filter-sheet-backdrop"></div>
    <div class="savane-filter-sheet-panel" role="dialog" aria-labelledby="savane-filter-sheet-title">
      <header class="savane-filter-sheet-head">
        <h2 id="savane-filter-sheet-title">Filtros</h2>
        <button type="button" class="savane-filter-sheet-close" id="savane-filter-sheet-close" aria-label="Fechar">×</button>
      </header>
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
      return window.matchMedia('(max-width: 720px)').matches;
    }
    function savaneFilterActiveSet(group) {
      return savaneFilterSets[group] || savaneFilterFormato;
    }
    function savaneFilterAnyActive() {
      return savaneFilterFormato.size + savaneFilterLinha.size + savaneFilterTextura.size + savaneFilterUso.size > 0;
    }
    function savaneRowPassesFacetFilters(row) {
      if (CATALOG_SKIN !== 'savane') return true;
      const fmt = row.dataset.savaneFormato || '';
      const lin = row.dataset.savaneLinha || '';
      const tex = row.dataset.savaneTextura || '';
      const uso = row.dataset.savaneUso || '';
      if (savaneFilterFormato.size && !savaneFilterFormato.has(fmt)) return false;
      if (savaneFilterLinha.size && !savaneFilterLinha.has(lin)) return false;
      if (savaneFilterTextura.size && !savaneFilterTextura.has(tex)) return false;
      if (savaneFilterUso.size && !savaneFilterUso.has(uso)) return false;
      return true;
    }
    function savaneDataAttrs(item) {
      if (CATALOG_SKIN !== 'savane') return '';
      return ' data-savane-formato="' + esc(item.filter_fmt || '') + '"' +
        ' data-savane-linha="' + esc(item.filter_linha || '') + '"' +
        ' data-savane-textura="' + esc(item.filter_textura || '') + '"' +
        ' data-savane-uso="' + esc(item.filter_uso || '') + '"';
    }
    function savaneFilterMetaList(group) {
      const key = group === 'linha' ? 'linhas' : group === 'uso' ? 'usos' : group === 'textura' ? 'texturas' : 'formatos';
      return (SAVANE_FILTER_META && SAVANE_FILTER_META[key]) || [];
    }
    function savaneFilterRenderTags(container, group) {
      if (!container) return;
      const selected = savaneFilterActiveSet(group);
      const list = savaneFilterMetaList(group);
      container.innerHTML = list.map((entry) => {
        const on = selected.has(entry.id);
        return '<button type="button" class="savane-filter-tag' + (on ? ' is-on' : '') + '" data-savane-tag="' + esc(entry.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(entry.label) + '</button>';
      }).join('');
    }
    function savaneFilterSyncPanelUi(group) {
      const copy = (SAVANE_FILTER_COPY && SAVANE_FILTER_COPY[group]) || { title: 'Filtros', hint: '' };
      const title = copy.title || 'Filtros';
      const hint = copy.hint || '';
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
      savaneFilterRenderTags(document.getElementById('savane-filter-tags'), group);
      savaneFilterRenderTags(document.getElementById('savane-filter-sheet-tags'), group);
      if (panel) panel.dataset.group = group;
      if (sheet) sheet.dataset.group = group;
    }
    function savaneFilterUpdateRailState() {
      document.querySelectorAll('.savane-filter-rail-btn[data-savane-filter-group]').forEach((btn) => {
        const g = btn.getAttribute('data-savane-filter-group');
        if (g === 'clear') {
          btn.classList.toggle('is-active', savaneFilterAnyActive());
          return;
        }
        const set = savaneFilterActiveSet(g);
        btn.classList.toggle('is-active', set.size > 0);
        btn.classList.toggle('is-open', g === savaneFilterOpenGroup);
      });
      document.querySelectorAll('.savane-filter-bottom-btn[data-savane-filter-group]').forEach((btn) => {
        const g = btn.getAttribute('data-savane-filter-group');
        if (g === 'clear') {
          btn.classList.toggle('is-active', savaneFilterAnyActive());
          return;
        }
        btn.classList.toggle('is-active', savaneFilterActiveSet(g).size > 0);
      });
    }
    function savaneFilterOpenDesktop(group) {
      savaneFilterOpenGroup = group;
      const panel = document.getElementById('savane-filter-panel');
      if (panel) {
        panel.hidden = false;
        savaneFilterSyncPanelUi(group);
      }
      savaneFilterUpdateRailState();
    }
    function savaneFilterCloseDesktop() {
      const panel = document.getElementById('savane-filter-panel');
      if (panel) panel.hidden = true;
      savaneFilterUpdateRailState();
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
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterClearGroup() {
      const group = savaneFilterOpenGroup;
      savaneFilterActiveSet(group).clear();
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterToggleTag(group, id) {
      const set = savaneFilterActiveSet(group);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      savaneFilterSyncPanelUi(group);
      savaneFilterUpdateRailState();
      applySearch(document.getElementById('search')?.value || '');
    }
    function savaneFilterOpenGroupUi(group) {
      if (group === 'clear') {
        savaneFilterClearAll();
        return;
      }
      if (savaneFilterMediaMobile()) savaneFilterOpenSheet(group);
      else savaneFilterOpenDesktop(group);
    }
    function initSavaneFilters() {
      if (CATALOG_SKIN !== 'savane' || !SAVANE_FILTER_META) return;
      savaneFilterUpdateRailState();
      document.getElementById('savane-filter-rail')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-savane-filter-group]');
        if (!btn) return;
        savaneFilterOpenGroupUi(btn.getAttribute('data-savane-filter-group'));
      });
      document.getElementById('savane-filter-bottom')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-savane-filter-group]');
        if (!btn) return;
        savaneFilterOpenGroupUi(btn.getAttribute('data-savane-filter-group'));
      });
      document.getElementById('savane-filter-panel-close')?.addEventListener('click', savaneFilterCloseDesktop);
      document.getElementById('savane-filter-clear-group')?.addEventListener('click', savaneFilterClearGroup);
      document.getElementById('savane-filter-tags')?.addEventListener('click', (e) => {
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
    }
  `;
}

/** CSS em savaneBrand — export só títulos dos grupos para JS */
export function savaneFilterGroupCopy() {
  return {
    formato: { title: 'Formato', hint: 'Marque um ou vários formatos (ex.: 90×90, 45×45).' },
    linha: { title: 'Acabamento', hint: 'Bold ou Retificada — pode marcar os dois.' },
    textura: { title: 'Textura', hint: 'Polida, mate, acetinado e demais superfícies Savane.' },
    uso: { title: 'Local de uso', hint: 'Classificação NBR (LA, LB, LD…) do site Savane.' },
  };
}