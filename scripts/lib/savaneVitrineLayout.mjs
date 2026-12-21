/**
 * Savane — catálogo vitrine (coverflow), paralelo ao HTML clássico.
 */

export function buildSavaneVitrineCss() {
  const s = 'html[data-savane-layout="vitrine"]';
  return `
    ${s} #catalogo.catalogo-classic-fallback { display: none !important; }
    ${s} #app-shell.app-shell-b2b-facet {
      padding-bottom: calc(min(46vh, 340px) + env(safe-area-inset-bottom, 0px));
    }
    ${s} .catalog-powered {
      margin-bottom: calc(min(46vh, 340px) + 16px);
    }
    ${s} .savane-vitrine-mount {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: min(52vh, 480px);
      padding: 8px 0 12px;
    }
    ${s} .savane-vitrine-formato-rail {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding: 4px 12px 8px;
      scroll-snap-type: x proximity;
      -webkit-overflow-scrolling: touch;
    }
    ${s} .savane-vitrine-formato-chip {
      flex: 0 0 auto;
      scroll-snap-align: start;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-strong);
      font-family: "Montserrat", sans-serif;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.03em;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.35s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.35s, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }
    ${s} .savane-vitrine-formato-chip.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
      transform: scale(1.02);
    }
    ${s} .savane-vitrine-stage {
      position: relative;
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1200px;
      min-height: 280px;
      touch-action: pan-y;
      user-select: none;
    }
    ${s} .savane-vitrine-track {
      position: relative;
      width: min(100%, 420px);
      height: min(52vw, 280px);
      margin: 0 auto;
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-slide {
      position: absolute;
      left: 50%;
      top: 50%;
      width: min(72vw, 260px);
      margin-left: calc(min(72vw, 260px) / -2);
      margin-top: calc(min(52vw, 200px) / -2);
      height: min(52vw, 200px);
      border: none;
      padding: 0;
      background: transparent;
      cursor: pointer;
      transform-style: preserve-3d;
      transition:
        transform 0.48s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1),
        filter 0.42s cubic-bezier(0.22, 1, 0.36, 1);
      opacity: 0.35;
      filter: saturate(0.85) brightness(0.96);
      will-change: transform, opacity;
    }
    ${s} .savane-vitrine-slide.is-center {
      opacity: 1;
      filter: none;
      cursor: default;
      z-index: 5;
    }
    ${s} .savane-vitrine-slide-inner {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background: #fff;
      border-radius: 14px;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.12);
      overflow: hidden;
      transform: translateZ(0);
    }
    ${s} .savane-vitrine-slide img {
      display: block;
      max-width: 92%;
      max-height: 92%;
      width: auto;
      height: auto;
      object-fit: contain;
      border-radius: 6px;
    }
    ${s} .savane-vitrine-slide-label {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 8px 10px;
      font-size: 0.7rem;
      font-weight: 600;
      text-align: center;
      color: var(--text-strong);
      background: linear-gradient(transparent, rgba(255, 255, 255, 0.95));
      pointer-events: none;
    }
    ${s} .savane-vitrine-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 8;
      width: 40px;
      height: 40px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.92);
      color: var(--text-strong);
      font-size: 1.35rem;
      line-height: 1;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
      transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }
    ${s} .savane-vitrine-nav:active {
      transform: translateY(-50%) scale(0.94);
    }
    ${s} .savane-vitrine-nav.prev { left: 4px; }
    ${s} .savane-vitrine-nav.next { right: 4px; }
    ${s} .savane-vitrine-counter {
      text-align: center;
      font-size: 0.75rem;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
      padding: 0 12px;
    }
    ${s} .savane-vitrine-empty {
      padding: 48px 20px;
      text-align: center;
      color: var(--muted);
      font-size: 0.95rem;
    }
    ${s} .savane-vitrine-dock {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 45;
      background: #fff;
      border-radius: 18px 18px 0 0;
      box-shadow: 0 -10px 36px rgba(0, 0, 0, 0.1);
      padding: 14px 16px calc(14px + env(safe-area-inset-bottom, 0px));
      max-height: min(46vh, 340px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    ${s} .savane-vitrine-dock-title {
      margin: 0 0 6px;
      font-family: "Montserrat", sans-serif;
      font-size: 1.05rem;
      font-weight: 700;
      line-height: 1.25;
      color: var(--text-strong);
    }
    ${s} .savane-vitrine-dock-meta {
      margin-bottom: 8px;
      font-size: 0.72rem;
      color: var(--muted);
    }
    ${s} .savane-vitrine-dock .catalog-card-badge-row {
      margin-bottom: 8px;
    }
    ${s} .savane-vitrine-dock .pedido-card-spec {
      margin-top: 0;
    }
    ${s} .savane-vitrine-dock-actions {
      display: flex;
      gap: 8px;
      margin-top: 10px;
    }
    ${s} .savane-vitrine-dock-actions .btn {
      flex: 1 1 auto;
      min-height: 42px;
    }
    ${s} .savane-vitrine-classic-link {
      display: inline-flex;
      align-items: center;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--accent);
      text-decoration: none;
      margin-left: 8px;
    }
    @media (prefers-reduced-motion: reduce) {
      ${s} .savane-vitrine-slide {
        transition: opacity 0.15s linear, transform 0.15s linear;
      }
      ${s} .savane-vitrine-nav,
      ${s} .savane-vitrine-formato-chip {
        transition: none;
      }
    }
  `;
}

export function buildSavaneVitrineCatalogMountHtml() {
  return (
    '<div class="savane-vitrine-mount" id="savane-vitrine-mount" hidden>' +
    '<div class="savane-vitrine-formato-rail" id="savane-vitrine-formato-rail" role="tablist" aria-label="Formatos"></div>' +
    '<div class="savane-vitrine-stage" id="savane-vitrine-stage">' +
    '<button type="button" class="savane-vitrine-nav prev" id="savane-vitrine-prev" aria-label="Modelo anterior">‹</button>' +
    '<div class="savane-vitrine-track" id="savane-vitrine-track" aria-live="polite"></div>' +
    '<button type="button" class="savane-vitrine-nav next" id="savane-vitrine-next" aria-label="Próximo modelo">›</button>' +
    '</div>' +
    '<p class="savane-vitrine-counter" id="savane-vitrine-counter"></p>' +
    '</div>' +
    '<aside class="savane-vitrine-dock" id="savane-vitrine-dock" hidden aria-label="Preço e quantidade do modelo em foco"></aside>'
  );
}

export function buildSavaneVitrineClientJs() {
  return `
    let savaneVitrineVisible = [];
    let savaneVitrineFocusIdx = 0;
    let savaneVitrineFormatoFilter = '';
    let savaneVitrineApplySearchOrig = null;

    function savaneVitrineItemFacetOk(item) {
      if (typeof savaneRowPassesFacetFilters !== 'function') return true;
      const fake = document.createElement('article');
      fake.dataset.savaneFormato = item.filter_fmt || '';
      fake.dataset.savaneLinha = item.filter_linha || '';
      fake.dataset.savaneTextura = item.filter_textura || '';
      fake.dataset.savaneUso = item.filter_uso || '';
      return savaneRowPassesFacetFilters(fake);
    }

    function savaneVitrineItemSearchOk(item, termRaw) {
      const terms = typeof searchTermsFromQuery === 'function' ? searchTermsFromQuery(termRaw) : [];
      if (!terms.length) return true;
      const cod = item.codigo_tintao;
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const pack = typeof fmtEmbalagemText === 'function' ? fmtEmbalagemText(item) : '';
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const hay = typeof normalize === 'function'
        ? normalize(
            titulo +
              ' ' +
              (item.formato || '') +
              ' ' +
              (fab || '') +
              ' ' +
              pack +
              ' ' +
              (item.textura_label || '') +
              ' ' +
              (item.referencia || ''),
          )
        : '';
      return terms.some((t) => hay.includes(t));
    }

    function savaneVitrineRebuildVisibleList(termRaw) {
      const list = [];
      for (const item of CATALOGO.itens) {
        const cod = String(item.codigo_tintao || '');
        if (filterQtyOnly && typeof inSelection === 'function' && !inSelection(cod)) continue;
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        if (savaneVitrineFormatoFilter) {
          const ff = item.filter_fmt || item.formato || '';
          if (ff !== savaneVitrineFormatoFilter) continue;
        }
        list.push(item);
      }
      savaneVitrineVisible = list;
      if (savaneVitrineFocusIdx >= list.length) {
        savaneVitrineFocusIdx = Math.max(0, list.length - 1);
      }
    }

    function savaneVitrineSlideTransform(off) {
      const abs = Math.abs(off);
      if (abs > 2) return 'translateX(' + (off * 120) + '%) scale(0.5) rotateY(' + (-off * 12) + 'deg)';
      const tx = off * 58;
      const rot = -off * 32;
      const sc = off === 0 ? 1 : abs === 1 ? 0.86 : 0.72;
      const tz = off === 0 ? 40 : -30 * abs;
      return 'translateX(' + tx + '%) translateZ(' + tz + 'px) rotateY(' + rot + 'deg) scale(' + sc + ')';
    }

    function savaneVitrineImageForItem(item) {
      const imgs = typeof getGaleria === 'function' ? getGaleria(item) : [];
      return imgs[0]?.url || item.imagem_url || '';
    }

    function savaneVitrineRenderTrack() {
      const track = document.getElementById('savane-vitrine-track');
      const mount = document.getElementById('savane-vitrine-mount');
      const dock = document.getElementById('savane-vitrine-dock');
      if (!track || !mount) return;
      if (!savaneVitrineVisible.length) {
        mount.hidden = false;
        track.innerHTML = '<p class="savane-vitrine-empty">Nenhum modelo com os filtros atuais. Ajuste o menu lateral ou a busca.</p>';
        if (dock) dock.hidden = true;
        return;
      }
      mount.hidden = false;
      const slides = [];
      for (let off = -2; off <= 2; off++) {
        const idx = savaneVitrineFocusIdx + off;
        if (idx < 0 || idx >= savaneVitrineVisible.length) continue;
        const item = savaneVitrineVisible[idx];
        const src = savaneVitrineImageForItem(item);
        const title = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
        const center = off === 0;
        slides.push(
          '<button type="button" class="savane-vitrine-slide' +
            (center ? ' is-center' : '') +
            '" data-idx="' +
            idx +
            '" style="transform:' +
            savaneVitrineSlideTransform(off) +
            '" aria-label="' +
            esc(title) +
            '">' +
            '<span class="savane-vitrine-slide-inner">' +
            (src
              ? '<img src="' + esc(src) + '" alt="" loading="' + (center ? 'eager' : 'lazy') + '" decoding="async" />'
              : '<span aria-hidden="true">—</span>') +
            (!center ? '<span class="savane-vitrine-slide-label">' + esc(title) + '</span>' : '') +
            '</span></button>',
        );
      }
      track.innerHTML = slides.join('');
      track.querySelectorAll('.savane-vitrine-slide:not(.is-center)').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          if (Number.isFinite(idx)) {
            savaneVitrineFocusIdx = idx;
            savaneVitrineRenderAll();
          }
        });
      });
      const centerBtn = track.querySelector('.savane-vitrine-slide.is-center');
      if (centerBtn) {
        centerBtn.addEventListener('click', () => {
          const item = savaneVitrineVisible[savaneVitrineFocusIdx];
          if (!item) return;
          const cod = item.codigo_tintao;
          const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
          const imagens = typeof getGaleria === 'function' ? getGaleria(item) : [];
          if (typeof openGaleria === 'function') {
            openGaleria(imagens, titulo, false, item.produto_url || '', item);
          }
        });
      }
      const ctr = document.getElementById('savane-vitrine-counter');
      if (ctr) {
        ctr.textContent =
          savaneVitrineVisible.length > 1
            ? savaneVitrineFocusIdx + 1 + ' / ' + savaneVitrineVisible.length + ' modelos em foco'
            : '1 modelo';
      }
    }

    function savaneVitrineRenderFormatoRail() {
      const rail = document.getElementById('savane-vitrine-formato-rail');
      if (!rail) return;
      const termRaw = document.getElementById('search')?.value || '';
      const all = [];
      for (const item of CATALOGO.itens) {
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        all.push(item);
      }
      const counts = new Map();
      for (const item of all) {
        const id = item.filter_fmt || item.formato || 'outro';
        counts.set(id, (counts.get(id) || 0) + 1);
      }
      const keys = [...counts.keys()].sort((a, b) => {
        if (typeof savaneFormatoSortMeta === 'function') {
          const ka = savaneFormatoSortMeta(a);
          const kb = savaneFormatoSortMeta(b);
          if (ka.minSide !== kb.minSide) return ka.minSide - kb.minSide;
          return ka.area - kb.area;
        }
        return a.localeCompare(b, 'pt');
      });
      let html =
        '<button type="button" class="savane-vitrine-formato-chip' +
        (!savaneVitrineFormatoFilter ? ' is-active' : '') +
        '" data-fmt="">Todos (' +
        all.length +
        ')</button>';
      for (const id of keys) {
        const label =
          typeof savaneFilterTagLabel === 'function'
            ? savaneFilterTagLabel('formato', id)
            : id.replace(/x/gi, '×');
        html +=
          '<button type="button" class="savane-vitrine-formato-chip' +
          (savaneVitrineFormatoFilter === id ? ' is-active' : '') +
          '" data-fmt="' +
          esc(id) +
          '">' +
          esc(label) +
          ' (' +
          counts.get(id) +
          ')</button>';
      }
      rail.innerHTML = html;
      rail.querySelectorAll('.savane-vitrine-formato-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          savaneVitrineFormatoFilter = chip.dataset.fmt || '';
          savaneVitrineFocusIdx = 0;
          savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
        });
      });
    }

    function savaneVitrineRenderDock() {
      const dock = document.getElementById('savane-vitrine-dock');
      if (!dock) return;
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      if (!item) {
        dock.hidden = true;
        return;
      }
      dock.hidden = false;
      const cod = item.codigo_tintao;
      const qty = typeof getQty === 'function' ? getQty(cod) : 0;
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const m2tot = qty && typeof itemM2Total === 'function' ? itemM2Total(item, qty) : null;
      const cxTot = qty && typeof itemCaixasTotal === 'function' ? itemCaixasTotal(item, qty) : null;
      const pesoTot = qty && typeof itemPesoTotal === 'function' ? itemPesoTotal(item, qty) : null;
      const sub = qty && typeof itemSubtotal === 'function' ? itemSubtotal(item, qty) : null;
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const qtyInput =
        '<input type="number" class="qty-input catalog-card-spec-qty-input" min="0" step="1" inputmode="numeric" value="' +
        (qty || '') +
        '" data-cod="' +
        esc(cod) +
        '" aria-label="' +
        esc(QTY_LABEL) +
        '" placeholder="0" />';
      const specCells = [
        { label: 'Preço/m²', preco: true, html: typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—' },
        { label: QTY_LABEL, qty: true, html: qtyInput },
        { label: 'm²', text: m2tot ? fmtDecimal(m2tot) : '—', valueClass: 'catalog-card-spec-m2' },
        { label: 'Caixas', text: cxTot ? fmtDecimal(cxTot, 0) : '—', valueClass: 'catalog-card-spec-cx' },
        { label: 'Peso', text: pesoTot ? fmtKg(pesoTot) : '—', valueClass: 'catalog-card-spec-peso' },
        { label: 'Total', text: sub != null ? fmtMoney(sub) : '—', valueClass: 'catalog-card-spec-sub' },
      ];
      const spec = typeof renderPedidoSpecTable === 'function' ? renderPedidoSpecTable(specCells, {}) : '';
      const badges = typeof renderCatalogCardBadgeRow === 'function' ? renderCatalogCardBadgeRow(item) : '';
      dock.innerHTML =
        '<div class="savane-vitrine-dock-inner">' +
        '<h2 class="savane-vitrine-dock-title">' +
        esc(titulo) +
        '</h2>' +
        (fab ? '<p class="savane-vitrine-dock-meta">Ref. ' + esc(fab) + '</p>' : '') +
        badges +
        spec +
        '<div class="savane-vitrine-dock-actions">' +
        '<button type="button" class="btn" id="savane-vitrine-open-site">Ficha no site</button>' +
        '</div></div>';
      dock.querySelector('.qty-input')?.addEventListener('change', (e) => {
        const inp = e.target;
        const c = inp.dataset.cod;
        const v = Number(inp.value);
        if (typeof setQty === 'function') setQty(c, v);
        savaneVitrineRenderDock();
        if (typeof updatePedidoBadge === 'function') updatePedidoBadge();
      });
      document.getElementById('savane-vitrine-open-site')?.addEventListener('click', () => {
        if (item.produto_url) window.open(item.produto_url, '_blank', 'noopener,noreferrer');
      });
    }

    function savaneVitrineUpdateStatCount() {
      const countEl = document.getElementById('stat-modelos-count');
      const labelEl = document.getElementById('stat-modelos-label');
      const n = savaneVitrineVisible.length;
      if (countEl) countEl.textContent = String(n);
      if (labelEl) {
        labelEl.textContent =
          n === TOTAL_MODELOS ? 'modelos na vitrine' : 'de ' + TOTAL_MODELOS + ' modelos (filtro)';
      }
    }

    function savaneVitrineRenderAll() {
      savaneVitrineRenderFormatoRail();
      savaneVitrineRenderTrack();
      savaneVitrineRenderDock();
      savaneVitrineUpdateStatCount();
    }

    function savaneVitrineStep(delta) {
      if (!savaneVitrineVisible.length) return;
      savaneVitrineFocusIdx = Math.min(
        savaneVitrineVisible.length - 1,
        Math.max(0, savaneVitrineFocusIdx + delta),
      );
      savaneVitrineRenderAll();
    }

    function savaneVitrineApplyFilters(termRaw) {
      savaneVitrineRebuildVisibleList(termRaw);
      savaneVitrineRenderAll();
      if (typeof savaneFilterUpdateSidebarSummary === 'function') savaneFilterUpdateSidebarSummary();
    }

    function savaneVitrineBindStageSwipe() {
      const stage = document.getElementById('savane-vitrine-stage');
      if (!stage || stage.dataset.swipeBound) return;
      stage.dataset.swipeBound = '1';
      let x0 = 0;
      let active = false;
      stage.addEventListener(
        'pointerdown',
        (e) => {
          if (e.target.closest('.savane-vitrine-nav')) return;
          active = true;
          x0 = e.clientX;
          stage.setPointerCapture(e.pointerId);
        },
        { passive: true },
      );
      stage.addEventListener(
        'pointerup',
        (e) => {
          if (!active) return;
          active = false;
          const dx = e.clientX - x0;
          if (Math.abs(dx) > 48) savaneVitrineStep(dx < 0 ? 1 : -1);
        },
        { passive: true },
      );
    }

    function savaneVitrinePatchApplySearch() {
      if (savaneVitrineApplySearchOrig || typeof applySearch !== 'function') return;
      savaneVitrineApplySearchOrig = applySearch;
      applySearch = function (termRaw) {
        if (typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT) {
          savaneVitrineApplyFilters(termRaw);
          return;
        }
        return savaneVitrineApplySearchOrig(termRaw);
      };
    }

    let savaneVitrineBooted = false;
    function savaneVitrineInit() {
      if (!savaneVitrineBooted) {
        savaneVitrinePatchApplySearch();
        savaneVitrineBindStageSwipe();
        document.getElementById('savane-vitrine-prev')?.addEventListener('click', () => savaneVitrineStep(-1));
        document.getElementById('savane-vitrine-next')?.addEventListener('click', () => savaneVitrineStep(1));
        savaneVitrineBooted = true;
      }
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
    }
  `;
}