/**
 * Regra “vidro na janela” — catálogo clássico + carrinho (paridade vitrine).
 * contain até encostar numa borda; orientação (0° / 90°) maximiza área no vão.
 */

export function buildCatalogoThumbWindowCss() {
  return `
    .thumb-window-slot,
    .thumb-btn:not(.catalog-card-thumb-formato),
    .catalog-card-thumb-btn:not(.catalog-card-thumb-formato) {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
    }
    .pedido-card-thumb-wrap.catalog-card-thumb-formato {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      min-height: 52px;
      max-height: 72px;
      background: #fff;
      border-radius: 6px;
      box-sizing: border-box;
    }
    .pedido-card-thumb-wrap.catalog-card-thumb-ruler {
      max-height: 84px;
      width: 56px;
    }
    .pedido-card-thumb-wrap.catalog-card-thumb-formato .pedido-card-thumb {
      aspect-ratio: var(--thumb-aspect, 1);
    }
    .thumb-btn img,
    .catalog-card-thumb-btn img,
    .pedido-card-thumb-wrap .pedido-card-thumb,
    .pedido-col-foto .thumb-btn img,
    .pedido-col-foto img.pedido-card-thumb,
    .pedido-table .pedido-col-foto img,
    .col-foto .thumb-btn img {
      width: 100% !important;
      height: 100% !important;
      max-width: 100% !important;
      max-height: 100% !important;
      object-fit: contain !important;
      object-position: center center !important;
      transform: none;
      transform-origin: center center;
    }
    img.catalog-thumb-turn,
    img.pedido-thumb-ruler-turn {
      transform: rotate(-90deg) !important;
      object-fit: contain !important;
    }
  `;
}

/** JavaScript inlined no HTML estático dos catálogos. */
export function buildCatalogoThumbWindowClientJs() {
  return `
    function catalogThumbContainArea(boxW, boxH, arW, arH) {
      if (!arW || !arH || !boxW || !boxH) return 0;
      const ar = arW / arH;
      let w = boxW;
      let h = w / ar;
      if (h > boxH) {
        h = boxH;
        w = h * ar;
      }
      return w * h;
    }
    function catalogThumbParseFormatoSides(fmt) {
      const raw = String(fmt || '').trim();
      const m = raw.match(/(\\d+(?:[.,]\\d+)?)\\s*[x×X]\\s*(\\d+(?:[.,]\\d+)?)/i);
      if (!m) return null;
      const w = parseFloat(m[1].replace(',', '.'));
      const h = parseFloat(m[2].replace(',', '.'));
      if (!w || !h) return null;
      return { w, h };
    }
    function catalogThumbFormatIsSquareish(fmtRaw) {
      const sides = catalogThumbParseFormatoSides(fmtRaw);
      if (!sides) return true;
      const r = sides.w / sides.h;
      return r >= 0.88 && r <= 1.12;
    }
    /** Paridade vitrine/galeria: lado maior do formato na horizontal no vão. */
    function catalogThumbExhibitAspectFromFormat(fmtRaw) {
      const sides = catalogThumbParseFormatoSides(fmtRaw);
      if (!sides) return '';
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      if (major / minor <= 1.12) return '';
      return major + ' / ' + minor;
    }
    function catalogThumbLandscapeTurnForExhibit(fmtRaw, nw, nh) {
      if (!nw || !nh) return false;
      if (catalogThumbFormatIsSquareish(fmtRaw)) return false;
      return nw < nh;
    }
    function catalogThumbBoxForHost(host) {
      const rect = host.getBoundingClientRect();
      let w = rect.width;
      let h = rect.height;
      if (w < 6 || h < 6) {
        if (host.classList.contains('catalog-card-thumb-btn') || host.closest('.catalog-card-b2b')) {
          w = h = 72;
        } else if (host.classList.contains('pedido-card-thumb-wrap')) {
          w = h = 52;
        } else if (host.classList.contains('thumb-btn')) {
          w = h = 48;
        } else {
          w = 52;
          h = 52;
        }
      }
      const square =
        host.classList.contains('catalog-card-thumb-square') ||
        host.classList.contains('thumb-window-square') ||
        host.classList.contains('pedido-card-thumb-wrap');
      return { w, h, square };
    }
    function catalogApplyThumbWindow(img) {
      if (!img || img.classList.contains('pedido-card-thumb-empty')) return;
      const host =
        img.closest(
          '.thumb-btn, .catalog-card-thumb-btn, .thumb-window-slot, .pedido-card-thumb-wrap, .pedido-col-foto, .col-foto',
        ) || img.parentElement;
      if (!host || !img.naturalWidth || !img.naturalHeight) return;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      const box = catalogThumbBoxForHost(host);
      const fmtRaw = host.getAttribute('data-catalog-fmt') || '';
      const isFormatoHost = host.classList.contains('catalog-card-thumb-formato');
      let turn = false;
      let aspect = nw + ' / ' + nh;
      if (box.square) {
        const s0 = Math.min(box.w / nw, box.h / nh);
        const s90 = Math.min(box.w / nh, box.h / nw);
        turn = s90 > s0 * 1.008;
        aspect = '1 / 1';
      } else if (isFormatoHost && fmtRaw && !catalogThumbFormatIsSquareish(fmtRaw)) {
        turn = catalogThumbLandscapeTurnForExhibit(fmtRaw, nw, nh);
        const fromFmt = catalogThumbExhibitAspectFromFormat(fmtRaw);
        if (fromFmt) aspect = fromFmt;
        else if (turn) aspect = nh + ' / ' + nw;
      } else {
        const upright = catalogThumbContainArea(box.w, box.h, nw, nh);
        const rotated = catalogThumbContainArea(box.w, box.h, nh, nw);
        if (rotated > upright * 1.008) {
          turn = true;
          aspect = nh + ' / ' + nw;
        }
      }
      host.style.setProperty('--thumb-aspect', aspect);
      img.classList.toggle('catalog-thumb-turn', turn);
      img.classList.toggle('pedido-thumb-ruler-turn', turn);
      host.classList.add('thumb-window-lit');
    }
    function catalogBindThumbWindowImgs(root) {
      const sel =
        '.thumb-btn img, .catalog-card-thumb-btn img, .pedido-card-thumb-wrap img, .pedido-card-thumb:not(.pedido-card-thumb-empty), .pedido-col-foto img, .col-foto img';
      const nodes =
        root && typeof root.querySelectorAll === 'function' ? root.querySelectorAll(sel) : document.querySelectorAll(sel);
      nodes.forEach((img) => {
        const apply = () => catalogApplyThumbWindow(img);
        if (img.dataset.thumbWindowBound === '1') {
          if (img.complete) apply();
          return;
        }
        img.dataset.thumbWindowBound = '1';
        if (img.complete) apply();
        else img.addEventListener('load', apply, { once: true });
      });
    }
  `;
}