/**
 * Savane — catálogo vitrine (coverflow), paralelo ao HTML clássico.
 */

export function buildSavaneVitrineCss() {
  const s = 'html[data-savane-layout="vitrine"]';
  return `
    ${s} #catalogo.catalogo-classic-fallback { display: none !important; }
    ${s} #app-shell.app-shell-b2b-facet {
      padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px));
    }
    ${s} .catalog-powered {
      margin-bottom: calc(76px + 12px);
    }
    ${s} .savane-vitrine-mount {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-height: min(48vh, 440px);
      padding: 4px 0 8px;
    }
    ${s} .savane-vitrine-formato-dial {
      touch-action: none;
      user-select: none;
      padding: 6px 16px 2px;
      text-align: center;
      cursor: grab;
    }
    ${s} .savane-vitrine-formato-dial:active { cursor: grabbing; }
    ${s} .savane-vitrine-formato-hint {
      margin: 0 0 4px;
      font-size: 0.65rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
    }
    ${s} .savane-vitrine-formato-window {
      position: relative;
      height: 5.75rem;
      overflow: hidden;
      margin: 0 auto;
      max-width: 280px;
      -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
      mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
    }
    ${s} .savane-vitrine-formato-window::before,
    ${s} .savane-vitrine-formato-window::after {
      content: "";
      position: absolute;
      left: 12%;
      right: 12%;
      height: 1px;
      background: var(--border);
      opacity: 0.7;
      z-index: 2;
      pointer-events: none;
    }
    ${s} .savane-vitrine-formato-window::before { top: 33%; }
    ${s} .savane-vitrine-formato-window::after { top: 67%; }
    ${s} .savane-vitrine-formato-track {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding-top: 1.85rem;
      will-change: transform;
      transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    }
    ${s} .savane-vitrine-formato-line {
      flex: 0 0 1.85rem;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-size: 1.15rem;
      letter-spacing: 0.08em;
      color: var(--muted);
      opacity: 0.38;
      transform: scale(0.92);
      transition: opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1), transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), font-size 0.38s cubic-bezier(0.22, 1, 0.36, 1);
    }
    ${s} .savane-vitrine-formato-line.is-current {
      font-size: clamp(2rem, 9vw, 2.65rem);
      opacity: 1;
      color: var(--text-strong);
      transform: scale(1);
      line-height: 1;
    }
    ${s} .savane-vitrine-formato-track.is-step-up { animation: savaneFmtTickUp 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    ${s} .savane-vitrine-formato-track.is-step-down { animation: savaneFmtTickDown 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes savaneFmtTickUp {
      0% { transform: translateY(0.55rem); }
      100% { transform: translateY(0); }
    }
    @keyframes savaneFmtTickDown {
      0% { transform: translateY(-0.55rem); }
      100% { transform: translateY(0); }
    }
    ${s} .savane-vitrine-formato-count {
      margin: 2px 0 0;
      font-size: 0.72rem;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    ${s} .savane-vitrine-stage {
      position: relative;
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1200px;
      min-height: 250px;
      touch-action: pan-y;
      user-select: none;
    }
    ${s} .savane-vitrine-track {
      position: relative;
      width: min(100%, 420px);
      height: min(50vw, 268px);
      margin: 0 auto;
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-slide {
      position: absolute;
      left: 50%;
      top: 50%;
      width: min(72vw, 260px);
      margin-left: calc(min(72vw, 260px) / -2);
      margin-top: calc(min(50vw, 190px) / -2);
      height: min(50vw, 190px);
      border: none;
      padding: 0;
      background: transparent;
      cursor: pointer;
      transform-style: preserve-3d;
      transition:
        transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1),
        filter 0.3s cubic-bezier(0.22, 1, 0.36, 1);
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
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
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
    ${s} .savane-vitrine-info-card {
      margin: 8px 12px 12px;
      padding: 14px 14px 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.06);
    }
    ${s} .savane-vitrine-info-card .savane-vitrine-dock-title {
      margin: 0 0 4px;
      font-family: "Montserrat", sans-serif;
      font-size: 1.12rem;
      font-weight: 700;
      line-height: 1.22;
    }
    ${s} .savane-vitrine-info-card .savane-vitrine-dock-meta {
      margin: 0 0 10px;
      font-size: 0.78rem;
      color: var(--muted);
    }
    ${s} .savane-vitrine-info-card .catalog-card-badge-row {
      margin-bottom: 10px;
    }
    ${s} .savane-vitrine-info-card .pedido-card-meta {
      margin-bottom: 10px;
      font-size: 0.78rem;
      line-height: 1.45;
      color: var(--text-strong);
    }
    ${s} .savane-vitrine-info-card .catalog-card-emb-hint {
      margin: 0 0 10px;
      font-size: 0.75rem;
      color: var(--muted);
    }
    ${s} .savane-vitrine-info-card .pedido-card-spec {
      margin-top: 4px;
    }
    ${s} .savane-vitrine-info-card .savane-vitrine-dock-actions {
      display: flex;
      gap: 8px;
      margin-top: 12px;
    }
    ${s} .savane-vitrine-info-card .savane-vitrine-dock-actions .btn {
      flex: 1 1 auto;
      min-height: 40px;
    }
  ${s} .savane-vitrine-loja-bar {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 50;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
      background: #fff;
      border-top: 1px solid var(--border);
      box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-loja-preco {
      flex: 0 0 auto;
      min-width: 72px;
    }
    ${s} .savane-vitrine-loja-preco-val {
      display: block;
      font-family: "Montserrat", sans-serif;
      font-size: 0.95rem;
      font-weight: 700;
      line-height: 1.15;
      color: var(--text-strong);
    }
    ${s} .savane-vitrine-loja-preco-lbl {
      font-size: 0.62rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
    }
    ${s} .savane-vitrine-loja-qty {
      flex: 1 1 auto;
      min-width: 0;
    }
    ${s} .savane-vitrine-loja-qty .qty-input {
      width: 100%;
      min-height: 42px;
      font-size: 1rem;
      text-align: center;
    }
    ${s} .savane-vitrine-loja-total {
      flex: 0 0 auto;
      min-width: 76px;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    ${s} .savane-vitrine-loja-total-val {
      display: block;
      font-family: "Montserrat", sans-serif;
      font-size: 0.95rem;
      font-weight: 800;
      color: var(--accent);
    }
    ${s} .savane-vitrine-loja-total-lbl {
      font-size: 0.62rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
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
    @media (min-width: 720px) {
      ${s} .savane-vitrine-mount {
        display: grid;
        grid-template-columns: minmax(200px, 240px) 1fr;
        grid-template-rows: auto auto 1fr auto;
        column-gap: 20px;
        row-gap: 8px;
        align-items: start;
        padding: 12px 20px 16px;
        max-width: 980px;
        margin: 0 auto;
      }
      ${s} .savane-vitrine-formato-dial {
        grid-column: 1;
        grid-row: 1 / 3;
        padding-top: 24px;
      }
      ${s} .savane-vitrine-stage {
        grid-column: 2;
        grid-row: 1 / 3;
        min-height: 320px;
      }
      ${s} .savane-vitrine-counter { grid-column: 2; grid-row: 3; text-align: left; padding-left: 0; }
      ${s} .savane-vitrine-info-card {
        grid-column: 1 / -1;
        grid-row: 4;
        margin: 0;
      }
      ${s} .savane-vitrine-track { height: 300px; }
    }
    @media (prefers-reduced-motion: reduce) {
      ${s} .savane-vitrine-slide,
      ${s} .savane-vitrine-formato-track,
      ${s} .savane-vitrine-formato-line {
        transition: opacity 0.15s linear, transform 0.15s linear;
        animation: none !important;
      }
      ${s} .savane-vitrine-nav { transition: none; }
    }
  `;
}

export function buildSavaneVitrineCatalogMountHtml() {
  return (
    '<div class="savane-vitrine-mount" id="savane-vitrine-mount" hidden>' +
    '<div class="savane-vitrine-formato-dial" id="savane-vitrine-formato-dial" aria-label="Trocar formato">' +
    '<p class="savane-vitrine-formato-hint">Formato · arraste ↑↓</p>' +
    '<div class="savane-vitrine-formato-window">' +
    '<div class="savane-vitrine-formato-track" id="savane-vitrine-formato-track"></div>' +
    '</div>' +
    '<p class="savane-vitrine-formato-count" id="savane-vitrine-formato-count"></p>' +
    '</div>' +
    '<div class="savane-vitrine-stage" id="savane-vitrine-stage">' +
    '<button type="button" class="savane-vitrine-nav prev" id="savane-vitrine-prev" aria-label="Modelo anterior">‹</button>' +
    '<div class="savane-vitrine-track" id="savane-vitrine-track" aria-live="polite"></div>' +
    '<button type="button" class="savane-vitrine-nav next" id="savane-vitrine-next" aria-label="Próximo modelo">›</button>' +
    '</div>' +
    '<p class="savane-vitrine-counter" id="savane-vitrine-counter"></p>' +
    '<section class="savane-vitrine-info-card" id="savane-vitrine-info-card" hidden aria-label="Características do modelo"></section>' +
    '</div>' +
    '<aside class="savane-vitrine-loja-bar" id="savane-vitrine-loja-bar" hidden aria-label="Quantidade e total">' +
    '<div class="savane-vitrine-loja-preco"><span class="savane-vitrine-loja-preco-val" id="savane-vitrine-loja-preco">—</span><span class="savane-vitrine-loja-preco-lbl">Preço/m²</span></div>' +
    '<div class="savane-vitrine-loja-qty" id="savane-vitrine-loja-qty-slot"></div>' +
    '<div class="savane-vitrine-loja-total"><span class="savane-vitrine-loja-total-val" id="savane-vitrine-loja-total">—</span><span class="savane-vitrine-loja-total-lbl">Total</span></div>' +
    '</aside>'
  );
}

export function buildSavaneVitrineClientJs() {
  return `
    let savaneVitrineVisible = [];
    let savaneVitrineFocusIdx = 0;
    let savaneVitrineFormatoFilter = '';
    let savaneVitrineLastFormatoKeys = [];
    let savaneVitrineApplySearchOrig = null;
    const savaneVitrineImageCache = new Map();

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

    function savaneVitrineCollectFormatoKeys(termRaw) {
      const counts = new Map();
      for (const item of CATALOGO.itens) {
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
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
      savaneVitrineLastFormatoKeys = keys;
      return keys;
    }

    function savaneVitrineFormatoLabel(id) {
      if (typeof savaneFilterTagLabel === 'function') return savaneFilterTagLabel('formato', id);
      if (typeof b2bFormatoDisplay === 'function') {
        const fake = { formato: id };
        return b2bFormatoDisplay(fake);
      }
      return String(id || '').replace(/x/gi, '×');
    }

    function savaneVitrineEnsureFormatoFilter(termRaw) {
      const keys = savaneVitrineCollectFormatoKeys(termRaw);
      if (!keys.length) {
        savaneVitrineFormatoFilter = '';
        return;
      }
      if (!savaneVitrineFormatoFilter || !keys.includes(savaneVitrineFormatoFilter)) {
        savaneVitrineFormatoFilter = keys[0];
      }
    }

    function savaneVitrineRebuildVisibleList(termRaw) {
      savaneVitrineEnsureFormatoFilter(termRaw);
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
      const thumb = item && item.thumb_card_src ? String(item.thumb_card_src) : '';
      if (thumb) return thumb;
      const imgs = typeof getGaleria === 'function' ? getGaleria(item) : [];
      return imgs[0]?.url || item.imagem_url || '';
    }

    function savaneVitrinePreloadItem(item, priority) {
      const src = savaneVitrineImageForItem(item);
      if (!src || savaneVitrineImageCache.has(src)) return;
      const im = new Image();
      if (priority === 'high' && 'fetchPriority' in im) im.fetchPriority = 'high';
      im.decoding = 'async';
      im.src = src;
      savaneVitrineImageCache.set(src, im);
    }

    function savaneVitrinePreloadAround() {
      for (let d = -2; d <= 2; d++) {
        const idx = savaneVitrineFocusIdx + d;
        if (idx < 0 || idx >= savaneVitrineVisible.length) continue;
        savaneVitrinePreloadItem(savaneVitrineVisible[idx], d === 0 ? 'high' : 'low');
      }
    }

    function savaneVitrineRenderTrack() {
      const track = document.getElementById('savane-vitrine-track');
      const mount = document.getElementById('savane-vitrine-mount');
      const info = document.getElementById('savane-vitrine-info-card');
      const loja = document.getElementById('savane-vitrine-loja-bar');
      if (!track || !mount) return;
      if (!savaneVitrineVisible.length) {
        mount.hidden = false;
        track.innerHTML = '<p class="savane-vitrine-empty">Nenhum modelo com os filtros atuais. Ajuste o menu lateral ou a busca.</p>';
        if (info) info.hidden = true;
        if (loja) loja.hidden = true;
        return;
      }
      mount.hidden = false;
      savaneVitrinePreloadAround();
      const slides = [];
      for (let off = -2; off <= 2; off++) {
        const idx = savaneVitrineFocusIdx + off;
        if (idx < 0 || idx >= savaneVitrineVisible.length) continue;
        const item = savaneVitrineVisible[idx];
        const src = savaneVitrineImageForItem(item);
        const title = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
        const center = off === 0;
        const prio = center ? 'high' : 'low';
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
              ? '<img src="' + esc(src) + '" alt="" loading="' + (center ? 'eager' : 'lazy') + '" decoding="async" fetchpriority="' + prio + '" />'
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

    function savaneVitrineAnimateFormatoTick(delta) {
      const track = document.getElementById('savane-vitrine-formato-track');
      if (!track) return;
      track.classList.remove('is-step-up', 'is-step-down');
      track.classList.add(delta > 0 ? 'is-step-up' : 'is-step-down');
      window.setTimeout(() => track.classList.remove('is-step-up', 'is-step-down'), 440);
    }

    function savaneVitrineStepFormato(delta) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      let idx = keys.indexOf(savaneVitrineFormatoFilter);
      if (idx < 0) idx = 0;
      const next = idx + delta;
      if (next < 0 || next >= keys.length) return;
      savaneVitrineFormatoFilter = keys[next];
      savaneVitrineFocusIdx = 0;
      savaneVitrineAnimateFormatoTick(delta);
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
    }

    function savaneVitrineRenderFormatoDial() {
      const track = document.getElementById('savane-vitrine-formato-track');
      const countEl = document.getElementById('savane-vitrine-formato-count');
      if (!track) return;
      const termRaw = document.getElementById('search')?.value || '';
      const keys = savaneVitrineCollectFormatoKeys(termRaw);
      if (!keys.length) {
        track.innerHTML = '<span class="savane-vitrine-formato-line is-current">—</span>';
        if (countEl) countEl.textContent = '';
        return;
      }
      if (!keys.includes(savaneVitrineFormatoFilter)) savaneVitrineFormatoFilter = keys[0];
      const idx = keys.indexOf(savaneVitrineFormatoFilter);
      const prev = keys[idx - 1];
      const next = keys[idx + 1];
      const lines = [];
      if (prev) lines.push('<span class="savane-vitrine-formato-line">' + esc(savaneVitrineFormatoLabel(prev)) + '</span>');
      else lines.push('<span class="savane-vitrine-formato-line" aria-hidden="true"> </span>');
      lines.push('<span class="savane-vitrine-formato-line is-current">' + esc(savaneVitrineFormatoLabel(savaneVitrineFormatoFilter)) + '</span>');
      if (next) lines.push('<span class="savane-vitrine-formato-line">' + esc(savaneVitrineFormatoLabel(next)) + '</span>');
      else lines.push('<span class="savane-vitrine-formato-line" aria-hidden="true"> </span>');
      track.innerHTML = lines.join('');
      let nInFmt = 0;
      for (const item of CATALOGO.itens) {
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        const ff = item.filter_fmt || item.formato || '';
        if (ff === savaneVitrineFormatoFilter) nInFmt++;
      }
      if (countEl) countEl.textContent = nInFmt + ' modelos neste formato';
    }

    function savaneVitrineBindFormatoDial() {
      const dial = document.getElementById('savane-vitrine-formato-dial');
      if (!dial || dial.dataset.dialBound) return;
      dial.dataset.dialBound = '1';
      let y0 = 0;
      let active = false;
      const TH = 52;
      dial.addEventListener(
        'pointerdown',
        (e) => {
          active = true;
          y0 = e.clientY;
          dial.setPointerCapture(e.pointerId);
        },
        { passive: true },
      );
      dial.addEventListener(
        'pointerup',
        (e) => {
          if (!active) return;
          active = false;
          const dy = e.clientY - y0;
          if (Math.abs(dy) >= TH) savaneVitrineStepFormato(dy < 0 ? 1 : -1);
        },
        { passive: true },
      );
      dial.addEventListener(
        'wheel',
        (e) => {
          if (Math.abs(e.deltaY) < 8) return;
          e.preventDefault();
          savaneVitrineStepFormato(e.deltaY > 0 ? 1 : -1);
        },
        { passive: false },
      );
    }

    function savaneVitrineRenderInfoCard() {
      const card = document.getElementById('savane-vitrine-info-card');
      if (!card) return;
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      if (!item) {
        card.hidden = true;
        return;
      }
      card.hidden = false;
      const cod = item.codigo_tintao;
      const qty = typeof getQty === 'function' ? getQty(cod) : 0;
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const m2tot = qty && typeof itemM2Total === 'function' ? itemM2Total(item, qty) : null;
      const cxTot = qty && typeof itemCaixasTotal === 'function' ? itemCaixasTotal(item, qty) : null;
      const pesoTot = qty && typeof itemPesoTotal === 'function' ? itemPesoTotal(item, qty) : null;
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const meta =
        typeof renderB2bCatalogCardMeta === 'function' ? renderB2bCatalogCardMeta(item, cod) : '';
      const embHint =
        typeof fmtPorPaleteText === 'function'
          ? '<p class="catalog-card-emb-hint">' + esc(fmtPorPaleteText(item)) + '</p>'
          : '';
      const specCells = [
        { label: 'm² (qtd)', text: m2tot ? fmtDecimal(m2tot) : '—', valueClass: 'catalog-card-spec-m2' },
        { label: 'Caixas', text: cxTot ? fmtDecimal(cxTot, 0) : '—', valueClass: 'catalog-card-spec-cx' },
        { label: 'Peso', text: pesoTot ? fmtKg(pesoTot) : '—', valueClass: 'catalog-card-spec-peso' },
      ];
      const spec = typeof renderPedidoSpecTable === 'function' ? renderPedidoSpecTable(specCells, {}) : '';
      const badges = typeof renderCatalogCardBadgeRow === 'function' ? renderCatalogCardBadgeRow(item) : '';
      card.innerHTML =
        '<h2 class="savane-vitrine-dock-title">' +
        esc(titulo) +
        '</h2>' +
        (fab ? '<p class="savane-vitrine-dock-meta">Ref. ' + esc(fab) + '</p>' : '') +
        badges +
        (meta ? '<div class="pedido-card-meta">' + meta + '</div>' : '') +
        embHint +
        spec +
        '<div class="savane-vitrine-dock-actions">' +
        '<button type="button" class="btn" id="savane-vitrine-open-site">Ficha no site</button>' +
        '</div>';
      document.getElementById('savane-vitrine-open-site')?.addEventListener('click', () => {
        if (item.produto_url) window.open(item.produto_url, '_blank', 'noopener,noreferrer');
      });
    }

    function savaneVitrineRenderLojaBar() {
      const bar = document.getElementById('savane-vitrine-loja-bar');
      const slot = document.getElementById('savane-vitrine-loja-qty-slot');
      const precoEl = document.getElementById('savane-vitrine-loja-preco');
      const totalEl = document.getElementById('savane-vitrine-loja-total');
      if (!bar || !slot) return;
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      if (!item) {
        bar.hidden = true;
        return;
      }
      bar.hidden = false;
      const cod = item.codigo_tintao;
      const qty = typeof getQty === 'function' ? getQty(cod) : 0;
      const sub = qty && typeof itemSubtotal === 'function' ? itemSubtotal(item, qty) : null;
      if (precoEl) {
        precoEl.innerHTML =
          typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—';
      }
      if (totalEl) totalEl.textContent = sub != null ? fmtMoney(sub) : '—';
      slot.innerHTML =
        '<input type="number" class="qty-input" min="0" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" value="' +
        (qty || '') +
        '" data-cod="' +
        esc(cod) +
        '" aria-label="' +
        esc(QTY_LABEL) +
        '" placeholder="0" />';
      slot.querySelector('.qty-input')?.addEventListener('change', (e) => {
        const inp = e.target;
        const c = inp.dataset.cod;
        const v = Number(inp.value);
        if (typeof setQty === 'function') setQty(c, v);
        savaneVitrineRenderLojaBar();
        savaneVitrineRenderInfoCard();
        if (typeof updatePedidoBadge === 'function') updatePedidoBadge();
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
      savaneVitrineRenderFormatoDial();
      savaneVitrineRenderTrack();
      savaneVitrineRenderInfoCard();
      savaneVitrineRenderLojaBar();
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
        savaneVitrineBindFormatoDial();
        document.getElementById('savane-vitrine-prev')?.addEventListener('click', () => savaneVitrineStep(-1));
        document.getElementById('savane-vitrine-next')?.addEventListener('click', () => savaneVitrineStep(1));
        savaneVitrineBooted = true;
      }
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
    }
  `;
}