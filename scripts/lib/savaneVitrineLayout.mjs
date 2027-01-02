/**
 * Savane — catálogo vitrine (coverflow), paralelo ao HTML clássico.
 * Mobile: 100dvh, sem scroll de página; gestos 2D no palco.
 */

import { B2B_MQ_DESKTOP_LARGE, B2B_MQ_DESKTOP_TABLET } from './b2bCatalogViewport.mjs';

const VITRINE_SNAP_MS = 620;
const VITRINE_H_SNAP_MS_DESKTOP = 520;
/** Carrossel plano: centro + 2 de cada lado (= 5 peças visíveis, sem torção 3D). */
const VITRINE_WATERWHEEL_SLIDE_RADIUS = 2;
const VITRINE_DESKTOP_SLIDE_RADIUS = VITRINE_WATERWHEEL_SLIDE_RADIUS;
/** Snap horizontal — curto o suficiente para encadear swipes sem “vidro”. */
const VITRINE_H_SNAP_MS = 390;
const VITRINE_FORMAT_SETTLE_MS = 390;
/** Respiro mínimo após o snap vertical antes do crossfade de dados. */
const VITRINE_FORMAT_APPLY_HOLD_MS = 100;
const VITRINE_FORMAT_DATA_SWAP_MS = 380;
/** Micro-slide “brisa” na troca de formato (só a placa central). */
const VITRINE_FORMAT_BREEZE_MS = 280;
const VITRINE_FORMAT_BREEZE_SHIFT_PX = 20;
const VITRINE_FORMAT_TURBO_MS = 120;
const VITRINE_FORMAT_TURBO_SHIFT_PX = 6;
const VITRINE_FORMAT_TURBO_GAP_MS = 300;
const VITRINE_FORMAT_TURBO_DEBOUNCE_MS = 72;
const VITRINE_PLATE_FORGE_BG = '#f4f2ef';
/** Cortina de partículas na troca de formato (reveal “desnevoando”). */
const VITRINE_FORMAT_CURTAIN_REVEAL_MS = 480;
const VITRINE_FORMAT_CURTAIN_MIN_MS = 200;
/** Preload do mood board (faces + ambiente) atrás da cortina. */
const VITRINE_FORMAT_MOOD_PRELOAD_MS = 1200;
const VITRINE_FORMAT_MOOD_PRELOAD_MS_PEER = 700;
const VITRINE_EXPAND_CURTAIN_REVEAL_MS = 400;
const VITRINE_EXPAND_MOOD_OPEN_PRELOAD_MS = 1100;
const VITRINE_WARM_CATALOG_MAX_URLS = 84;
const VITRINE_EASE = 'cubic-bezier(0.16, 0.84, 0.2, 1)';
/** Curva única do carrossel 2D (modelos + formatos). */
const VITRINE_CAROUSEL_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const VITRINE_H_SNAP_EASE = VITRINE_CAROUSEL_EASE;
const VITRINE_FORMAT_V_EASE = VITRINE_CAROUSEL_EASE;
const VITRINE_FORMAT_LINE_PX = 172;

const SAVANE_VITRINE_PACK_SVG_HTML =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4 14 12 10l8 4v6l-8 4-8-4z"/><path d="M12 10V22"/><path d="m4 14 8 4 8-4"/><path d="M8.5 5.5 12 4l3.5 1.5L12 7 8.5 5.5Z"/><path d="M12 4v6"/></svg>';

export function buildSavaneVitrineCss() {
  const s = 'html[data-savane-layout="vitrine"]';
  return `
    ${s} {
      --savane-vitrine-snap: ${VITRINE_SNAP_MS}ms;
      --savane-vitrine-h-snap: ${VITRINE_H_SNAP_MS}ms;
      --savane-vitrine-ease: ${VITRINE_EASE};
      --savane-vitrine-h-ease: ${VITRINE_CAROUSEL_EASE};
      --savane-vitrine-carousel-ease: ${VITRINE_CAROUSEL_EASE};
      --savane-vitrine-format-settle: ${VITRINE_FORMAT_SETTLE_MS}ms;
      --savane-vitrine-format-ease: ${VITRINE_CAROUSEL_EASE};
    }
    ${s} body {
      overflow: hidden;
      overflow-x: clip;
      height: 100dvh;
      max-height: 100dvh;
      max-width: 100vw;
      overscroll-behavior: none;
      background: #fff;
    }
    ${s} html {
      overflow-x: clip;
      max-width: 100%;
      overscroll-behavior: none;
    }
    ${s} #app-shell .wrap.savane-wrap-with-filters,
    ${s} .toolbar {
      background: #fff;
    }
    ${s} #app-shell.app-shell-b2b-facet {
      display: flex;
      flex-direction: column;
      height: 100dvh;
      max-height: 100dvh;
      overflow: hidden;
      overflow-x: clip;
      max-width: 100vw;
      overscroll-behavior: none;
      padding-bottom: 0;
    }
    ${s} #app-shell .wrap.savane-wrap-with-filters {
      flex: 1 1 auto;
      min-height: 0;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      overflow-x: clip;
      margin-bottom: 0;
      padding-bottom: 0;
    }
    ${s} .b2b-facet-masthead-stat,
    ${s} .regime-panel,
    ${s} .savane-mobile-qty-bar,
    ${s} .catalog-powered,
    ${s} .savane-catalog-crosslink,
    ${s} .catalog-mobile-sticky-head { display: none !important; }
    ${s} .toolbar {
      flex: 0 0 auto;
      margin-bottom: 2px;
      padding-top: 2px;
    }
    ${s} .toolbar-main .search {
      min-height: 40px;
      font-size: 0.9rem;
    }
    ${s} #fab-stack {
      position: fixed;
      right: 10px;
      left: auto;
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      z-index: 45;
    }
    ${s} #fab-stack .fab,
    ${s} .fab.savane-vitrine-format-fab {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: #181a1b;
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #fff;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.28);
    }
    ${s} #fab-stack .fab:hover,
    ${s} .fab.savane-vitrine-format-fab:hover {
      background: #242628;
      border-color: rgba(255, 255, 255, 0.16);
      color: #fff;
    }
    ${s} #fab-stack .cart-fab svg {
      stroke: #fff;
    }
    ${s} #fab-stack .cart-fab-badge {
      border-color: #181a1b;
    }
  ${s} @media (max-width: 720px) {
      ${s} .savane-filter-rail { display: none !important; }
    }
    ${s} #catalogo.catalogo-classic-fallback { display: none !important; }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] #catalogo.catalogo-classic-fallback {
      display: block !important;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      -webkit-overflow-scrolling: touch;
      box-sizing: border-box;
    }
    html.savane-vitrine-ui-classic.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] #catalogo.catalogo-classic-fallback {
      padding-right: calc(var(--vitrine-sacred-rail, 5.35rem) + 12px);
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-format-chrome-only) {
      display: none !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui) .b2b-facet-masthead-block {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 145;
      background: #fff;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui) .wrap.savane-wrap-with-filters {
      padding-top: var(--savane-classic-head-inset, var(--savane-masthead-h, 58px));
      box-sizing: border-box;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .b2b-facet-filter-fab {
      display: none !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .savane-vitrine-format-badge {
      display: none !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .savane-vitrine-format-mobile-dock {
      max-width: 3.25rem;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .model-row.savane-classic-format-jump {
      outline: 2px solid color-mix(in srgb, var(--accent, #c45c26) 55%, transparent);
      outline-offset: 2px;
      transition: outline-color 0.35s ease;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] body {
      overflow: auto;
      height: auto;
      max-height: none;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] #app-shell.app-shell-b2b-facet {
      height: auto;
      max-height: none;
      overflow: visible;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] #app-shell .wrap.savane-wrap-with-filters {
      overflow: visible;
      min-height: auto;
    }
    /* Modo detalhes ≈ catalogo-savane-p38 (lista acordeão + filtros), mesma página que vitrine/galeria */
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .b2b-facet-masthead-stat {
      display: flex !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .regime-panel {
      display: block !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .catalog-powered {
      display: block !important;
    }
    ${s} .b2b-facet-masthead-block {
      flex: 0 0 auto;
    }
    html[data-savane-layout="vitrine"] .lightbox.open {
      z-index: 260;
    }
    ${s} .b2b-facet-masthead-wrap {
      position: sticky;
      top: 0;
      z-index: 130;
      flex: 0 0 auto;
      background: #fff;
    }
    ${s} .b2b-facet-masthead-wrap header.savane-masthead {
      position: relative;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .wrap.savane-wrap-with-filters > .toolbar {
      display: none !important;
    }
    ${s} .savane-masthead--lean:not(.savane-masthead--brand-dark) .savane-vitrine-mobile-search-toggle {
      background: rgba(0, 0, 0, 0.07);
      color: #181a1b;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-mobile-search-toggle {
      position: absolute;
      right: 58px;
      top: 50%;
      transform: translateY(-50%);
      z-index: 20;
      width: 42px;
      height: 42px;
      margin: 0;
      padding: 0;
      border: none;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
  html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mobile-search-toggle {
      display: none !important;
    }
    ${s} .savane-vitrine-mobile-search-toggle svg {
      width: 22px;
      height: 22px;
      stroke: currentColor;
      fill: none;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    ${s} .savane-vitrine-mobile-search-panel {
      position: fixed;
      inset: 0;
      z-index: 220;
      display: none;
      align-items: flex-start;
      justify-content: stretch;
      padding: calc(
          env(safe-area-inset-top, 0px) + var(--savane-mobile-search-inset, var(--savane-classic-head-inset, var(--savane-masthead-h, 58px))) + 8px
        )
        12px 12px;
      box-sizing: border-box;
      background: rgba(12, 13, 14, 0.42);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
    }
    html.savane-vitrine-mobile-search-open[data-savane-layout="vitrine"] .savane-vitrine-mobile-search-panel {
      display: flex;
    }
    ${s} .savane-vitrine-mobile-search-panel-inner {
      width: 100%;
      display: flex;
      gap: 8px;
      align-items: center;
    }
    ${s} .savane-vitrine-mobile-search-panel .search {
      flex: 1 1 auto;
      min-width: 0;
      min-height: 44px;
      padding: 10px 14px;
      font-size: 1rem;
      border-radius: 10px;
      border: 1px solid rgba(0, 0, 0, 0.12);
      background: #fff;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-mobile-search-go {
      flex: 0 0 auto;
      min-height: 44px;
      padding: 0 14px;
      border: none;
      border-radius: 10px;
      background: var(--accent, #c45c26);
      color: #fff;
      font-size: 0.88rem;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    ${s} .savane-vitrine-mobile-search-close {
      flex: 0 0 auto;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 10px;
      background: #181a1b;
      color: #fff;
      font-size: 1.35rem;
      line-height: 1;
      cursor: pointer;
    }
    ${s} .savane-vitrine-mobile-search-panel {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }
    ${s} .savane-vitrine-search-suggest {
      width: 100%;
      max-height: min(56vh, 440px);
      overflow: auto;
      -webkit-overflow-scrolling: touch;
      border-radius: 12px;
      background: #fff;
      border: 1px solid rgba(0, 0, 0, 0.1);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-search-suggest[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-search-suggest-empty {
      margin: 0;
      padding: 14px 16px;
      font-size: 0.85rem;
      color: #666;
    }
    ${s} .savane-vitrine-search-suggest-item {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      width: 100%;
      text-align: left;
      padding: 12px 14px;
      border: none;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
      background: #fff;
      color: #181a1b;
      font-family: inherit;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    ${s} .savane-vitrine-search-suggest-item:last-child {
      border-bottom: none;
    }
    ${s} .savane-vitrine-search-suggest-item.is-active,
    ${s} .savane-vitrine-search-suggest-item:active {
      background: color-mix(in srgb, var(--accent, #c45c26) 12%, #fff);
    }
    ${s} .savane-vitrine-search-suggest-fmt {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      color: var(--accent, #c45c26);
    }
    ${s} .savane-vitrine-search-suggest-title {
      font-size: 0.92rem;
      font-weight: 600;
      line-height: 1.25;
    }
    html.savane-vitrine-search-in-header .savane-vitrine-search-suggest {
      position: fixed;
      z-index: 240;
      max-width: min(420px, calc(100vw - 24px));
    }
    ${s} .savane-vitrine-view-mode-fab {
      position: absolute;
      right: max(10px, env(safe-area-inset-right, 0px));
      top: 50%;
      transform: translateY(-50%);
      z-index: 20;
    }
    ${s} .savane-vitrine-view-mode-fab-trigger {
      width: 44px;
      height: 44px;
      padding: 0;
      margin: 0;
      border: none;
      border-radius: 999px;
      background: #181a1b;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.28);
      -webkit-tap-highlight-color: transparent;
    }
    ${s} .savane-vitrine-view-mode-fab.is-open .savane-vitrine-view-mode-fab-trigger {
      background: #fff;
      color: #181a1b;
    }
    ${s} .savane-vitrine-view-mode-icon {
      display: block;
      width: 26px;
      height: 26px;
      background: currentColor;
      mask-size: 22px 22px;
      mask-repeat: no-repeat;
      mask-position: center;
      -webkit-mask-size: 22px 22px;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
    }
    ${s} .savane-vitrine-view-mode-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      padding: 6px;
      margin: 0;
      list-style: none;
      border-radius: 14px;
      background: rgba(12, 13, 14, 0.94);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
      display: flex;
      flex-direction: column;
      gap: 4px;
      opacity: 0;
      visibility: hidden;
      transform: translateY(-8px) scale(0.96);
      transform-origin: top right;
      transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s;
      pointer-events: none;
    }
    ${s} .savane-vitrine-view-mode-fab.is-open .savane-vitrine-view-mode-menu {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    ${s} .savane-vitrine-view-mode-menu-item {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      border-radius: 12px;
      background: transparent;
      color: rgba(255, 255, 255, 0.72);
      cursor: pointer;
      transition: background 0.18s ease, color 0.18s ease;
    }
    ${s} .savane-vitrine-view-mode-menu-item.is-active {
      background: #fff;
      color: #181a1b;
    }
    ${s} .savane-vitrine-view-mode-menu-item:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    html.savane-vitrine-ui-grid[data-savane-layout="vitrine"]:not(.savane-vitrine-ui-classic) ${s} .wrap.savane-wrap-with-filters > .toolbar,
    html.savane-vitrine-ui-grid[data-savane-layout="vitrine"]:not(.savane-vitrine-ui-classic) ${s} .b2b-facet-masthead-stat {
      display: none !important;
    }
    html.savane-vitrine-ui-classic[data-savane-layout="vitrine"] .wrap.savane-wrap-with-filters > .toolbar {
      display: flex !important;
    }
    ${s} .savane-vitrine-mount {
      flex: 1 1 auto;
      min-height: 0;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      overflow-x: clip;
      box-sizing: border-box;
      padding: 0 0 4px;
      background: #fff;
    }
    ${s} .savane-vitrine-stage {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1180px;
      perspective-origin: 50% 44%;
      touch-action: none;
      user-select: none;
      overflow: hidden;
      background: #fff;
    }
    ${s} .savane-vitrine-track-wrap,
    ${s} .savane-vitrine-track {
      background: #fff;
    }
    ${s} .savane-vitrine-peek {
      position: absolute;
      left: 0;
      right: 0;
      z-index: 6;
      pointer-events: none;
      text-align: center;
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-size: 0.95rem;
      letter-spacing: 0.1em;
      color: var(--muted);
      opacity: 0;
      transition: opacity 0.12s linear;
      padding: 4px 12px;
    }
    ${s} .savane-vitrine-peek-top { top: 2px; }
    ${s} .savane-vitrine-peek-bottom { bottom: 2px; }
    ${s} .savane-vitrine-stage.is-drag-v .savane-vitrine-peek { opacity: 0.55; }
    ${s} .savane-vitrine-stage.is-format-limit-top .savane-vitrine-peek-top,
    ${s} .savane-vitrine-stage.is-format-limit-bottom .savane-vitrine-peek-bottom {
      opacity: 0.9;
      color: var(--accent);
    }
    ${s} .savane-vitrine-format-badge {
      position: absolute;
      top: 4px;
      left: 10px;
      right: auto;
      transform: none;
      z-index: 7;
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-size: clamp(1.1rem, 4.6vw, 1.45rem);
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--text-strong);
      opacity: 0.82;
      text-shadow: none;
      pointer-events: none;
      transition: opacity 0.15s;
    }
    ${s} .savane-vitrine-stage.is-format-plate-drag .savane-vitrine-peek {
      opacity: 0.55;
    }
    ${s} .savane-vitrine-format-rail {
      position: absolute;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      z-index: 11;
      height: min(58dvh, 400px);
      width: 52px;
      pointer-events: none;
    }
    ${s} .savane-vitrine-format-rail-hit {
      pointer-events: none;
      width: 52px;
      height: 100%;
      margin-left: auto;
      touch-action: auto;
      cursor: default;
    }
    ${s} .savane-vitrine-format-rail-index {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      align-items: flex-end;
      height: 100%;
      gap: 3px;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 6px 4px 6px 0;
      user-select: none;
      pointer-events: auto;
      touch-action: pan-y;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    ${s} .savane-vitrine-format-rail-item {
      font-size: clamp(0.48rem, 1.5vw, 0.62rem);
      line-height: 1.05;
      color: var(--muted, #888);
      font-variant-numeric: tabular-nums;
      text-align: right;
      padding: 0 1px;
      white-space: nowrap;
      pointer-events: auto;
      cursor: pointer;
    }
    ${s} .savane-vitrine-format-rail-item.is-active,
    ${s} .savane-vitrine-format-rail-item.is-preview {
      color: var(--accent, #c45c26);
      font-weight: 700;
    }
    ${s} .savane-vitrine-format-rail-bubble {
      position: fixed;
      z-index: 60;
      min-width: 80px;
      padding: 10px 16px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.95);
      box-shadow: 0 10px 32px rgba(0, 0, 0, 0.14);
      font-size: 1.05rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: #1a1a1a;
      pointer-events: none;
      transform: translate(calc(-100% - 14px), -50%);
      white-space: nowrap;
    }
    ${s} .savane-vitrine-format-roll {
      display: none !important;
    }
    ${s} .savane-vitrine-format-roll-window {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      perspective: 1400px;
      perspective-origin: 50% 48%;
      -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 2.5%, #000 97.5%, transparent 100%);
      mask-image: linear-gradient(180deg, transparent 0%, #000 2.5%, #000 97.5%, transparent 100%);
    }
    ${s} .savane-vitrine-format-roll-track {
      will-change: transform;
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-format-roll-slot {
      height: min(24dvh, ${VITRINE_FORMAT_LINE_PX}px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      transform-style: preserve-3d;
      transform-origin: center center;
      overflow: visible;
      transition: none;
    }
    ${s} .savane-vitrine-stage.is-format-snapping .savane-vitrine-format-roll-slot {
      transition:
        transform var(--savane-vitrine-format-settle-live, var(--savane-vitrine-format-settle))
          var(--savane-vitrine-format-ease),
        opacity calc(var(--savane-vitrine-format-settle-live, var(--savane-vitrine-format-settle)) * 0.72)
          var(--savane-vitrine-format-ease);
    }
    ${s} .savane-vitrine-format-roll-lbl {
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-size: clamp(0.82rem, 3.4vw, 0.95rem);
      letter-spacing: 0.1em;
      color: var(--muted);
      line-height: 1.15;
      width: 6.5rem;
      max-width: 48vw;
      text-align: center;
      white-space: normal;
      word-break: break-word;
    }
    ${s} .savane-vitrine-format-roll-slot.is-active .savane-vitrine-format-roll-lbl {
      color: var(--text-strong);
      font-size: clamp(1rem, 4.2vw, 1.18rem);
      font-weight: 600;
    }
    ${s} .savane-vitrine-format-roll-piece-inner {
      display: flex;
      align-items: center;
      justify-content: center;
      width: min(72vw, 228px);
      max-height: min(19dvh, 148px);
      aspect-ratio: var(--vitrine-fmt-aspect, 1);
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-format-roll-piece-inner.is-square {
      width: min(52vw, 148px);
      height: min(52vw, 148px);
      max-height: min(52vw, 148px);
    }
    ${s} .savane-vitrine-format-roll-piece-inner.is-ruler {
      width: min(76vw, 284px);
      max-height: min(12dvh, 76px);
      height: auto;
      aspect-ratio: var(--vitrine-fmt-aspect, 6 / 1);
      overflow: visible;
      padding: 0 6px;
      box-sizing: content-box;
    }
    ${s} .savane-vitrine-format-roll-piece-inner.is-slim-fill {
      width: min(54vw, 156px);
      height: min(54vw, 156px);
      max-height: min(54vw, 156px);
      aspect-ratio: 1 / 1;
    }
    /* Área de exposição: caixa transparente; foto original com contain — cabe inteira, sem ampliar além dos pixels nativos */
    ${s} .savane-vitrine-exhibit-window,
    ${s} .savane-vitrine-prism-face,
    ${s} .savane-vitrine-format-roll-piece-inner,
    ${s} .savane-vitrine-film-thumb,
    ${s} .savane-vitrine-mood-face-thumb,
    ${s} .savane-vitrine-mood-slot.is-piece {
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      overflow: hidden;
      background: transparent;
    }
    ${s} .savane-vitrine-exhibit-window img,
    ${s} .savane-vitrine-prism-face img,
    ${s} .savane-vitrine-format-roll-piece-inner img,
    ${s} .savane-vitrine-film-thumb img,
    ${s} .savane-vitrine-mood-face-thumb img,
    ${s} .savane-vitrine-mood-slot.is-piece img {
      display: block;
      object-fit: contain;
      object-position: center center;
      transform: none;
      transform-origin: center center;
      pointer-events: none;
      flex: 0 0 auto;
    }
    ${s} .savane-vitrine-exhibit-window img:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-prism-face img:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-format-roll-piece-inner img:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-film-thumb img:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-mood-face-thumb img:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-mood-slot.is-piece img:not(.is-exhibit-fitted) {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: 100% !important;
    }
    ${s} .savane-vitrine-prism-face img.is-exhibit-fitted:not(.is-ruler-landscape-turn) {
      max-width: 100%;
      max-height: 100%;
    }
    ${s} .savane-vitrine-exhibit-window img.is-exhibit-fitted.is-ruler-landscape-turn,
    ${s} .savane-vitrine-prism-face img.is-exhibit-fitted.is-ruler-landscape-turn,
    ${s} .savane-vitrine-format-roll-piece-inner img.is-exhibit-fitted.is-ruler-landscape-turn,
    ${s} .savane-vitrine-film-thumb img.is-exhibit-fitted.is-ruler-landscape-turn,
    ${s} .savane-vitrine-mood-slot.is-piece img.is-exhibit-fitted.is-ruler-landscape-turn {
      max-width: none !important;
      max-height: none !important;
      transform: rotate(-90deg) translateZ(0);
      backface-visibility: hidden;
    }
    ${s} .savane-vitrine-prism-face img.is-ruler-landscape-turn,
    ${s} .savane-vitrine-format-roll-piece-inner img.is-ruler-landscape-turn {
      transform: rotate(-90deg);
      object-fit: contain;
      transform-origin: center center;
    }
    ${s} .savane-vitrine-film-thumb img.is-ruler-landscape-turn:not(.is-exhibit-fitted),
    ${s} .savane-vitrine-mood-face-thumb img.is-ruler-landscape-turn:not(.is-exhibit-fitted) {
      transform: rotate(-90deg);
      object-fit: contain;
      transform-origin: center center;
      width: auto !important;
      height: auto !important;
      max-width: none !important;
      max-height: none !important;
    }
    ${s} .savane-vitrine-film-thumb img.is-exhibit-fitted.is-ruler-landscape-turn,
    ${s} .savane-vitrine-mood-face-thumb img.is-exhibit-fitted.is-ruler-landscape-turn {
      max-width: none !important;
      max-height: none !important;
      transform: rotate(-90deg) translateZ(0);
      object-fit: contain;
      transform-origin: center center;
    }
    ${s} .savane-vitrine-slide-inner.is-slim-fill {
      width: min(62vw, 236px);
      height: auto;
      max-height: min(40dvh, 280px);
      aspect-ratio: var(--vitrine-fmt-aspect, 1);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-slim-fill {
      width: min(64vw, 248px);
      max-height: min(44dvh, 300px);
    }
    ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-slim-fill {
      width: min(48vw, 168px);
      max-height: min(30dvh, 220px);
    }
    ${s} .savane-vitrine-slide-inner.is-slim-fill .savane-vitrine-prism-face,
    ${s} .savane-vitrine-format-roll-piece-inner.is-slim-fill {
      background: #fff;
      border-radius: 6px;
    }
    ${s} .savane-vitrine-slide-inner.is-slim-bar,
    ${s} .savane-vitrine-format-roll-piece-inner.is-slim-bar {
      width: min(62vw, 236px);
      max-height: min(32dvh, 220px);
      height: auto;
      aspect-ratio: var(--vitrine-fmt-aspect, 2 / 1);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-slim-bar {
      width: min(68vw, 264px);
      max-height: min(36dvh, 248px);
    }
    ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-slim-bar {
      width: min(52vw, 196px);
      max-height: min(26dvh, 176px);
    }
    ${s} .savane-vitrine-format-roll-piece-inner.is-slim-bar {
      width: min(48vw, 148px);
      max-height: min(16dvh, 88px);
    }
    ${s} .savane-vitrine-slide-inner.is-slim-bar .savane-vitrine-prism-face,
    ${s} .savane-vitrine-format-roll-piece-inner.is-slim-bar .savane-vitrine-prism-face {
      overflow: visible;
      background: #fff;
      border-radius: 6px;
    }
    ${s} .savane-vitrine-format-roll-piece-inner img.savane-vitrine-piece-face,
    ${s} .savane-vitrine-format-roll-piece-inner img.savane-vitrine-piece-trim {
      filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.12));
    }
    ${s} .savane-vitrine-format-roll-piece-inner img.savane-vitrine-piece-fallback {
      mix-blend-mode: multiply;
    }
    ${s} .savane-vitrine-track-wrap {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      will-change: transform;
    }
    ${s} .savane-vitrine-track {
      position: relative;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      height: min(100%, min(52dvh, 372px));
      margin: 0 auto;
      box-sizing: border-box;
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-slide {
      position: absolute;
      left: 50%;
      top: 50%;
      width: auto;
      height: auto;
      margin: 0;
      border: none;
      padding: 0;
      background: transparent;
      cursor: pointer;
      transform-style: preserve-3d;
      transform-origin: center center;
      transition:
        transform ${VITRINE_SNAP_MS}ms ${VITRINE_EASE},
        opacity 0.22s ${VITRINE_EASE},
        filter 0.22s ${VITRINE_EASE};
      filter: none;
      will-change: transform, opacity;
    }
    ${s} .savane-vitrine-stage.is-dragging .savane-vitrine-slide,
    ${s} .savane-vitrine-stage.is-dragging .savane-vitrine-prism {
      transition: transform 0s, opacity 0.08s linear, filter 0.08s linear;
    }
    ${s} .savane-vitrine-stage.is-snapping .savane-vitrine-slide {
      transition:
        transform var(--savane-vitrine-snap-live, var(--savane-vitrine-h-snap)) var(--savane-vitrine-carousel-ease),
        opacity var(--savane-vitrine-snap-live, var(--savane-vitrine-h-snap)) var(--savane-vitrine-carousel-ease),
        filter 0.16s var(--savane-vitrine-carousel-ease);
    }
    ${s} .savane-vitrine-stage.is-snapping .savane-vitrine-prism {
      transition: transform var(--savane-vitrine-snap-live, var(--savane-vitrine-h-snap)) var(--savane-vitrine-carousel-ease);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner {
      background: ${VITRINE_PLATE_FORGE_BG};
      box-shadow:
        0 0 0 1px rgba(15, 23, 42, 0.07),
        inset 0 1px 0 rgba(255, 255, 255, 0.85);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-plate-breeze-host {
      overflow: hidden;
      position: relative;
      background: ${VITRINE_PLATE_FORGE_BG};
    }
    ${s} .savane-vitrine-plate-breeze {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      background: ${VITRINE_PLATE_FORGE_BG};
    }
    ${s} .savane-vitrine-plate-breeze-layer {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 1;
      will-change: transform, filter;
      background: ${VITRINE_PLATE_FORGE_BG};
    }
    ${s} .savane-vitrine-plate-breeze-layer .savane-vitrine-prism {
      width: 100%;
      height: 100%;
    }
    ${s} .savane-vitrine-plate-breeze.is-snapping .savane-vitrine-plate-breeze-layer {
      transition:
        transform var(--savane-vitrine-breeze-ms, ${VITRINE_FORMAT_BREEZE_MS}ms) var(--savane-vitrine-carousel-ease),
        filter var(--savane-vitrine-breeze-ms, ${VITRINE_FORMAT_BREEZE_MS}ms) ease;
    }
    ${s} .savane-vitrine-plate-breeze.is-snapping.is-breeze-blur .savane-vitrine-plate-breeze-layer.is-incoming {
      animation: savane-vitrine-breeze-incoming-blur var(--savane-vitrine-breeze-ms, ${VITRINE_FORMAT_BREEZE_MS}ms)
        var(--savane-vitrine-carousel-ease) forwards;
    }
  @keyframes savane-vitrine-breeze-incoming-blur {
    0% { filter: blur(0); }
    42% { filter: blur(2px); }
    100% { filter: blur(0); }
  }
    ${s} .savane-vitrine-plate-breeze-layer.is-forging .savane-vitrine-prism-face img {
      opacity: 0;
    }
    ${s} .savane-vitrine-plate-breeze-layer.is-forging.is-decoded .savane-vitrine-prism-face img {
      opacity: 1;
      transition: opacity 0.12s ease;
    }
    ${s} .savane-vitrine-mount.is-format-voila-pending #savane-vitrine-stage,
    ${s} .savane-vitrine-mount.is-format-voila-pending .savane-vitrine-filmstrip-wrap,
    ${s} .savane-vitrine-mount.is-format-voila-pending .savane-vitrine-counter,
    ${s} .savane-vitrine-mount.is-format-voila-pending .savane-vitrine-dock {
      opacity: 0;
      pointer-events: none;
    }
    html[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui):has(.savane-vitrine-mount.is-format-voila-pending)
      .savane-vitrine-format-mobile-dock,
    html[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui) body.is-loading .savane-vitrine-format-mobile-dock {
      opacity: 0;
      pointer-events: none;
    }
    ${s} .savane-vitrine-format-curtain {
      position: fixed;
      inset: 0;
      z-index: 120;
      background: #fff;
      pointer-events: auto;
      touch-action: none;
      opacity: 1;
      transition: opacity var(--savane-vitrine-curtain-reveal, ${VITRINE_FORMAT_CURTAIN_REVEAL_MS}ms) ease;
    }
    ${s} .savane-vitrine-format-curtain[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-format-curtain.is-dissolving {
      opacity: 0;
      pointer-events: none;
    }
    ${s} .savane-vitrine-format-curtain-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-stage,
    ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-view-bar,
    ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-counter,
    ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-dock,
    ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-format-rail {
      animation: savane-vitrine-curtain-reveal-stage var(--savane-vitrine-curtain-reveal, ${VITRINE_FORMAT_CURTAIN_REVEAL_MS}ms)
        ease forwards;
    }
    @keyframes savane-vitrine-curtain-reveal-stage {
      0% {
        opacity: 0.35;
        filter: blur(5px);
      }
      100% {
        opacity: 1;
        filter: blur(0);
      }
    }
    ${s} .savane-vitrine-slide.is-center {
      filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.11));
      cursor: pointer;
      z-index: 12 !important;
    }
    ${s} .savane-vitrine-slide-inner {
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border-radius: 0;
      box-shadow: none;
      overflow: hidden;
      box-sizing: border-box;
      width: min(68vw, 268px);
      height: auto;
      max-height: min(40dvh, 300px);
      aspect-ratio: var(--vitrine-fmt-aspect, 1);
      transform-style: preserve-3d;
    }
    ${s} .savane-vitrine-prism {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transform-origin: center center;
      will-change: transform;
    }
    ${s} .savane-vitrine-prism-face {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      backface-visibility: hidden;
      border-radius: 4px;
      overflow: hidden;
    }
    ${s} .savane-vitrine-slide.is-peek {
      pointer-events: none;
    }
    ${s} .savane-vitrine-slide.is-peek .savane-vitrine-prism-face {
      border-radius: 10% / 8%;
      box-shadow: 0 6px 14px rgba(0, 0, 0, 0.06);
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek-prev .savane-vitrine-prism-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek-next .savane-vitrine-prism-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek .savane-vitrine-prism-face {
      clip-path: none;
    }
    ${s} .savane-vitrine-stage:not(.is-flat-carousel) .savane-vitrine-slide.is-peek-prev .savane-vitrine-prism-face {
      clip-path: polygon(0% 18%, 36% 6%, 40% 94%, 0% 82%);
    }
    ${s} .savane-vitrine-stage:not(.is-flat-carousel) .savane-vitrine-slide.is-peek-next .savane-vitrine-prism-face {
      clip-path: polygon(64% 6%, 100% 18%, 100% 82%, 60% 94%);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner {
      width: min(74vw, 292px);
      max-height: min(44dvh, 340px);
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-slide.is-center .savane-vitrine-slide-inner:not(.is-ruler):not(.is-mobile-bare-stage) {
      width: min(94vw, 440px);
      max-height: min(58dvh, 520px);
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-square {
      width: min(88vw, 360px, 52dvh);
      height: min(88vw, 360px, 52dvh);
      max-height: min(88vw, 360px, 52dvh);
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
      width: min(96vw, 480px) !important;
      max-height: min(40dvh, 280px) !important;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage {
      padding-left: 0;
      padding-right: 0;
    }
    ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner {
      width: min(46vw, 168px);
      max-height: min(26dvh, 168px);
    }
    ${s} .savane-vitrine-slide.is-peek .savane-vitrine-slide-inner {
      width: min(40vw, 148px);
      max-height: min(22dvh, 148px);
    }
    ${s} .savane-vitrine-slide-inner.is-square {
      width: min(58vw, 220px, 34dvh);
      height: min(58vw, 220px, 34dvh);
      max-height: min(58vw, 220px, 34dvh);
      aspect-ratio: 1 / 1;
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-square {
      width: min(62vw, 228px, 36dvh);
      height: min(62vw, 228px, 36dvh);
      max-height: min(62vw, 228px, 36dvh);
    }
    ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-square {
      width: min(46vw, 162px, 28dvh);
      height: min(46vw, 162px, 28dvh);
      max-height: min(46vw, 162px, 28dvh);
    }
    ${s} .savane-vitrine-slide-inner.is-ruler {
      width: min(88vw, 360px) !important;
      max-height: min(30dvh, 200px) !important;
      height: auto;
      aspect-ratio: var(--vitrine-fmt-aspect, 113 / 27);
    }
    ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
      width: min(92vw, 400px) !important;
      max-height: min(34dvh, 228px) !important;
    }
    ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-ruler {
      width: min(76vw, 300px) !important;
      max-height: min(24dvh, 160px) !important;
    }
    ${s} .savane-vitrine-slide-inner.is-ruler .savane-vitrine-prism-face {
      background: transparent;
      overflow: hidden;
    }
    ${s} .savane-vitrine-slide-inner.is-ruler .savane-vitrine-prism-face img.is-exhibit-fitted {
      object-fit: contain !important;
      object-position: center center;
    }
    ${s} .savane-vitrine-slide-inner.is-ruler .savane-vitrine-prism-face img.is-ruler-landscape-turn.is-exhibit-fitted {
      object-fit: contain !important;
      transform: rotate(-90deg);
      transform-origin: center center;
    }
    ${s} .savane-vitrine-slide img.savane-vitrine-piece-face,
    ${s} .savane-vitrine-slide img.savane-vitrine-piece-trim {
      filter: drop-shadow(0 14px 22px rgba(0, 0, 0, 0.14));
    }
    ${s} .savane-vitrine-slide img.savane-vitrine-piece-fallback,
    ${s} .savane-vitrine-format-roll-piece-inner img.savane-vitrine-piece-fallback {
      mix-blend-mode: multiply;
    }
    ${s} .savane-vitrine-slide img.savane-vitrine-piece-light,
    ${s} .savane-vitrine-format-roll-piece-inner img.savane-vitrine-piece-light {
      mix-blend-mode: multiply;
      filter: drop-shadow(0 10px 18px rgba(0, 0, 0, 0.11)) drop-shadow(0 3px 7px rgba(0, 0, 0, 0.07));
    }
    ${s} .savane-vitrine-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 9;
      width: 36px;
      height: 36px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: rgba(255,255,255,.94);
      font-size: 1.25rem;
      cursor: pointer;
      box-shadow: 0 3px 12px rgba(0,0,0,.08);
    }
    ${s} .savane-vitrine-nav.prev { left: 2px; }
    ${s} .savane-vitrine-nav.next { right: 2px; }
    @media (max-width: 720px) {
      ${s} .savane-vitrine-nav {
        opacity: 0;
        pointer-events: none;
      }
      ${s} .savane-vitrine-format-rail,
      ${s} .savane-vitrine-format-rail-bubble {
        display: none !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow-x: clip;
        max-width: 100%;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage {
        flex: 1 1 auto;
        min-height: min(44dvh, 360px);
        max-height: none;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-track-wrap {
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner:not(.is-mobile-bare-stage) {
        width: min(96vw, 560px) !important;
        max-width: 96vw !important;
        max-height: min(calc(100dvh - 300px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)), 86dvh) !important;
        height: auto !important;
        aspect-ratio: var(--vitrine-fmt-aspect, 1) !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
        max-height: min(calc(100dvh - 300px - env(safe-area-inset-top, 0px)), 42dvh) !important;
        width: min(96vw, 520px) !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide:not(.is-center) {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center {
        filter: none;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center img.savane-vitrine-piece-face,
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center img.savane-vitrine-piece-trim {
        filter: drop-shadow(0 12px 20px rgba(0, 0, 0, 0.14));
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-mobile-bare-stage,
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-mobile-bare-stage .savane-vitrine-prism,
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-mobile-bare-stage .savane-vitrine-prism-face {
        background: transparent !important;
        overflow: visible !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        aspect-ratio: unset !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel.is-mobile-solo-stage:not(.is-dragging) .savane-vitrine-slide.is-center {
        transform: translate(-50%, -50%) scale(1) !important;
        opacity: 1 !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-mobile-bare-stage {
        width: min(var(--vitrine-bare-w, 96vw), 560px) !important;
        height: min(
          var(--vitrine-bare-h, 56dvh),
          calc(
            100dvh - var(--savane-masthead-h, 56px) - var(--vitrine-lookbook-chrome, 12.75rem) -
              env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)
          ),
          56dvh
        ) !important;
        max-width: min(96vw, 560px) !important;
        max-height: min(
          calc(
            100dvh - var(--savane-masthead-h, 56px) - var(--vitrine-lookbook-chrome, 12.75rem) -
              env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)
          ),
          56dvh
        ) !important;
        aspect-ratio: unset !important;
        overflow: hidden;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-mobile-bare-stage .savane-vitrine-prism-face {
        overflow: hidden !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide-inner .savane-vitrine-prism-face {
        background: transparent !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-stage .savane-vitrine-format-badge {
        display: none !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-peek,
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-roll-lbl {
        display: none !important;
        visibility: hidden !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-mobile-dock {
        position: fixed;
        left: max(10px, env(safe-area-inset-left, 0px));
        bottom: calc(10px + env(safe-area-inset-bottom, 0px));
        z-index: 44;
        isolation: isolate;
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        max-width: min(48vw, 10.5rem);
        pointer-events: none;
      }
      html.savane-vitrine-format-sheet-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        .savane-vitrine-format-mobile-dock {
        display: none !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-mobile-dock[hidden] {
        display: none !important;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-mobile-dock .fab.savane-vitrine-format-fab {
        position: relative;
        left: auto;
        bottom: auto;
        flex: 0 0 48px;
        pointer-events: auto;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-mobile-dock #savane-vitrine-format-badge.is-mobile-dock {
        position: relative;
        top: auto;
        left: auto;
        right: auto;
        bottom: auto;
        flex: 1 1 auto;
        min-width: 0;
        height: auto;
        min-height: 48px;
        display: flex;
        align-items: center;
        justify-content: flex-start;
        margin: 0;
        padding: 0 4px 0 2px;
        font-family: "Montserrat", system-ui, sans-serif;
        font-size: 0.98rem;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0;
        color: #2a2a2a;
        opacity: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-shadow: none;
        pointer-events: none;
      }
      html[data-savane-layout="vitrine"]:not(.savane-vitrine-ui-classic):has(.b2b-facet-filter-fab.is-visible)
        ${s}:not(.savane-vitrine-desktop-ui)
        .savane-vitrine-format-mobile-dock {
        bottom: calc(62px + env(safe-area-inset-bottom, 0px));
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-format-roll-slot {
        height: min(28dvh, ${VITRINE_FORMAT_LINE_PX}px);
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock #savane-vitrine-view-bar {
        order: 2;
        margin-top: -2px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock #savane-vitrine-stage {
        order: 1;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock #savane-vitrine-dock {
        order: 3;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock #savane-vitrine-counter {
        order: 4;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock {
        --vitrine-lookbook-chrome: calc(12.75rem + env(safe-area-inset-bottom, 0px));
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock #savane-vitrine-stage {
        flex: 1 1 0;
        min-height: 0;
        max-height: calc(
          100dvh - var(--savane-masthead-h, 56px) - var(--vitrine-lookbook-chrome) - env(safe-area-inset-top, 0px)
        );
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-view-bar {
        flex: 0 0 auto;
        flex-direction: row;
        align-items: center;
        gap: 8px;
        padding: 2px 8px 4px;
        min-width: 0;
        width: 100%;
        max-width: 100%;
        box-sizing: border-box;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-filmstrip-wrap {
        flex: 1 1 auto;
        min-width: 0;
        max-width: 100%;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock {
        margin: 0 8px 2px;
        padding: 4px 8px calc(6px + env(safe-area-inset-bottom, 0px)) 4px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-title {
        font-size: 0.92rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-desc {
        margin: 2px 0 0;
        min-height: 1.15em;
        font-size: 0.65rem;
        line-height: 1.25;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-badges {
        margin-bottom: 4px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-badges .catalog-card-badge-row > * {
        min-height: 1.45rem;
        font-size: 0.62rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-vitals {
        display: block;
        margin-top: 4px;
        padding-top: 0;
        border-top: none;
        min-height: 0;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vitals {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-vital-shop-m2 {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-width: 4.75rem;
        padding: 4px 8px;
        text-align: center;
        border-left: 1px solid rgba(0, 0, 0, 0.08);
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-vital-shop-m2 .savane-vitrine-dock-vital-l {
        margin-bottom: 1px;
        font-size: 0.5rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-vital-shop-m2 .savane-vitrine-dock-vital-v {
        font-size: 0.82rem;
        min-height: 0;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-counter {
        padding: 0 6px 1px;
        font-size: 0.62rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-view-actions {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-film-thumb {
        --vitrine-film-thumb-h: 48px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-filmstrip {
        padding: 4px 4px 6px;
        gap: 8px;
        touch-action: pan-x;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-film-thumb {
        scroll-snap-align: center;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-grid-inner {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-grid {
        padding: 8px 10px calc(10px + env(safe-area-inset-bottom, 0px));
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-grid-card-title {
        font-size: 0.72rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) {
        --savane-vitrine-h-snap: 440ms;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-slide {
        transition:
          transform var(--savane-vitrine-h-snap, 440ms) var(--savane-vitrine-h-ease),
          opacity 0.32s var(--savane-vitrine-h-ease),
          filter 0.32s var(--savane-vitrine-h-ease);
      }
    }
    ${s} .fab.savane-vitrine-format-fab {
      position: fixed;
      left: max(10px, env(safe-area-inset-left, 0px));
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      z-index: 45;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      margin: 0;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }
    html[data-savane-layout="vitrine"]:not(.savane-vitrine-ui-classic):has(.b2b-facet-filter-fab.is-visible) ${s} .fab.savane-vitrine-format-fab {
      bottom: calc(62px + env(safe-area-inset-bottom, 0px));
    }
    ${s} .fab.savane-vitrine-format-fab[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-format-fab-ico {
      width: 24px;
      height: 24px;
      display: block;
      object-fit: contain;
      pointer-events: none;
      filter: brightness(0) invert(1);
    }
    ${s} .savane-vitrine-format-sheet {
      position: fixed;
      inset: 0;
      z-index: 96;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: none;
    }
    ${s} .savane-vitrine-format-sheet[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-format-sheet:not([hidden]) {
      pointer-events: auto;
    }
    ${s} .savane-vitrine-format-sheet-backdrop {
      position: absolute;
      inset: 0;
      margin: 0;
      padding: 0;
      border: none;
      background: rgba(8, 7, 10, 0.42);
      cursor: pointer;
    }
    ${s} .savane-vitrine-format-sheet-panel {
      position: relative;
      z-index: 1;
      width: min(100%, 26rem);
      max-height: min(70dvh, 520px);
      margin: 0 auto;
      padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px));
      border-radius: 18px 18px 0 0;
      background: #fff;
      box-shadow: 0 -10px 36px rgba(0, 0, 0, 0.16);
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 8px;
      animation: savaneVitrineFormatSheetIn 0.22s ease-out;
    }
    @keyframes savaneVitrineFormatSheetIn {
      from {
        transform: translateY(12px);
        opacity: 0.92;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
    ${s} .savane-vitrine-format-sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 4px;
      border-bottom: 1px solid var(--border, #e8e8e8);
    }
    ${s} .savane-vitrine-format-sheet-head h3 {
      margin: 0;
      font-family: "Bebas Neue", "Montserrat", sans-serif;
      font-size: 1.15rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    ${s} .savane-vitrine-format-sheet-close {
      border: none;
      background: transparent;
      font-size: 1.45rem;
      line-height: 1;
      padding: 4px 8px;
      color: var(--muted);
      cursor: pointer;
    }
    ${s} .savane-vitrine-format-sheet-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 6px 0 2px;
      scrollbar-width: thin;
    }
    ${s} .savane-vitrine-format-sheet-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 12px 10px;
      border: none;
      border-radius: 10px;
      background: transparent;
      font-family: "Montserrat", system-ui, sans-serif;
      font-size: 0.98rem;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: #2a2a2a;
      text-align: left;
      cursor: pointer;
    }
    ${s} .savane-vitrine-format-sheet-item:hover,
    ${s} .savane-vitrine-format-sheet-item:focus-visible {
      background: rgba(0, 0, 0, 0.04);
      outline: none;
    }
    ${s} .savane-vitrine-format-sheet-item.is-active {
      background: var(--accent-soft, rgba(196, 92, 38, 0.1));
      color: var(--accent, #c45c26);
      font-weight: 700;
    }
    ${s} .savane-vitrine-format-sheet-item-check {
      flex: 0 0 auto;
      width: 1.1rem;
      font-size: 0.9rem;
      opacity: 0;
      color: var(--accent, #c45c26);
    }
    ${s} .savane-vitrine-format-sheet-item.is-active .savane-vitrine-format-sheet-item-check {
      opacity: 1;
    }
    ${s} .savane-vitrine-format-sheet-empty {
      margin: 0;
      padding: 18px 16px 20px;
      font-size: 0.88rem;
      line-height: 1.4;
      color: var(--muted, #666);
      text-align: center;
    }
    ${s} .savane-vitrine-view-bar {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 10px;
      padding: 0 10px 4px;
      min-height: 0;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      overflow: hidden;
    }
    ${s} .savane-vitrine-filmstrip-wrap {
      flex: 1 1 auto;
      min-width: 0;
    }
    ${s} .savane-vitrine-filmstrip-wrap {
      overflow: hidden;
      width: 100%;
    }
    ${s} .savane-vitrine-filmstrip {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 4px 2px 6px;
      scroll-snap-type: x mandatory;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      touch-action: pan-x;
      overscroll-behavior-x: contain;
    }
    ${s} .savane-vitrine-filmstrip::-webkit-scrollbar {
      height: 4px;
    }
    ${s} .savane-vitrine-film-thumb {
      flex: 0 0 auto;
      width: auto;
      height: var(--vitrine-film-thumb-h, 44px);
      min-width: 22px;
      max-width: min(36vw, 220px);
      padding: 0;
      border: 2px solid transparent;
      border-radius: 6px;
      background: #f4f4f4;
      overflow: hidden;
      cursor: pointer;
      scroll-snap-align: center;
      aspect-ratio: var(--vitrine-thumb-aspect, 1);
      box-sizing: content-box;
      transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
    }
    ${s} .savane-vitrine-film-thumb.is-ruler-fmt {
      --vitrine-film-thumb-h: 34px;
      max-width: min(52vw, 280px);
    }
    ${s} .savane-vitrine-film-thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: center center;
      display: block;
    }
    ${s} .savane-vitrine-film-thumb.is-active {
      border-color: var(--accent, #c45c26);
      box-shadow: 0 0 0 1px rgba(196, 92, 38, 0.35);
      transform: scale(1.04);
    }
    ${s} .savane-vitrine-view-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
    ${s} .savane-vitrine-grid-toggle {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      width: 44px;
      min-height: 44px;
      padding: 4px 6px;
      border-radius: 10px;
      border: 1px solid var(--border, #ddd);
      background: #fff;
      color: #333;
      cursor: pointer;
      flex-shrink: 0;
    }
    ${s} .savane-vitrine-grid-toggle-icon {
      width: 20px;
      height: 20px;
      display: block;
      background: currentColor;
      mask-size: contain;
      mask-repeat: no-repeat;
      mask-position: center;
      -webkit-mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
    }
    ${s} .savane-vitrine-grid-toggle-label {
      font-size: 0.48rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      line-height: 1;
      color: var(--muted);
    }
    ${s} .savane-vitrine-grid-toggle[aria-pressed="true"] {
      background: var(--accent, #c45c26);
      border-color: var(--accent, #c45c26);
      color: #fff;
    }
    ${s} .savane-vitrine-grid {
      display: none;
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 8px 12px 12px;
      -webkit-overflow-scrolling: touch;
    }
    ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-stage,
    ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-view-bar,
    ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-counter,
    ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-dock {
      display: none !important;
    }
    ${s} .savane-vitrine-mount.is-grid-view {
      padding: 0;
    }
    ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-grid {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      min-height: 0;
    }
    ${s} .savane-vitrine-mount.is-format-chrome-only {
      position: fixed;
      inset: 0;
      z-index: 30;
      pointer-events: none;
      background: transparent !important;
      border: none !important;
      min-height: 0 !important;
      flex: none !important;
      padding: 0 !important;
      overflow: visible !important;
    }
    ${s} .savane-vitrine-mount.is-format-chrome-only > *:not(.savane-vitrine-format-rail):not(.savane-vitrine-format-rail-bubble):not(.savane-vitrine-format-sheet) {
      display: none !important;
    }
    ${s} .savane-vitrine-mount.is-format-chrome-only .savane-vitrine-format-rail,
    ${s} .savane-vitrine-mount.is-format-chrome-only .savane-vitrine-format-rail-bubble {
      pointer-events: auto;
    }
    ${s} .savane-vitrine-grid-inner {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 8px;
      align-items: start;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-view.is-grid-mobile-feed .savane-vitrine-grid {
      padding: 4px 6px calc(64px + env(safe-area-inset-bottom, 0px));
      -webkit-overflow-scrolling: touch;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-inner {
      display: flex !important;
      flex-direction: column;
      gap: 14px;
      width: 100%;
      max-width: 100%;
      grid-template-columns: unset !important;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      width: 100%;
      border: none;
      border-radius: 0;
      box-shadow: none;
      background: transparent;
      contain-intrinsic-size: auto 220px;
      content-visibility: auto;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card.is-grid-wide {
      grid-column: auto;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card:active {
      transform: none;
      opacity: 0.96;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-thumb {
      width: 100%;
      aspect-ratio: var(--grid-feed-aspect, 3 / 4);
      border-radius: 0;
      background: #f4f4f2;
      min-height: 0;
      overflow: hidden;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-thumb.is-grid-feed-square {
      aspect-ratio: 1 / 1;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-thumb .savane-vitrine-grid-photo-frame {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-body {
      position: static;
      padding: 8px 2px 0;
      border: none;
      background: transparent;
      text-align: left;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-title {
      margin: 0 0 4px;
      font-size: 0.88rem;
      font-weight: 700;
      color: #141414;
      text-shadow: none;
      line-height: 1.3;
      -webkit-line-clamp: 3;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-meta {
      margin: 0 0 4px;
      font-size: 0.65rem;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-row {
      display: flex;
      margin: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-price {
      font-size: 0.82rem;
      text-align: left;
    }
    @media (orientation: landscape) {
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-inner {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 12px 10px;
        align-items: start;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid {
        padding-top: 4px;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-grid-mobile-feed .savane-vitrine-grid-card-title {
        font-size: 0.76rem;
        -webkit-line-clamp: 2;
      }
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid {
      padding: 16px clamp(20px, 3vw, 48px) 32px;
      background: #fff;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-inner {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 32px 16px;
      max-width: 1560px;
      margin: 0 auto;
      width: 100%;
    }
    @media (min-width: 1500px) {
      html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-inner {
        grid-template-columns: repeat(5, minmax(0, 1fr));
        max-width: 1680px;
      }
    }
    @media (max-width: 1024px) {
      html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-inner {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media ${B2B_MQ_DESKTOP_TABLET} {
      ${s} .savane-vitrine-mount.is-grid-view:not(.is-grid-mobile-feed) .savane-vitrine-grid-inner {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 28px 14px;
        max-width: 1560px;
        margin: 0 auto;
        width: 100%;
      }
      ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-grid {
        padding: 16px clamp(16px, 2.5vw, 40px) 28px;
        background: #fff;
      }
    }
    @media ${B2B_MQ_DESKTOP_LARGE} {
      ${s} .savane-vitrine-mount.is-grid-view .savane-vitrine-grid-inner {
        grid-template-columns: repeat(5, minmax(0, 1fr));
        max-width: 1680px;
      }
    }
    ${s} .savane-vitrine-grid-card {
      border: 1px solid rgba(0, 0, 0, 0.07);
      border-radius: 12px;
      background: #fff;
      padding: 0;
      text-align: left;
      cursor: pointer;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(17, 17, 17, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      display: flex;
      flex-direction: column;
      width: 100%;
      min-width: 0;
    }
    ${s} .savane-vitrine-grid-card.is-grid-wide {
      grid-column: 1 / -1;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card.is-grid-span-2 {
      grid-column: span 2;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card.is-grid-wide {
      grid-column: span 2;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card {
      border: none;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card:hover .savane-vitrine-grid-card-thumb img {
      opacity: 0.92;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card.is-active {
      border: none;
      box-shadow: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card.is-active .savane-vitrine-grid-card-title {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    ${s} .savane-vitrine-grid-card {
      content-visibility: auto;
      contain-intrinsic-size: auto 220px;
    }
    ${s} .savane-vitrine-grid-card:active {
      transform: scale(0.99);
    }
    ${s} .savane-vitrine-grid-card.is-active {
      border-color: rgba(196, 92, 38, 0.45);
      box-shadow: 0 10px 28px rgba(196, 92, 38, 0.12);
    }
    ${s} .savane-vitrine-grid-card-thumb {
      width: 100%;
      min-height: 0;
      flex: 0 0 auto;
      padding: 0;
      box-sizing: border-box;
      background: #f0f0ee;
      display: block;
      overflow: hidden;
      position: relative;
      aspect-ratio: var(--grid-feed-aspect, 3 / 4);
    }
    ${s} .savane-vitrine-grid-card-thumb.is-grid-feed-square {
      aspect-ratio: 1 / 1;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-thumb img {
      transition: opacity 0.22s ease;
    }
    ${s} .savane-vitrine-grid-card-thumb .savane-vitrine-grid-photo-frame {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
    }
    ${s} .savane-vitrine-grid-card-thumb.is-thumb-window-lit .savane-vitrine-grid-photo-frame {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    ${s} .savane-vitrine-grid-sentinel {
      grid-column: 1 / -1;
      height: 1px;
      pointer-events: none;
    }
    ${s} .savane-vitrine-grid-card-thumb img {
      display: block;
      object-fit: contain;
      object-position: center center;
    }
    ${s} .savane-vitrine-grid-card-body {
      padding: 9px 10px 10px;
      font-size: 0.7rem;
      line-height: 1.35;
      border-top: 1px solid rgba(0, 0, 0, 0.05);
      flex: 0 0 auto;
      width: 100%;
      min-width: 0;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-body {
      padding: 10px 0 0;
      border-top: none;
    }
    ${s} .savane-vitrine-grid-card-title {
      font-weight: 700;
      font-size: 0.78rem;
      margin: 0 0 5px;
      color: #141414;
      letter-spacing: -0.01em;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    ${s} .savane-vitrine-grid-card-meta {
      margin: 0 0 4px;
      font-size: 0.6875rem;
      font-weight: 400;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #6b6b6b;
      line-height: 1.3;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-title {
      font-weight: 400;
      font-size: 0.8125rem;
      line-height: 1.35;
      margin: 0 0 6px;
      color: #1a1a1a;
    }
    ${s} .savane-vitrine-grid-card-sub {
      margin: 0 0 8px;
      font-size: 0.65rem;
      color: #666;
    }
    ${s} .savane-vitrine-grid-card-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    ${s} .savane-vitrine-grid-card-ref {
      font-size: 0.64rem;
      font-weight: 600;
      color: #555;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }
    ${s} .savane-vitrine-grid-card-price {
      font-size: 0.78rem;
      font-weight: 800;
      color: var(--accent, #c45c26);
      text-align: right;
      white-space: nowrap;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-row {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-ref {
      font-size: 0.6875rem;
      font-weight: 400;
      color: #767676;
      letter-spacing: 0.02em;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-grid-card-price {
      font-size: 0.8125rem;
      font-weight: 400;
      color: #1a1a1a;
      text-align: left;
    }
    ${s} .savane-vitrine-grid-card-badges {
      margin-top: 8px;
    }
    ${s} .savane-vitrine-grid-card-badges .catalog-card-badge-row {
      gap: 4px;
    }
    ${s} .savane-vitrine-grid-card-badges .catalog-card-badge-row > * {
      font-size: 0.58rem;
      min-height: 1.35rem;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel {
      perspective: none !important;
      transform-style: flat;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-track,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide-inner,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-prism {
      transform-style: flat;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-track-wrap {
      overflow: hidden;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide .savane-vitrine-prism-face {
      background: transparent !important;
      overflow: hidden;
      box-shadow: none !important;
      clip-path: none !important;
      border-radius: 0;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek .savane-vitrine-prism-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek-prev .savane-vitrine-prism-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-peek-next .savane-vitrine-prism-face {
      clip-path: none !important;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner {
      width: min(32vw, 248px) !important;
      height: auto !important;
      max-height: min(34dvh, 280px) !important;
      aspect-ratio: var(--vitrine-fmt-aspect, 1) !important;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-ruler {
      width: min(36vw, 300px) !important;
      max-height: min(16dvh, 132px) !important;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner:not(.is-ruler):not(.is-square):not(.is-slim-fill):not(.is-mobile-bare-stage) {
      width: min(30vw, 340px) !important;
      height: auto !important;
      max-height: min(50dvh, 440px) !important;
      aspect-ratio: var(--vitrine-fmt-aspect, 1) !important;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide-inner.is-slim-fill .savane-vitrine-prism-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide-inner.is-slim-bar .savane-vitrine-prism-face {
      background: transparent !important;
      border-radius: 0;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide-inner:not(.is-ruler) .savane-vitrine-prism-face img {
      object-fit: contain !important;
    }
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide img.savane-vitrine-piece-face,
    ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide img.savane-vitrine-piece-trim {
      filter: drop-shadow(0 14px 24px rgba(0, 0, 0, 0.16));
    }
    ${s} .savane-vitrine-counter {
      flex: 0 0 auto;
      min-width: 0;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      text-align: center;
      font-size: 0.68rem;
      color: var(--muted);
      padding: 0 8px 2px;
      font-variant-numeric: tabular-nums;
    }
    ${s} .savane-vitrine-dock {
      flex: 0 0 auto;
      max-height: none;
      overflow-x: hidden;
      overflow-y: visible;
      margin: 0 10px 4px;
      padding: 8px 10px calc(6px + env(safe-area-inset-bottom, 0px)) 8px;
      background: #fff;
      border: none;
      border-top: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.08));
      border-radius: 0;
      box-shadow: none;
      transition: opacity 0.14s ease;
      width: 100%;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-dock-card {
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-dock-card.catalog-card-b2b {
      border-bottom: none;
      padding: 0;
    }
    ${s} .savane-vitrine-dock-card.catalog-card-b2b .catalog-card-spec-block,
    ${s} .savane-vitrine-expand-aside.catalog-card-b2b .catalog-card-spec-block {
      margin: 0 0 6px;
    }
    ${s} .savane-vitrine-dock-card:has(.savane-vitrine-dock-zone-badges:not(:empty)) .savane-vitrine-dock-lean-line {
      display: none;
    }
    ${s} .savane-vitrine-dock-zone {
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-dock-zone-copy {
      min-height: 0;
      margin-bottom: 4px;
    }
    ${s} .savane-vitrine-dock-copy-head {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px 10px;
      align-items: start;
    }
    ${s} .savane-vitrine-dock-copy-main {
      min-width: 0;
    }
    ${s} .savane-vitrine-dock-desc {
      margin: 4px 0 0;
      min-height: 2.55em;
      font-size: 0.72rem;
      line-height: 1.3;
      color: var(--muted);
      word-break: break-word;
    }
    ${s} .savane-vitrine-dock-desc:empty::before {
      content: "\\00a0";
    }
    ${s} .savane-like-btn {
      flex: 0 0 auto;
      width: 44px;
      height: 44px;
      margin: 0;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 999px;
      border: 1px solid rgba(0, 0, 0, .1);
      background: #fff;
      color: #9a948f;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, .06);
      transition: color .15s ease, border-color .15s ease, background .15s ease, transform .12s ease;
    }
    ${s} .savane-like-btn.savane-like-btn--stage-float {
      position: absolute;
      top: max(8px, env(safe-area-inset-top, 0px));
      right: max(10px, env(safe-area-inset-right, 0px));
      z-index: 13;
      pointer-events: auto;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(6px);
    }
    ${s} .savane-vitrine-mount.is-grid-view .savane-like-btn--stage-float {
      display: none !important;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] ${s} .savane-like-btn.savane-like-btn--stage-float {
      right: calc(var(--vitrine-sacred-rail, 5.35rem) + clamp(8px, 1vw, 14px));
      z-index: 320;
    }
    ${s} .savane-vitrine-expand-head-actions .savane-like-btn {
      width: 40px;
      height: 40px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-expand-head-actions .savane-like-btn svg {
      width: 20px;
      height: 20px;
    }
    ${s} .savane-like-btn:hover {
      color: var(--accent);
      border-color: rgba(176, 91, 32, .35);
    }
    ${s} .savane-like-btn.is-liked {
      color: var(--accent);
      border-color: rgba(176, 91, 32, .45);
      background: rgba(176, 91, 32, .1);
    }
    ${s} .savane-like-btn.is-liked svg {
      fill: currentColor;
    }
    ${s} .savane-like-btn svg {
      width: 22px;
      height: 22px;
      pointer-events: none;
    }
    ${s} .savane-vitrine-dock-zone-badges {
      min-height: 0;
      margin-bottom: 8px;
    }
    ${s} .savane-vitrine-dock-zone-badges:empty {
      display: none;
      margin: 0;
    }
    ${s} .savane-vitrine-dock-zone-shop {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    ${s} .savane-vitrine-dock-title {
      margin: 0;
      font-family: "Montserrat", sans-serif;
      font-size: 1rem;
      font-weight: 700;
      line-height: 1.25;
      word-break: break-word;
    }
    ${s} .savane-vitrine-dock .catalog-card-badge-row,
    ${s} .savane-vitrine-expand-aside .catalog-card-badge-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
      gap: 6px 8px;
      width: 100%;
    }
    ${s} .savane-vitrine-dock .catalog-card-badge-row > *,
    ${s} .savane-vitrine-expand-aside .catalog-card-badge-row > * {
      flex: 0 1 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 1.65rem;
      min-width: 2.5rem;
      max-width: 6.5rem;
      text-align: center;
      white-space: nowrap;
      line-height: 1.15;
    }
    ${s} .savane-vitrine-dock .catalog-card-badge-row .pedido-meta-formato,
    ${s} .savane-vitrine-expand-aside .catalog-card-badge-row .pedido-meta-formato {
      max-width: 5.25rem;
    }
    ${s} .savane-vitrine-dock .catalog-card-badge-row .pedido-meta-uso-sq,
    ${s} .savane-vitrine-expand-aside .catalog-card-badge-row .pedido-meta-uso-sq,
    ${s} .savane-vitrine-dock .catalog-card-badge-row .catalog-textura-badge,
    ${s} .savane-vitrine-expand-aside .catalog-card-badge-row .catalog-textura-badge {
      min-width: 2.35rem;
      min-height: 1.65rem;
    }
    ${s} .savane-vitrine-dock-meta {
      margin: 2px 0 0;
      font-size: 0.72rem;
      color: var(--muted);
    }
    ${s} .savane-vitrine-dock-preco {
      flex: 0 0 auto;
      text-align: right;
      min-width: 5.25rem;
    }
    ${s} .savane-vitrine-dock-preco-val {
      display: block;
      font-size: 0.92rem;
      font-weight: 700;
    }
    ${s} .savane-vitrine-dock-preco-lbl {
      font-size: 0.6rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
    }
    ${s} .savane-vitrine-dock-shop-row {
      display: flex;
      flex-wrap: nowrap;
      align-items: stretch;
      gap: 0;
      width: 100%;
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: 10px;
      overflow: hidden;
      background: #fff;
    }
    ${s} .savane-vitrine-dock-shop-row > * {
      border-left: 1px solid rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-dock-shop-row > *:first-child {
      border-left: none;
    }
    ${s} .savane-vitrine-expand-aside .savane-vitrine-dock-shop-row {
      margin-top: 8px;
    }
    ${s} .savane-vitrine-pack-btn {
      flex: 0 0 auto;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      width: 52px;
      min-height: 52px;
      padding: 4px 2px;
      border: none;
      border-radius: 0;
      background: #fff;
      color: var(--accent);
      cursor: pointer;
    }
    ${s} .savane-vitrine-pack-btn svg {
      width: 24px;
      height: 24px;
      stroke-width: 1.75;
    }
    ${s} .savane-vitrine-pack-btn-label {
      font-size: 0.48rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      line-height: 1;
      color: var(--muted);
    }
    ${s} .savane-vitrine-dock-zone-vitals {
      min-height: 2.75rem;
      margin-top: 8px;
      padding-top: 6px;
      border-top: 1px solid rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-dock-vitals {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      width: 100%;
      min-height: 2.35rem;
    }
    ${s} .savane-vitrine-dock-vitals.savane-vitrine-dock-vitals--pair {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    ${s} .savane-vitrine-dock-vital {
      text-align: center;
      min-width: 0;
    }
    ${s} .savane-vitrine-dock-vital-l {
      display: block;
      font-size: 0.52rem;
      font-weight: 600;
      color: var(--muted);
      line-height: 1.15;
      margin-bottom: 2px;
    }
    ${s} .savane-vitrine-dock-vital-v {
      display: block;
      font-size: 0.78rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
      min-height: 1.05rem;
      color: var(--text-strong);
    }
    ${s} .savane-vitrine-dock-vital-v.is-zero {
      color: var(--muted);
      font-weight: 500;
    }
    ${s} .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock {
      margin: 0 clamp(8px, 2vw, 40px) 2px;
      padding: 4px clamp(8px, 2vw, 40px) calc(6px + env(safe-area-inset-bottom, 0px));
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-desc {
      display: block;
      margin: 0;
      min-height: 0 !important;
      font-size: 0.68rem;
      line-height: 1.2;
      color: var(--muted);
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-desc:empty {
      display: none;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-desc:empty::before {
      content: none;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-copy-main {
      display: block;
      min-width: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-title {
      flex: 0 1 auto;
      max-width: 100%;
      margin: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges.is-inline-title {
      display: inline-flex;
      flex: 0 1 auto;
      margin: 0;
      padding: 0;
      min-width: 0;
      max-width: 100%;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges.is-inline-title .catalog-card-badge-row {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges.is-inline-title .pedido-meta-formato {
      display: none !important;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges {
      display: block;
      margin: 1px 0 6px;
      padding: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges:empty {
      display: none;
      margin: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges .catalog-card-badge-row {
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges .catalog-card-badge-row > * {
      min-height: 1.25rem;
      font-size: 0.58rem;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-badges .pedido-meta-formato {
      display: none !important;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-zone-vitals {
      display: block;
      margin: 2px 0 0;
      padding: 0;
      border-top: none;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vitals {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
      gap: 6px 12px;
      grid-template-columns: unset;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vital {
      display: inline-flex;
      align-items: baseline;
      gap: 4px;
      text-align: left;
      white-space: nowrap;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vital-l {
      display: inline;
      margin: 0;
      font-size: 0.52rem;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vital-v {
      display: inline;
      font-size: 0.72rem;
      min-height: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vital-shop-m2 {
      flex-direction: row;
      align-items: baseline;
      justify-content: flex-start;
      min-width: 0;
      padding: 0;
      border-left: none;
      text-align: left;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-pack-btn {
      display: inline-flex;
      width: 34px;
      height: 34px;
      min-height: 34px;
      padding: 0;
      margin-right: 4px;
      flex-shrink: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-pack-btn-label {
      display: none;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-spec-bar .savane-vitrine-dock-spec-host {
      display: none;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-shop-row {
      display: flex;
      flex-wrap: nowrap;
      align-items: stretch;
      justify-content: flex-end;
      gap: 0;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-total-block {
      display: flex;
      min-width: 4.5rem;
      padding: 2px 4px;
    }
    ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-total-val {
      font-size: 0.78rem;
    }
    ${s} .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-title {
      font-size: clamp(0.88rem, 1.6vw, 1.05rem);
      line-height: 1.2;
    }
    ${s} .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-meta {
      display: none;
    }
    ${s} .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-lean-line {
      margin: 2px 0 0;
      font-size: clamp(0.68rem, 1.2vw, 0.78rem);
      line-height: 1.35;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    html.savane-vitrine-desktop-ui ${s} .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-total-block {
      display: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) #savane-vitrine-stage {
      order: 1;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) #savane-vitrine-counter {
      order: 2;
      flex: 0 0 auto;
      padding: 0 clamp(12px, 3vw, 48px) 4px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) #savane-vitrine-dock {
      order: 3;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) #savane-vitrine-view-bar {
      order: 4;
      flex: 0 0 auto;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount.is-lookbook-dock:not(.is-grid-view) {
      --vitrine-desktop-chrome: calc(11.25rem + 4.75rem + env(safe-area-inset-bottom, 0px));
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-stage {
      flex: 1 1 0;
      min-height: 0;
      max-height: min(56vh, 500px);
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"]
      .savane-vitrine-mount.is-lookbook-dock:not(.is-grid-view)
      #savane-vitrine-stage {
      max-height: calc(
        100dvh - var(--savane-masthead-h, 58px) - var(--vitrine-desktop-chrome, 16rem) - 10px
      );
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-view-bar {
      min-height: 72px;
      margin-top: 0;
      flex-shrink: 0;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-filmstrip-wrap {
      min-height: 58px;
      overflow: visible;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-filmstrip {
      align-items: center;
      min-height: 48px;
      padding-top: 2px;
      padding-bottom: 10px;
      scrollbar-width: thin;
      scrollbar-color: rgba(0, 0, 0, 0.38) rgba(0, 0, 0, 0.08);
      scroll-snap-type: x mandatory;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-filmstrip::-webkit-scrollbar {
      height: 6px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-filmstrip::-webkit-scrollbar-thumb {
      background: rgba(0, 0, 0, 0.32);
      border-radius: 4px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-filmstrip::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.06);
      border-radius: 4px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-film-thumb {
      --vitrine-film-thumb-h: 52px;
      height: var(--vitrine-film-thumb-h);
      min-width: 28px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-film-thumb.is-ruler-fmt {
      --vitrine-film-thumb-h: 52px;
      height: var(--vitrine-film-thumb-h);
      min-width: 96px;
      max-width: min(32vw, 280px);
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock {
      flex: 0 0 auto;
      flex-shrink: 0;
      max-height: none;
      overflow: visible;
      padding-top: 2px;
      padding-bottom: 6px;
      width: 100%;
      box-sizing: border-box;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-desc {
      display: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-card {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: clamp(6px, 1vh, 10px);
      grid-template: unset;
      width: 100%;
      max-width: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-copy {
      flex: 1 1 auto;
      margin-bottom: 0;
      min-width: 0;
      width: 100%;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-copy-head {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 10px clamp(12px, 2vw, 24px);
      width: 100%;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-copy-main {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: clamp(6px, 1.2vw, 14px);
      flex: 1 1 auto;
      min-width: 0;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-title {
      flex: 0 1 auto;
      max-width: min(28%, 13rem);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-meta {
      display: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-lean-line {
      margin: 0;
      flex: 1 1 auto;
      min-width: 0;
      font-size: clamp(0.68rem, 1vw, 0.8rem);
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-copy-head .savane-vitrine-dock-preco {
      display: none;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-badges {
      flex: 0 0 auto;
      margin: 0 0 2px;
      align-self: stretch;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-badges .catalog-card-badge-row {
      flex-wrap: wrap;
      gap: 6px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-shop {
      flex: 0 0 auto;
      margin: 0;
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0;
      width: 100%;
      min-width: 0;
      border: none;
      border-radius: 0;
      background: transparent;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-shop.is-rich-spec-desktop .savane-vitrine-dock-legacy-shop,
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-zone-shop.is-rich-spec-desktop .savane-vitrine-dock-zone-vitals {
      display: none !important;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-bar {
      display: flex;
      flex-direction: row;
      align-items: stretch;
      gap: clamp(8px, 1.2vw, 12px);
      width: 100%;
      min-width: 0;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-bar .savane-vitrine-pack-btn {
      flex: 0 0 auto;
      flex-direction: row;
      align-self: center;
      width: auto;
      min-width: 44px;
      min-height: 44px;
      height: 44px;
      padding: 0 10px;
      gap: 5px;
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: 8px;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host {
      flex: 1 1 auto;
      min-width: 0;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-stacked {
      display: table !important;
      width: 100%;
      margin: 0;
      padding: 0;
      border-top: 0;
      table-layout: fixed;
      border: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.1));
      border-radius: 10px;
      overflow: hidden;
      border-collapse: collapse;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-stacked thead th.pedido-card-spec-l {
      display: table-cell;
      font-size: clamp(0.62rem, 0.95vw, 0.72rem);
      font-weight: 600;
      color: var(--muted);
      text-align: center;
      vertical-align: middle;
      padding: 6px 4px;
      line-height: 1.2;
      white-space: nowrap;
      margin: 0;
      border: 0;
      border-bottom: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.1));
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-stacked thead th + th {
      border-left: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.1));
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-stacked tbody td {
      vertical-align: middle;
      text-align: center;
      padding: 6px 4px;
      border-top: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.1));
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-stacked tbody td + td {
      border-left: 1px solid var(--border-subtle, rgba(0, 0, 0, 0.1));
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-v {
      font-size: clamp(0.68rem, 1vw, 0.78rem);
      font-weight: 500;
      margin: 0;
      padding: 0;
      border-top: 0;
      min-height: 1.65rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .pedido-card-spec-v.catalog-card-spec-sub {
      font-weight: 700;
      color: var(--accent, #c45c26);
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-dock-spec-host .catalog-card-spec-qty-input {
      width: 100%;
      max-width: 3.25rem;
      min-height: 1.75rem;
      height: 1.75rem;
      margin: 0 auto;
      text-align: center;
      font-weight: 600;
      font-size: 0.78rem;
    }
    html.savane-vitrine-desktop-ui[data-savane-layout="vitrine"] .savane-vitrine-mount:not(.is-grid-view) .savane-vitrine-total-block {
      display: none;
    }
    ${s} .savane-vitrine-expand {
      position: fixed;
      inset: 0;
      z-index: 280;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px))
        max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));
      box-sizing: border-box;
      background: rgba(10, 11, 12, 0.55);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      cursor: pointer;
    }
    ${s} .savane-vitrine-expand[hidden] { display: none !important; }
    ${s} .savane-vitrine-expand-panel {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
      width: min(100%, 920px);
      height: auto;
      max-height: min(86dvh, 780px);
      flex: 0 1 auto;
      background: #fff;
      overflow: hidden;
      border-radius: 14px;
      box-shadow: 0 20px 64px rgba(0, 0, 0, 0.22);
      cursor: default;
    }
    ${s} .savane-vitrine-expand-curtain {
      position: absolute;
      inset: 0;
      z-index: 48;
      border-radius: inherit;
      background: #fff;
      pointer-events: none;
      opacity: 1;
      transition: opacity var(--savane-vitrine-expand-curtain-reveal, ${VITRINE_EXPAND_CURTAIN_REVEAL_MS}ms) ease;
    }
    ${s} .savane-vitrine-expand-curtain[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-expand-curtain.is-dissolving {
      opacity: 0;
    }
    ${s} .savane-vitrine-expand-curtain-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    ${s} .savane-vitrine-expand-panel.is-mood-loading .savane-vitrine-expand-body,
    ${s} .savane-vitrine-expand-panel.is-mood-loading .savane-vitrine-expand-head {
      visibility: hidden;
    }
    ${s} .savane-vitrine-expand-panel.is-mood-revealing .savane-vitrine-expand-body,
    ${s} .savane-vitrine-expand-panel.is-mood-revealing .savane-vitrine-expand-head {
      animation: savane-vitrine-curtain-reveal-stage var(--savane-vitrine-expand-curtain-reveal, ${VITRINE_EXPAND_CURTAIN_REVEAL_MS}ms)
        ease forwards;
    }
    ${s} .savane-vitrine-expand-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 12px clamp(14px, 3vw, 40px) 8px;
      border-bottom: 1px solid var(--border, #e8e8e8);
    }
    ${s} .savane-vitrine-expand-title {
      margin: 0;
      font-size: clamp(1rem, 2vw, 1.25rem);
      font-weight: 700;
    }
    ${s} .savane-vitrine-expand-sub { margin: 4px 0 0; font-size: 0.78rem; color: var(--muted); }
    ${s} .savane-vitrine-expand-head-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    ${s} .savane-vitrine-expand-fabricante-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--bg, #fff) 92%, transparent);
      color: var(--text, #1a1a1a);
      border: 1px solid color-mix(in srgb, var(--text, #111) 12%, transparent);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
      text-decoration: none;
    }
    ${s} .savane-vitrine-expand-fabricante-link:hover {
      background: var(--accent, #b05b20);
      color: #fff;
      border-color: transparent;
    }
    ${s} .savane-vitrine-expand-fabricante-link[hidden] { display: none !important; }
    ${s} .savane-vitrine-expand-fabricante-link svg {
      width: 18px;
      height: 18px;
      display: block;
    }
    ${s} .savane-vitrine-expand-close {
      width: 40px;
      height: 40px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: #fff;
      font-size: 1.35rem;
      cursor: pointer;
    }
    ${s} .savane-vitrine-expand-body {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    ${s} .savane-vitrine-expand-stage {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      min-height: 0;
      padding: 12px;
      background: #fafafa;
    }
    ${s} .savane-vitrine-expand-stage.has-moodboard {
      flex-direction: row;
      align-items: flex-start;
      justify-content: center;
      gap: 14px;
      flex-wrap: nowrap;
    }
    ${s} .savane-vitrine-moodboard {
      position: relative;
      width: min(100%, 680px);
    }
    ${s} .savane-vitrine-moodboard[hidden] { display: none !important; }
    ${s} .savane-vitrine-mood-slot.is-piece:not(:disabled) {
      cursor: zoom-in;
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente:not(.is-empty) {
      cursor: zoom-in;
    }
    ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-expand-hero-wrap {
      display: none;
    }
    ${s} .savane-vitrine-mood-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.68fr);
      grid-template-rows: minmax(0, 1fr) minmax(0, 0.72fr) auto;
      gap: 10px;
      align-items: stretch;
    }
    ${s} .savane-vitrine-mood-slot {
      position: relative;
      padding: 0;
      margin: 0;
      border: none;
      overflow: hidden;
      background: #efefef;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: default;
    }
    ${s} .savane-vitrine-mood-slot.is-piece {
      grid-row: 1 / span 2;
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.1);
      aspect-ratio: var(--mood-fmt-aspect, 3 / 4);
      max-height: min(46dvh, 400px);
      width: 100%;
      justify-self: stretch;
    }
    ${s} .savane-vitrine-mood-grid.is-plank-wide {
      grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.78fr);
    }
    ${s} .savane-vitrine-mood-grid.is-plank-wide .savane-vitrine-mood-slot.is-piece {
      aspect-ratio: var(--mood-fmt-aspect, 3 / 1);
      max-height: min(36dvh, 240px);
      min-height: 100px;
    }
    ${s} .savane-vitrine-mood-grid.is-plank-wide .savane-vitrine-mood-slot.is-ambiente {
      min-height: 84px;
      max-height: min(32dvh, 210px);
    }
    ${s} .savane-vitrine-mood-slot.is-piece img {
      object-fit: contain;
      object-position: center;
      background: #f7f7f7;
    }
    ${s} .savane-vitrine-mood-slot.is-piece.is-turned img {
      transform: rotate(90deg);
      width: auto;
      height: auto;
      max-width: 88%;
      max-height: 88%;
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente {
      grid-column: 2;
      grid-row: 1;
      border-radius: 10px;
      aspect-ratio: 4 / 3;
      min-height: 88px;
      max-height: min(28dvh, 220px);
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente:not(.is-empty) {
      cursor: zoom-in;
      padding: 0;
      background: #e8e8e8;
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente:not(.is-empty):focus-visible {
      outline: 2px solid var(--accent, #c45c26);
      outline-offset: 2px;
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente img {
      object-fit: cover;
      object-position: center;
    }
    ${s} .savane-vitrine-mood-slot.is-texture {
      grid-column: 2;
      grid-row: 2;
      width: min(88%, 132px);
      justify-self: center;
      align-self: center;
      aspect-ratio: 1;
      border-radius: 999px;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.09);
    }
    ${s} .savane-vitrine-mood-slot.is-texture img {
      object-fit: cover;
      object-position: center;
    }
    ${s} .savane-vitrine-mood-slot.is-ambiente img,
    ${s} .savane-vitrine-mood-slot.is-texture img {
      display: block;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    ${s} .savane-vitrine-mood-slot.is-piece img {
      display: block;
      pointer-events: none;
    }
    ${s} .savane-vitrine-mood-faces {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: nowrap;
      gap: 8px;
      overflow-x: auto;
      padding: 2px 0 4px;
      -webkit-overflow-scrolling: touch;
    }
    ${s} .savane-vitrine-mood-face-thumb {
      flex: 0 0 auto;
      width: 52px;
      height: 52px;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 8px;
      overflow: hidden;
      background: #e8e8e8;
      cursor: pointer;
    }
    ${s} .savane-vitrine-mood-face-thumb.is-active {
      border-color: var(--accent, #c45c26);
      box-shadow: 0 0 0 1px rgba(196, 92, 38, 0.25);
    }
    ${s} .savane-vitrine-mood-face-thumb.is-plank-thumb {
      width: auto;
      height: 44px;
      max-width: min(44vw, 168px);
      aspect-ratio: var(--mood-thumb-aspect, 3 / 1);
    }
    ${s} .savane-vitrine-mood-face-thumb img {
      object-position: center center;
      pointer-events: none;
    }
    ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-expand-palette {
      order: 2;
      flex: 0 0 auto;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      gap: 10px;
      flex-wrap: nowrap;
      width: auto;
      padding: clamp(36px, 8vw, 52px) 4px 8px;
    }
    ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-moodboard {
      order: 1;
      flex: 0 1 auto;
    }
    ${s} .savane-vitrine-expand-palette {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      flex-wrap: wrap;
      width: min(100%, 680px);
      padding: 4px 2px 0;
    }
    ${s} .savane-vitrine-expand-palette:empty { display: none; }
    ${s} .savane-vitrine-palette-swatch {
      width: 22px;
      height: 22px;
      padding: 0;
      border-radius: 999px;
      border: none;
      box-shadow: none;
      flex: 0 0 auto;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      appearance: none;
    }
    ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-palette-swatch {
      width: 28px;
      height: 28px;
    }
    ${s} .savane-vitrine-palette-swatch:focus-visible {
      outline: 2px solid var(--accent, #c45c26);
      outline-offset: 2px;
    }
    ${s} .savane-vitrine-palette-swatch:active {
      transform: scale(0.94);
    }
    ${s} .savane-vitrine-expand-hero-wrap {
      flex: 1 1 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 0;
      width: 100%;
    }
    ${s} .savane-vitrine-expand-stage #savane-vitrine-expand-hero {
      max-width: 100%;
      max-height: min(36dvh, 420px);
      object-fit: contain;
    }
    ${s} .savane-vitrine-expand-orbit {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      padding: 12px;
      border-top: 1px solid rgba(0, 0, 0, 0.06);
    }
    ${s} .savane-vitrine-expand-orbit-btn {
      width: 56px;
      height: 56px;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 999px;
      overflow: hidden;
      cursor: pointer;
      background: #eee;
    }
    ${s} .savane-vitrine-expand-orbit-btn.is-active {
      border-color: var(--accent, #c45c26);
    }
    ${s} .savane-vitrine-expand-orbit-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    ${s} .savane-vitrine-expand-aside {
      padding: 12px clamp(12px, 2.5vw, 28px) calc(14px + env(safe-area-inset-bottom, 0px));
      overflow-y: auto;
      border-top: 1px solid var(--border, #e8e8e8);
      display: flex;
      flex-direction: column;
      gap: 0;
      min-width: 0;
    }
    ${s} .savane-vitrine-expand-aside.catalog-card-b2b {
      border-bottom: none;
    }
    ${s} .savane-vitrine-expand-aside:has(.savane-vitrine-dock-zone-badges:not(:empty)) .savane-vitrine-dock-lean-line {
      display: none;
    }
    @media (max-width: 720px) {
      ${s} .savane-vitrine-expand {
        align-items: flex-start;
        justify-content: center;
        padding:
          calc(var(--savane-masthead-h, 52px) + max(4px, env(safe-area-inset-top, 0px)))
          max(6px, env(safe-area-inset-right, 0px))
          calc(58px + env(safe-area-inset-bottom, 0px))
          max(6px, env(safe-area-inset-left, 0px));
      }
      ${s} .savane-vitrine-expand-panel {
        width: min(100%, 520px);
        max-height: calc(
          100dvh - var(--savane-masthead-h, 52px) - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 62px
        );
        border-radius: 14px;
        grid-template-rows: auto minmax(0, 1fr) auto;
        margin-top: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout {
        grid-template-rows: minmax(0, 1fr) auto;
        overflow: hidden;
      }
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        ${s}
        #savane-vitrine-stage,
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        ${s}
        #savane-vitrine-view-bar,
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        ${s}
        #savane-vitrine-dock,
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        ${s}
        #savane-vitrine-counter {
        visibility: hidden;
        pointer-events: none;
      }
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui) #fab-stack,
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        .savane-vitrine-format-mobile-dock,
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"]:not(.savane-vitrine-desktop-ui)
        #b2b-facet-filter-fab {
        visibility: hidden !important;
        pointer-events: none !important;
        opacity: 0 !important;
      }
      html.savane-vitrine-expand-open[data-savane-layout="vitrine"] ${s} .savane-vitrine-pack-sheet:not([hidden]) {
        z-index: 300;
      }
      ${s} .savane-vitrine-expand-head {
        position: sticky;
        top: 0;
        z-index: 3;
        background: #fff;
      }
      ${s} .savane-vitrine-expand-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-x: hidden;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-stage.has-moodboard {
        padding-top: 40px;
      }
      ${s} .savane-vitrine-expand-stage.has-moodboard {
        flex-direction: row;
        align-items: flex-start;
        justify-content: center;
        flex-wrap: nowrap;
        gap: 8px;
        padding: 8px 8px 4px;
        min-height: 0;
        flex: 1 1 auto;
        height: 100%;
      }
      ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-moodboard {
        order: 1;
        flex: 1 1 auto;
        min-width: 0;
        width: auto;
        max-width: calc(100% - 44px);
        position: relative;
        z-index: 2;
      }
      ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-expand-palette {
        order: 2;
        flex: 0 0 auto;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        gap: 10px;
        width: auto;
        padding: clamp(12px, 4vw, 28px) 2px 6px;
        position: relative;
        z-index: 3;
        pointer-events: auto;
      }
      ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-palette-swatch {
        width: 24px;
        height: 24px;
      }
      ${s} .savane-vitrine-mood-grid {
        grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.68fr);
        grid-template-rows: auto auto;
        gap: 8px;
        align-items: stretch;
        width: 100%;
      }
      ${s} .savane-vitrine-mood-slot.is-piece {
        grid-row: 1 / span 2;
        grid-column: 1;
        aspect-ratio: var(--mood-fmt-aspect, 3 / 4);
        max-height: min(42dvh, 340px);
        width: 100%;
        min-height: 0;
        height: auto;
        z-index: 1;
      }
      ${s} .savane-vitrine-mood-grid.is-plank-wide {
        grid-template-columns: minmax(0, 1fr) minmax(0, 0.82fr);
        grid-template-rows: auto auto;
        row-gap: 10px;
        column-gap: 12px;
      }
      ${s} .savane-vitrine-mood-grid.is-plank-wide .savane-vitrine-mood-slot.is-piece {
        grid-row: 1;
        grid-column: 1 / -1;
        aspect-ratio: var(--mood-fmt-aspect, 3 / 1);
        max-height: min(28dvh, 210px);
        min-height: 88px;
      }
      ${s} .savane-vitrine-expand-stage.has-moodboard .savane-vitrine-moodboard {
        max-width: 100%;
        width: 100%;
      }
      ${s} .savane-vitrine-mood-slot.is-ambiente {
        grid-column: 2;
        grid-row: 1;
        min-height: 72px;
        max-height: min(26dvh, 190px);
        z-index: 2;
      }
      ${s} .savane-vitrine-mood-grid.is-plank-wide .savane-vitrine-mood-slot.is-ambiente {
        grid-column: 1;
        grid-row: 2;
        max-height: min(30dvh, 220px);
        min-height: 96px;
      }
      ${s} .savane-vitrine-mood-slot.is-texture {
        grid-column: 2;
        grid-row: 2;
        width: min(82%, 108px);
        justify-self: center;
        align-self: end;
        aspect-ratio: 1;
        z-index: 3;
      }
      ${s} .savane-vitrine-mood-grid.is-plank-wide .savane-vitrine-mood-slot.is-texture {
        grid-column: 2;
        grid-row: 2;
        width: min(100%, 116px);
        justify-self: end;
        align-self: end;
      }
      ${s} .savane-vitrine-mood-slot.is-piece:not(:disabled),
      ${s} .savane-vitrine-mood-slot.is-ambiente:not(.is-empty) {
        pointer-events: auto;
      }
      ${s} .savane-vitrine-mood-faces {
        grid-column: 1 / -1;
        grid-row: 3;
        align-self: stretch;
        max-width: 100%;
        gap: 10px;
        padding: 4px 0 6px;
        margin-top: 2px;
      }
      ${s} .savane-vitrine-expand-aside {
        flex: 0 0 auto;
        max-height: none;
        padding: 8px 12px calc(10px + env(safe-area-inset-bottom, 0px));
        border-top: 1px solid var(--border, #e8e8e8);
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-expand-title,
      ${s} .savane-vitrine-expand-head .savane-vitrine-expand-title {
        font-size: 0.92rem;
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-dock-desc {
        margin: 2px 0 4px;
        min-height: 0;
        font-size: 0.65rem;
      }
      ${s} .savane-vitrine-expand-aside .catalog-card-badge-row > * {
        min-height: 1.35rem;
        font-size: 0.6rem;
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-dock-zone-vitals {
        margin-top: 6px;
        padding-top: 4px;
        border-top: 1px solid rgba(0, 0, 0, 0.08);
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-dock-vitals {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-pack-btn-label {
        display: none;
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-pack-btn {
        width: 34px;
        height: 34px;
        min-height: 34px;
        padding: 0;
        margin-right: 6px;
      }
      ${s} .savane-vitrine-expand-aside .savane-vitrine-dock-shop-row {
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-body {
        grid-row: 1;
        min-height: 0;
        overflow-y: auto;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-aside {
        grid-row: 2;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-head {
        position: absolute;
        top: 8px;
        right: 8px;
        left: auto;
        width: auto;
        padding: 0;
        border: none;
        background: transparent;
        z-index: 6;
        pointer-events: none;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-head > div:first-child {
        display: none;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-head-actions {
        pointer-events: auto;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-close {
        width: 34px;
        height: 34px;
        font-size: 1.15rem;
        background: rgba(255, 255, 255, 0.94);
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-fabricante-link {
        width: 34px;
        height: 34px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-aside {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 6px 10px 8px;
        flex: 0 0 auto;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-aside-model {
        display: block;
        margin: 0;
        font-size: 0.88rem;
        font-weight: 700;
        line-height: 1.15;
        color: var(--text-strong, #1a1a1a);
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-expand-aside-model[hidden] {
        display: none !important;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-copy-head {
        align-items: flex-start;
        gap: 6px 10px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-preco-val {
        font-size: 0.9rem;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-preco-lbl {
        font-size: 0.5rem;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-copy-main {
        flex: 1 1 auto;
        min-width: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-copy {
        display: flex;
        flex-direction: column;
        gap: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-desc {
        display: none !important;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-badges {
        margin: 2px 0 5px;
        padding: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-badges .catalog-card-badge-row {
        flex-wrap: wrap;
        gap: 4px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-badges .catalog-card-badge-row > * {
        min-height: 1.2rem;
        font-size: 0.55rem;
        padding: 1px 5px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-shop {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-top: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-shop-row {
        flex-wrap: nowrap;
        margin-top: 0;
        border-radius: 8px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-pack-btn {
        width: 32px;
        min-height: 40px;
        height: 40px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-step {
        width: 34px;
        min-height: 40px;
        font-size: 1.1rem;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-qty-row .qty-input {
        min-height: 40px;
        font-size: 0.92rem;
        max-width: 3rem;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-total-block {
        min-width: 4.25rem;
        padding: 2px 6px;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-total-val {
        font-size: 0.82rem;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-total-lbl {
        display: none;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-vitals {
        margin-top: 0;
        padding: 0 2px 2px;
        border-top: none;
        border-radius: 0;
        background: transparent;
        min-height: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-vitals {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-start;
        gap: 6px 12px;
        width: 100%;
        min-height: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-vital {
        display: inline-flex;
        align-items: baseline;
        gap: 4px;
        text-align: left;
        white-space: nowrap;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-vital-l {
        display: inline;
        margin: 0;
        font-size: 0.52rem;
        font-weight: 600;
        color: var(--muted);
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-vital-v {
        display: inline;
        font-size: 0.72rem;
        font-weight: 600;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout .savane-vitrine-dock-zone-copy {
        padding-bottom: 0;
      }
      ${s} .savane-vitrine-expand-panel.is-moodboard-layout:has(.savane-vitrine-dock-zone-badges:not(:empty))
        .savane-vitrine-expand-aside
        .savane-vitrine-dock-lean-line {
        display: none;
      }
    }
    @media (min-width: 721px) {
      ${s} .savane-vitrine-expand-panel {
        width: min(88vw, 960px);
        max-height: min(84dvh, 720px);
        grid-template-columns: minmax(0, 1.12fr) minmax(260px, 0.46fr);
        grid-template-rows: auto minmax(0, 1fr);
      }
      ${s} .savane-vitrine-expand-head { grid-column: 1 / -1; }
      ${s} .savane-vitrine-expand-body { grid-column: 1; grid-row: 2; }
      ${s} .savane-vitrine-expand-aside {
        grid-column: 2;
        grid-row: 2;
        border-top: none;
        border-left: 1px solid var(--border, #e8e8e8);
      }
    }
    ${s} .savane-vitrine-pack-btn[aria-expanded="true"] {
      background: var(--accent-soft, rgba(166, 108, 62, 0.12));
      border-color: var(--accent);
    }
    ${s} .savane-vitrine-qty-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1 1 auto;
      min-width: 0;
    }
    ${s} .savane-vitrine-step {
      width: 40px;
      min-height: 52px;
      height: auto;
      align-self: stretch;
      border-radius: 0;
      border: none;
      border-left: 1px solid rgba(0, 0, 0, 0.08);
      background: #fff;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
    }
    ${s} .savane-vitrine-qty-row .qty-input {
      flex: 1 1 2.75rem;
      min-width: 2.5rem;
      max-width: 3.5rem;
      min-height: 52px;
      text-align: center;
      font-size: 1rem;
      border: none;
      border-left: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 0;
    }
    ${s} .savane-vitrine-total-block {
      flex: 0 0 auto;
      text-align: right;
      min-width: 5.25rem;
      padding: 4px 8px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      justify-content: center;
    }
    ${s} .savane-vitrine-pack-sheet {
      position: fixed;
      inset: 0;
      z-index: 80;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: none;
    }
    ${s} .savane-vitrine-pack-sheet[hidden] {
      display: none !important;
    }
    ${s} .savane-vitrine-pack-sheet:not([hidden]) {
      pointer-events: auto;
    }
    ${s} .savane-vitrine-pack-backdrop {
      position: absolute;
      inset: 0;
      border: none;
      padding: 0;
      margin: 0;
      background: rgba(0, 0, 0, 0.35);
      cursor: pointer;
    }
    ${s} .savane-vitrine-pack-panel {
      position: relative;
      z-index: 1;
      width: min(100%, 28rem);
      max-height: min(72dvh, 520px);
      margin: 0 auto;
      padding: 12px 14px calc(14px + env(safe-area-inset-bottom, 0px));
      border-radius: 16px 16px 0 0;
      background: #fff;
      box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.14);
      box-sizing: border-box;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    ${s} .savane-vitrine-pack-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    ${s} .savane-vitrine-pack-title {
      margin: 0;
      font-size: 0.92rem;
      font-weight: 700;
    }
    ${s} .savane-vitrine-pack-close {
      border: none;
      background: transparent;
      font-size: 1.5rem;
      line-height: 1;
      padding: 4px 8px;
      cursor: pointer;
      color: var(--muted);
    }
    ${s} .savane-vitrine-pack-body {
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    ${s} .savane-vitrine-pack-body .savane-vitrine-dock-spec {
      margin: 0;
      padding: 0;
      border: none;
    }
    ${s} .savane-vitrine-pack-empty {
      margin: 0;
      font-size: 0.82rem;
      color: var(--muted);
    }
    ${s} .savane-vitrine-dock-spec .pedido-pdf-spec {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: stretch;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-dock-spec-row.savane-vitrine-dock-spec-cols-2 .pedido-pdf-spec {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    ${s} .savane-vitrine-dock-spec .pedido-pdf-spec-cell {
      min-width: 0;
      padding: 2px 2px 0;
      text-align: center;
      box-sizing: border-box;
    }
    ${s} .savane-vitrine-dock-spec .pedido-pdf-spec-cell + .pedido-pdf-spec-cell {
      border-left: 1px solid rgba(0, 0, 0, 0.08);
    }
    ${s} .savane-vitrine-dock-spec .pedido-pdf-spec-l {
      display: block;
      font-size: 0.52rem;
      font-weight: 600;
      line-height: 1.15;
      color: var(--muted);
      margin: 0 0 3px;
      text-align: center;
    }
    ${s} .savane-vitrine-dock-spec .pedido-pdf-spec-v {
      display: block;
      font-size: 0.68rem;
      font-weight: 500;
      line-height: 1.2;
      color: var(--text-strong);
      font-variant-numeric: tabular-nums;
      text-align: center;
      word-break: break-word;
    }
    ${s} .savane-vitrine-dock-spec-row.is-pedido .pedido-pdf-spec-v {
      font-weight: 600;
    }
    ${s} .savane-vitrine-total-val {
      display: block;
      font-size: 1.05rem;
      font-weight: 800;
      color: var(--accent);
    }
    ${s} .savane-vitrine-total-lbl {
      display: none;
    }
    ${s} .savane-vitrine-empty {
      padding: 32px 16px;
      text-align: center;
      color: var(--muted);
    }
    ${s} .savane-vitrine-classic-link {
      display: inline-flex;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--accent);
      text-decoration: none;
      background: none;
      border: none;
      padding: 0;
      font: inherit;
      cursor: pointer;
    }
    ${s}.savane-likes-browse-active .savane-catalog-crosslink {
      display: none !important;
    }
    ${s} .savane-likes-browse-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin: 0 auto 10px;
      max-width: var(--page-max, 1120px);
      padding: 10px 14px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--accent) 12%, var(--surface, #1a1a1a));
      border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
      box-sizing: border-box;
    }
    ${s} .savane-likes-browse-bar[hidden] {
      display: none !important;
    }
    ${s} .savane-likes-browse-bar-text {
      margin: 0;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text, #f2f2f2);
    }
    ${s} .savane-likes-browse-bar-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      justify-content: flex-end;
    }
    ${s} .savane-likes-browse-bar-close,
    ${s} .savane-likes-browse-bar-reset {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 8px 12px;
      border-radius: 999px;
      border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
      background: var(--surface-elevated, rgba(255, 255, 255, 0.06));
      color: var(--accent);
      cursor: pointer;
      white-space: nowrap;
      font-family: inherit;
    }
    ${s} .savane-likes-browse-bar-reset {
      border-color: rgba(0, 0, 0, 0.14);
      background: rgba(255, 255, 255, 0.88);
      color: #333;
    }
    ${s} .savane-vitrine-view-mode-menu-item.is-disabled,
    ${s} .savane-vitrine-view-mode-menu-item:disabled {
      opacity: 0.45;
      pointer-events: none;
    }
    ${s} .lightbox.lb-vitrine-zoom .lightbox-panel {
      max-width: min(920px, calc(100vw - 24px));
      overflow: hidden;
    }
    ${s} .lightbox.lb-vitrine-zoom .lightbox-stage {
      background: #fff !important;
      overflow: hidden !important;
      width: 100%;
      box-sizing: border-box;
      display: flex !important;
      align-items: center;
      justify-content: center;
      height: min(56dvh, 420px) !important;
      min-height: min(240px, 42dvh) !important;
      max-height: min(56dvh, 420px) !important;
    }
    ${s} .lightbox.lb-vitrine-zoom .lightbox-stage img {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: 100% !important;
      aspect-ratio: unset !important;
      object-fit: contain !important;
      object-position: center center !important;
      background: #fff;
      transform: none !important;
    }
    ${s} .lightbox-stage {
      background: #fff !important;
      height: min(56dvh, 400px) !important;
      min-height: min(56dvh, 400px) !important;
      max-height: min(56dvh, 400px) !important;
    }
    ${s} .lightbox-stage img {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: min(72dvh, 520px) !important;
      aspect-ratio: unset !important;
      object-fit: contain !important;
      object-position: center center !important;
      background: #fff;
    }
    ${s} .lightbox.lb-piece-savane-exhibit .lightbox-stage {
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      overflow: hidden;
    }
    @media (min-width: 721px) {
      ${s} body { overflow: auto; height: auto; max-height: none; }
      ${s} #app-shell.app-shell-b2b-facet { height: auto; max-height: none; overflow: visible; }
      ${s} .savane-vitrine-mount { min-height: 72vh; }
      ${s} .savane-vitrine-track { height: 300px; }
      ${s} .savane-vitrine-dock { max-height: none; }
    }
    @media ${B2B_MQ_DESKTOP_TABLET} {
      html[data-savane-layout="vitrine"] .wrap.savane-wrap-with-filters {
        max-width: none;
        width: 100%;
        margin-left: 0;
        margin-right: 0;
        padding-left: clamp(20px, 3vw, 48px);
        padding-right: clamp(20px, 3vw, 48px);
        padding-bottom: 0;
        box-sizing: border-box;
      }
      html[data-savane-layout="vitrine"] body {
        overflow: hidden;
        height: 100dvh;
        max-height: 100dvh;
      }
      html[data-savane-layout="vitrine"] #app-shell.app-shell-b2b-facet {
        height: 100dvh;
        max-height: 100dvh;
        overflow: hidden;
      }
      html[data-savane-layout="vitrine"] .toolbar {
        flex: 0 0 auto;
        margin-bottom: 4px;
      }
      html[data-savane-layout="vitrine"].savane-vitrine-search-in-header .wrap.savane-wrap-with-filters > .toolbar {
        display: none !important;
      }
      html[data-savane-layout="vitrine"].savane-vitrine-search-in-header .savane-vitrine-header-search-slot {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding: 0 58px 0 clamp(10px, 2vw, 24px);
        box-sizing: border-box;
      }
      html[data-savane-layout="vitrine"].savane-vitrine-search-in-header .savane-vitrine-header-search-slot .search {
        width: 100%;
        max-width: min(480px, calc(42vw - 48px));
        min-height: 38px;
        padding: 8px 14px;
        font-size: 0.88rem;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.12);
        color: #fff;
        box-sizing: border-box;
      }
      html[data-savane-layout="vitrine"].savane-vitrine-search-in-header .savane-vitrine-header-search-slot .search::placeholder {
        color: rgba(255, 255, 255, 0.62);
      }
      html[data-savane-layout="vitrine"].savane-vitrine-search-in-header .savane-masthead-logo {
        flex: 1 1 auto;
        width: 100%;
      }
      html[data-savane-layout="vitrine"] #fab-stack {
        bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      }
      ${s} {
        --savane-vitrine-h-snap: ${VITRINE_H_SNAP_MS_DESKTOP}ms;
      }
      ${s} #app-shell .wrap.savane-wrap-with-filters {
        flex: 1 1 auto;
        min-height: 0;
      }
      ${s} .savane-vitrine-mount {
        flex: 1 1 auto;
        min-height: 0;
        max-height: none;
        padding-bottom: 2px;
        --vitrine-sacred-top: 2.35rem;
        --vitrine-sacred-rail: 5.35rem;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage {
        flex: 1 1 auto;
        min-height: 0;
        max-height: min(64vh, 680px);
        width: 100%;
        box-sizing: border-box;
        display: grid;
        grid-template-rows: var(--vitrine-sacred-top) minmax(0, 1fr);
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
          "fmt"
          "wheel";
        padding: 0 calc(var(--vitrine-sacred-rail) + 10px) 4px clamp(8px, 1.6vw, 18px);
        column-gap: 0;
        perspective: 2200px;
        perspective-origin: 44% 50%;
        align-items: stretch;
        justify-items: stretch;
      }
      ${s}.savane-vitrine-desktop-ui ${s} .savane-vitrine-stage.is-flat-carousel {
        perspective: none !important;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-badge {
        position: relative;
        grid-area: fmt;
        top: auto;
        left: auto;
        right: auto;
        width: auto;
        height: auto;
        min-height: var(--vitrine-sacred-top);
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0;
        padding: 0 clamp(12px, 2vw, 20px);
        transform: none;
        font-size: clamp(0.92rem, 1.75vw, 1.22rem);
        text-align: center;
        opacity: 1;
        background: #fff;
        border-bottom: 1px solid var(--border, #e6e6e6);
        box-sizing: border-box;
        pointer-events: none;
        z-index: 8;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-track-wrap {
        grid-area: wheel;
        position: relative;
        width: 100%;
        max-width: 100%;
        height: 100%;
        min-height: 0;
        margin: 0 auto;
        overflow: hidden;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-track {
        height: min(100%, 100%) !important;
        max-height: 100%;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-nav {
        top: calc(var(--vitrine-sacred-top) + (100% - var(--vitrine-sacred-top)) * 0.5);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-roll {
        grid-area: wheel;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-peek {
        display: none;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail {
        position: fixed;
        right: max(0px, env(safe-area-inset-right, 0px));
        top: calc(var(--savane-masthead-h, 58px) + 2px);
        bottom: max(8px, env(safe-area-inset-bottom, 0px));
        width: var(--vitrine-sacred-rail);
        height: auto;
        min-height: 0;
        transform: none;
        pointer-events: auto;
        z-index: 300;
        border-left: 1px solid var(--border, #e4e4e4);
        background: linear-gradient(to left, #fff 88%, rgba(255, 255, 255, 0.94));
        box-sizing: border-box;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-mount.is-grid-view .savane-vitrine-grid {
        padding-right: calc(var(--vitrine-sacred-rail) + 14px);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-hit {
        width: 100%;
        margin: 0;
        height: 100%;
        pointer-events: auto;
        touch-action: pan-y;
        cursor: ns-resize;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-index {
        justify-content: flex-start;
        gap: 4px;
        overflow-x: hidden;
        overflow-y: auto;
        padding: 10px 8px 12px 6px;
        scrollbar-width: thin;
        -webkit-overflow-scrolling: touch;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-index::-webkit-scrollbar {
        width: 4px;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item {
        font-family: "Montserrat", system-ui, sans-serif;
        font-size: clamp(0.84rem, 1.05vw, 0.98rem);
        line-height: 1.28;
        font-weight: 500;
        color: #454545;
        letter-spacing: 0.015em;
        padding: 4px 4px 4px 2px;
        cursor: pointer;
        pointer-events: auto;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item.is-active,
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item.is-preview {
        font-size: clamp(0.92rem, 1.12vw, 1.06rem);
        font-weight: 700;
        color: var(--accent, #c45c26);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-bubble {
        font-size: 1.22rem;
        padding: 12px 18px;
        z-index: 310;
      }
      html.savane-vitrine-desktop-ui.savane-vitrine-expand-open ${s} .savane-vitrine-expand {
        padding-right: calc(var(--vitrine-sacred-rail, 5.35rem) + max(10px, env(safe-area-inset-right, 0px)));
      }
      html.savane-vitrine-desktop-ui.savane-vitrine-expand-open ${s} .savane-vitrine-format-rail {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        pointer-events: auto;
      }
      ${s} .savane-vitrine-stage.is-ruler-format {
        flex: 0 1 auto;
        min-height: 0;
        max-height: none;
        height: auto;
        padding: 4px 0 6px;
        overflow: visible !important;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage.is-ruler-format {
        padding: 0 0 4px clamp(8px, 1.6vw, 18px);
        max-height: min(58vh, 620px);
      }
      ${s} .savane-vitrine-track-wrap {
        width: 100%;
        max-width: none;
      }
      ${s} .savane-vitrine-stage.is-ruler-format .savane-vitrine-track-wrap {
        overflow: visible;
      }
      ${s} .savane-vitrine-track {
        height: 100% !important;
        max-height: none !important;
        width: 100%;
      }
      ${s} .savane-vitrine-stage.is-ruler-format .savane-vitrine-track {
        height: min(30vh, 260px) !important;
        overflow: visible;
      }
      ${s} .savane-vitrine-slide.is-center .savane-vitrine-prism-face {
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 28px 56px rgba(0, 0, 0, 0.14);
      }
      ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide .savane-vitrine-prism-face {
        border-radius: 0;
        overflow: visible;
        box-shadow: none;
        background: transparent;
      }
      ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-prism-face {
        border-radius: 12px;
        overflow: hidden;
      }
      ${s} .savane-vitrine-slide.is-peek .savane-vitrine-prism-face {
        clip-path: none;
      }
      ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner {
        width: min(34vw, 460px);
        max-height: min(48vh, 500px);
      }
      ${s} .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner:not(.is-ruler) {
        width: min(20vw, 280px) !important;
        max-height: min(36vh, 360px) !important;
        aspect-ratio: var(--vitrine-fmt-aspect, 1) !important;
        overflow: hidden;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-square {
        width: min(22vw, 260px) !important;
        max-height: min(22vw, 260px) !important;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-slim-fill {
        width: min(22vw, 260px) !important;
        max-height: min(36vh, 360px) !important;
        aspect-ratio: var(--vitrine-fmt-aspect, 1) !important;
      }
      ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner {
        width: min(22vw, 280px);
        max-height: min(36vh, 360px);
      }
      ${s} .savane-vitrine-slide.is-peek .savane-vitrine-slide-inner {
        width: min(16vw, 200px);
        max-height: min(28vh, 280px);
      }
      ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
        width: min(58vw, 760px) !important;
        max-height: min(26vh, 232px) !important;
        min-height: 92px;
        filter: none;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
        width: min(64vw, 860px) !important;
        max-height: min(30vh, 260px) !important;
        min-height: 104px;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage.is-flat-carousel .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler {
        width: min(64vw, 860px) !important;
        max-height: min(30vh, 260px) !important;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage.is-ruler-format .savane-vitrine-track {
        height: min(34vh, 300px) !important;
      }
      ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner.is-ruler .savane-vitrine-prism-face {
        overflow: visible;
        background: transparent;
        box-shadow: none;
        border-radius: 0;
      }
      ${s} .savane-vitrine-slide:not(.is-center) .savane-vitrine-slide-inner.is-ruler,
      ${s} .savane-vitrine-slide.is-peek .savane-vitrine-slide-inner.is-ruler {
        width: min(38vw, 460px) !important;
        max-height: min(16vh, 150px) !important;
      }
      ${s} .savane-vitrine-slide.is-peek .savane-vitrine-prism-face {
        clip-path: none;
      }
      ${s} .savane-vitrine-slide.is-peek .savane-vitrine-slide-inner.is-ruler .savane-vitrine-prism-face {
        overflow: visible;
      }
      ${s} .savane-vitrine-nav {
        width: 44px;
        height: 44px;
        opacity: 1;
        pointer-events: auto;
      }
      ${s} .savane-vitrine-nav.prev { left: clamp(10px, 1.8vw, 24px); }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-nav.next {
        right: calc(var(--vitrine-sacred-rail) + clamp(6px, 1vw, 12px));
      }
      ${s} .savane-vitrine-slide.is-peek {
        pointer-events: auto;
      }
      ${s} .savane-vitrine-stage {
        perspective: 1400px;
        perspective-origin: 50% 42%;
      }
      ${s} .savane-vitrine-counter {
        font-size: 0.72rem;
        padding: 2px clamp(12px, 3vw, 48px) 2px;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-view-bar {
        padding: 0 clamp(12px, 3vw, 48px) 2px;
        padding-right: calc(clamp(12px, 3vw, 48px) + var(--vitrine-sacred-rail) * 0.35);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-dock {
        flex: 0 0 auto;
        margin: 0;
        padding: 4px clamp(12px, 3vw, 48px) 10px;
        padding-right: calc(clamp(12px, 3vw, 48px) + var(--vitrine-sacred-rail) * 0.25);
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock {
        max-height: min(30vh, 252px);
        overflow-y: auto;
        overflow-x: hidden;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-card {
        grid-template-areas: "copy shop";
        grid-template-rows: auto;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-card {
        display: grid;
        grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
        grid-template-areas:
          "copy shop"
          "badges shop";
        gap: 6px clamp(20px, 4vw, 64px);
        align-items: start;
        max-width: none;
        width: 100%;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-copy { grid-area: copy; }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-badges { grid-area: badges; }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-shop {
        grid-area: shop;
        align-self: center;
      }
      ${s} .savane-vitrine-dock-title {
        font-size: 0.92rem;
        line-height: 1.2;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-desc {
        margin-top: 2px;
        min-height: 1.5em;
        font-size: 0.66rem;
        line-height: 1.25;
      }
      ${s} .savane-vitrine-dock-copy-head {
        gap: 8px 16px;
      }
      ${s} .savane-vitrine-dock-preco-val {
        font-size: 0.95rem;
      }
      ${s} .savane-vitrine-dock-preco-lbl {
        font-size: 0.58rem;
      }
      ${s} .savane-vitrine-dock .catalog-card-badge-row > * {
        min-height: 1.45rem;
        font-size: 0.62rem;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-shop-row {
        justify-content: flex-end;
      }
      ${s}:not(.savane-vitrine-desktop-ui) .savane-vitrine-dock-zone-vitals {
        border-top: none;
        margin-top: 4px;
        padding-top: 0;
      }
    }
    @media ${B2B_MQ_DESKTOP_LARGE} {
      ${s} .savane-vitrine-slide.is-center .savane-vitrine-slide-inner {
        width: min(28vw, 460px);
        max-height: min(48vh, 500px);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-stage {
        max-height: min(66vh, 720px);
      }
      ${s} .savane-vitrine-mount {
        --vitrine-sacred-rail: 5.65rem;
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item {
        font-size: clamp(0.88rem, 1vw, 1.02rem);
      }
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item.is-active,
      ${s}.savane-vitrine-desktop-ui .savane-vitrine-format-rail-item.is-preview {
        font-size: clamp(0.96rem, 1.08vw, 1.1rem);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      ${s} .savane-vitrine-slide,
      ${s} .savane-vitrine-format-badge { transition: opacity 0.12s linear; }
      ${s} .savane-vitrine-format-curtain-canvas,
      ${s} .savane-vitrine-expand-curtain-canvas { display: none; }
      ${s} .savane-vitrine-expand-panel.is-mood-revealing .savane-vitrine-expand-body,
      ${s} .savane-vitrine-expand-panel.is-mood-revealing .savane-vitrine-expand-head {
        animation: none;
        opacity: 1;
        filter: none;
      }
      ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-stage,
      ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-view-bar,
      ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-counter,
      ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-dock,
      ${s} .savane-vitrine-mount.is-format-revealing .savane-vitrine-format-rail {
        animation: none;
        opacity: 1;
        filter: none;
      }
    }
  `;
}

export function buildSavaneVitrineCatalogMountHtml() {
  return (
    '<div class="savane-vitrine-mount" id="savane-vitrine-mount" hidden>' +
    '<div class="savane-vitrine-stage" id="savane-vitrine-stage">' +
    '<span class="savane-vitrine-peek savane-vitrine-peek-top" id="savane-vitrine-peek-prev" aria-hidden="true"></span>' +
    '<span class="savane-vitrine-peek savane-vitrine-peek-bottom" id="savane-vitrine-peek-next" aria-hidden="true"></span>' +
    '<span class="savane-vitrine-format-badge" id="savane-vitrine-format-badge" aria-live="polite"></span>' +
    '<button type="button" class="savane-like-btn savane-like-btn--stage-float" id="savane-vitrine-stage-like" hidden aria-pressed="false" aria-label="Curtir para comparar depois" title="Curtir (não vai ao carrinho)">' +
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>' +
    '<button type="button" class="savane-vitrine-nav prev" id="savane-vitrine-prev" aria-label="Modelo anterior">‹</button>' +
    '<div class="savane-vitrine-track-wrap" id="savane-vitrine-track-wrap">' +
    '<div class="savane-vitrine-track" id="savane-vitrine-track" aria-live="polite"></div>' +
    '</div>' +
    '<div class="savane-vitrine-format-roll" id="savane-vitrine-format-roll" aria-hidden="true">' +
    '<div class="savane-vitrine-format-roll-window">' +
    '<div class="savane-vitrine-format-roll-track" id="savane-vitrine-format-roll-track"></div>' +
    '</div></div>' +
    '<button type="button" class="savane-vitrine-nav next" id="savane-vitrine-next" aria-label="Próximo modelo">›</button>' +
    '</div>' +
    '<aside class="savane-vitrine-format-rail" id="savane-vitrine-format-rail" aria-label="Índice de formatos" hidden>' +
    '<div class="savane-vitrine-format-rail-hit" id="savane-vitrine-format-rail-hit">' +
    '<div class="savane-vitrine-format-rail-index" id="savane-vitrine-format-rail-index"></div>' +
    '</div></aside>' +
    '<div class="savane-vitrine-format-rail-bubble" id="savane-vitrine-format-rail-bubble" hidden></div>' +
    '<div class="savane-vitrine-format-sheet" id="savane-vitrine-format-sheet" hidden role="dialog" aria-modal="true" aria-labelledby="savane-vitrine-format-sheet-title">' +
    '<button type="button" class="savane-vitrine-format-sheet-backdrop" data-format-sheet-close aria-label="Fechar"></button>' +
    '<div class="savane-vitrine-format-sheet-panel">' +
    '<div class="savane-vitrine-format-sheet-head">' +
    '<h3 id="savane-vitrine-format-sheet-title">Formato</h3>' +
    '<button type="button" class="savane-vitrine-format-sheet-close" data-format-sheet-close aria-label="Fechar">×</button>' +
    '</div>' +
    '<div class="savane-vitrine-format-sheet-list" id="savane-vitrine-format-sheet-list" role="listbox" aria-label="Formatos"></div>' +
    '</div></div>' +
    '<div class="savane-vitrine-view-bar" id="savane-vitrine-view-bar">' +
    '<div class="savane-vitrine-filmstrip-wrap"><div class="savane-vitrine-filmstrip" id="savane-vitrine-filmstrip" role="listbox" aria-label="Miniaturas dos modelos"></div></div>' +
    '</div>' +
    '<p class="savane-vitrine-counter" id="savane-vitrine-counter"></p>' +
    '<section class="savane-vitrine-grid" id="savane-vitrine-grid" hidden aria-label="Todos os modelos em grade"></section>' +
    '<section class="savane-vitrine-dock" id="savane-vitrine-dock" hidden aria-label="Modelo e quantidade"></section>' +
    '<div class="savane-vitrine-pack-sheet" id="savane-vitrine-pack-sheet" hidden role="dialog" aria-modal="true" aria-labelledby="savane-vitrine-pack-title">' +
    '<button type="button" class="savane-vitrine-pack-backdrop" data-pack-close aria-label="Fechar"></button>' +
    '<div class="savane-vitrine-pack-panel">' +
    '<div class="savane-vitrine-pack-head">' +
    '<h3 class="savane-vitrine-pack-title" id="savane-vitrine-pack-title">Embalagem e palete</h3>' +
    '<button type="button" class="savane-vitrine-pack-close" data-pack-close aria-label="Fechar">×</button>' +
    '</div>' +
    '<div class="savane-vitrine-pack-body" id="savane-vitrine-pack-body"></div>' +
    '</div></div>' +
    '<div class="savane-vitrine-expand" id="savane-vitrine-expand" hidden role="dialog" aria-modal="true" aria-labelledby="savane-vitrine-expand-title">' +
    '<div class="savane-vitrine-expand-panel">' +
    '<div class="savane-vitrine-expand-curtain" id="savane-vitrine-expand-curtain" hidden aria-hidden="true">' +
    '<canvas class="savane-vitrine-expand-curtain-canvas" id="savane-vitrine-expand-curtain-canvas" aria-hidden="true"></canvas></div>' +
    '<header class="savane-vitrine-expand-head">' +
    '<div><h2 class="savane-vitrine-expand-title" id="savane-vitrine-expand-title"></h2>' +
    '<p class="savane-vitrine-expand-sub" id="savane-vitrine-expand-sub"></p></div>' +
    '<div class="savane-vitrine-expand-head-actions">' +
    '<a class="savane-vitrine-expand-fabricante-link" id="savane-vitrine-expand-fabricante" href="#" target="_blank" rel="noopener noreferrer" aria-label="Abrir página do produto no site do fabricante" title="Página do produto no fabricante" hidden></a>' +
    '<button type="button" class="savane-like-btn" id="savane-vitrine-expand-like" hidden aria-pressed="false" aria-label="Curtir para comparar depois" title="Curtir (não vai ao carrinho)">' +
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>' +
    '<button type="button" class="savane-vitrine-expand-close" id="savane-vitrine-expand-close" aria-label="Fechar">×</button>' +
    '</div></header>' +
    '<div class="savane-vitrine-expand-body">' +
    '<div class="savane-vitrine-expand-stage" id="savane-vitrine-expand-stage">' +
    '<div class="savane-vitrine-moodboard" id="savane-vitrine-moodboard" hidden aria-label="Mood board da peça"></div>' +
    '<div class="savane-vitrine-expand-palette" id="savane-vitrine-expand-palette" aria-label="Cores da cena ambiente — toque para adicionar ao pedido"></div>' +
    '<div class="savane-vitrine-expand-hero-wrap"><img alt="" id="savane-vitrine-expand-hero" decoding="async" /></div>' +
    '</div>' +
    '<div class="savane-vitrine-expand-orbit" id="savane-vitrine-expand-orbit" aria-label="Mais fotos"></div>' +
    '</div>' +
    '<aside class="savane-vitrine-expand-aside catalog-card catalog-card-b2b pedido-card" id="savane-vitrine-expand-aside">' +
    '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-copy">' +
    '<div class="savane-vitrine-dock-copy-head">' +
    '<div class="savane-vitrine-dock-copy-main">' +
    '<p class="savane-vitrine-expand-aside-model" id="savane-vitrine-expand-aside-model" hidden></p>' +
    '<p class="savane-vitrine-dock-lean-line" id="savane-vitrine-expand-lean-line"></p>' +
    '<p class="savane-vitrine-dock-meta" id="savane-vitrine-expand-ref" hidden></p></div>' +
    '<div class="savane-vitrine-dock-preco"><span class="savane-vitrine-dock-preco-val" id="savane-vitrine-expand-preco"></span>' +
    '<span class="savane-vitrine-dock-preco-lbl">Preço/m²</span></div></div>' +
    '<p class="savane-vitrine-dock-desc" id="savane-vitrine-expand-desc"></p></div>' +
    '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-badges catalog-card-spec-block">' +
    '<div id="savane-vitrine-expand-badges"></div></div>' +
    '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-shop">' +
    '<div class="savane-vitrine-dock-shop-row">' +
    '<button type="button" class="savane-vitrine-pack-btn" id="savane-vitrine-expand-pack" aria-expanded="false" title="Packing — embalagem geral" aria-label="Packing, embalagem geral">' +
    SAVANE_VITRINE_PACK_SVG_HTML +
    '<span class="savane-vitrine-pack-btn-label">PACKING</span></button>' +
    '<div class="savane-vitrine-qty-row">' +
    '<button type="button" class="savane-vitrine-step" data-expand-delta="-1" aria-label="Menos">−</button>' +
    '<input type="number" class="qty-input" id="savane-vitrine-expand-qty" min="0" step="1" inputmode="numeric" value="" aria-label="Quantidade" placeholder="0" />' +
    '<button type="button" class="savane-vitrine-step" data-expand-delta="1" aria-label="Mais">+</button></div>' +
    '<div class="savane-vitrine-total-block" title="Total do modelo">' +
    '<span class="savane-vitrine-total-val" id="savane-vitrine-expand-total">—</span>' +
    '<span class="savane-vitrine-total-lbl" aria-hidden="true">Total</span></div></div>' +
    '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-vitals" aria-label="Resumo do pedido">' +
    '<div class="savane-vitrine-dock-vitals">' +
    '<div class="savane-vitrine-dock-vital"><span class="savane-vitrine-dock-vital-l">m²</span>' +
    '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-expand-m2">0</span></div>' +
    '<div class="savane-vitrine-dock-vital"><span class="savane-vitrine-dock-vital-l">Caixas</span>' +
    '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-expand-cx">0</span></div>' +
    '<div class="savane-vitrine-dock-vital"><span class="savane-vitrine-dock-vital-l">Kg</span>' +
    '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-expand-kg">0</span></div></div></div></div>' +
    '<div class="savane-vitrine-pack-body" id="savane-vitrine-expand-pack-body" hidden></div>' +
    '</aside></div></div>' +
    '<div class="savane-vitrine-format-curtain" id="savane-vitrine-format-curtain" hidden aria-hidden="true">' +
    '<canvas class="savane-vitrine-format-curtain-canvas" id="savane-vitrine-format-curtain-canvas" aria-hidden="true"></canvas>' +
    '</div></div>'
  );
}

export function buildSavaneVitrineClientJs(opts = {}) {
  const formatoFabIconSrc = JSON.stringify(String(opts.formatoFabIconSrc || ''));
  const viewModeIcons = JSON.stringify(opts.viewModeIcons || {});
  return `
    let savaneVitrineVisible = [];
    let savaneVitrineFocusIdx = 0;
    let savaneVitrineFormatoFilter = '';
    let savaneVitrineLastFormatoKeys = [];
    let savaneVitrineApplySearchOrig = null;
    const savaneVitrineImageCache = new Map();
    let savaneVitrineDrag = {
      active: false,
      mode: '',
      x0: 0,
      y0: 0,
      dx: 0,
      dy: 0,
      pointerId: null,
      velSamples: [],
      tapTarget: null,
      startedOnStage: false,
      startedOnPiece: false,
      formatOnly: false,
    };
    const SAVANE_VITRINE_SNAP_MS = ${VITRINE_SNAP_MS};
    const SAVANE_VITRINE_EASE = '${VITRINE_EASE}';
    const SAVANE_VITRINE_H_STRIDE = 108;
    const SAVANE_VITRINE_H_DRAG_MAX = 1.08;
    const SAVANE_VITRINE_H_COMMIT = 0.34;
    const SAVANE_VITRINE_VEL_MS = 120;
    const SAVANE_VITRINE_FORMAT_LINE = ${VITRINE_FORMAT_LINE_PX};
    const SAVANE_VITRINE_FORMAT_DRAG_MAX = 3.25;
    const SAVANE_VITRINE_FORMAT_RUBBER = 0.55;
    const SAVANE_VITRINE_FORMAT_VEL_MAX = 3.2;
    const SAVANE_VITRINE_FORMAT_MAX_STEPS = 9;
    const SAVANE_VITRINE_FORMAT_APPLY_HOLD_MS = ${VITRINE_FORMAT_APPLY_HOLD_MS};
    const SAVANE_VITRINE_GESTURE_LOCK = 5;
    const SAVANE_VITRINE_FORMAT_COMMIT = 0.12;
    const SAVANE_VITRINE_FORMAT_SETTLE_MS = ${VITRINE_FORMAT_SETTLE_MS};
    const SAVANE_VITRINE_FORMAT_DATA_SWAP_MS = ${VITRINE_FORMAT_DATA_SWAP_MS};
    const SAVANE_VITRINE_FORMAT_BREEZE_MS = ${VITRINE_FORMAT_BREEZE_MS};
    const SAVANE_VITRINE_FORMAT_BREEZE_SHIFT = ${VITRINE_FORMAT_BREEZE_SHIFT_PX};
    const SAVANE_VITRINE_FORMAT_TURBO_MS = ${VITRINE_FORMAT_TURBO_MS};
    const SAVANE_VITRINE_FORMAT_TURBO_SHIFT = ${VITRINE_FORMAT_TURBO_SHIFT_PX};
    const SAVANE_VITRINE_FORMAT_TURBO_GAP = ${VITRINE_FORMAT_TURBO_GAP_MS};
    const SAVANE_VITRINE_FORMAT_TURBO_DEBOUNCE = ${VITRINE_FORMAT_TURBO_DEBOUNCE_MS};
    let savaneVitrineFormatNavBusy = false;
    let savaneVitrineFormatLastInputAt = 0;
    let savaneVitrineFormatQueuedTargetIdx = null;
    let savaneVitrineFormatQueueTimer = null;
    let savaneVitrineFormatBurstTurbo = false;
    const SAVANE_VITRINE_CURTAIN_REVEAL_MS = ${VITRINE_FORMAT_CURTAIN_REVEAL_MS};
    const SAVANE_VITRINE_CURTAIN_MIN_MS = ${VITRINE_FORMAT_CURTAIN_MIN_MS};
    const SAVANE_VITRINE_MOOD_PRELOAD_MS = ${VITRINE_FORMAT_MOOD_PRELOAD_MS};
    const SAVANE_VITRINE_MOOD_PRELOAD_MS_PEER = ${VITRINE_FORMAT_MOOD_PRELOAD_MS_PEER};
    let savaneVitrineFormatCurtainOn = false;
    let savaneVitrineFormatCurtainRaf = 0;
    let savaneVitrineFormatCurtainParts = null;
    let savaneVitrineFormatCurtainT0 = 0;
    let savaneVitrineFormatCurtainPipeRunning = false;
    let savaneVitrineFormatCurtainCommitIdx = null;
    const SAVANE_VITRINE_EXPAND_CURTAIN_REVEAL_MS = ${VITRINE_EXPAND_CURTAIN_REVEAL_MS};
    const SAVANE_VITRINE_EXPAND_MOOD_OPEN_MS = ${VITRINE_EXPAND_MOOD_OPEN_PRELOAD_MS};
    const SAVANE_VITRINE_WARM_MAX_URLS = ${VITRINE_WARM_CATALOG_MAX_URLS};
    const SAVANE_VITRINE_SW_CACHE = 'savane-vitrine-img-v1';
    let savaneVitrineExpandCurtainOn = false;
    let savaneVitrineExpandCurtainRaf = 0;
    let savaneVitrineExpandCurtainParts = null;
    let savaneVitrineExpandCurtainT0 = 0;
    let savaneVitrineExpandOpenBusy = false;
    let savaneVitrineSuppressTapUntil = 0;
    let savaneVitrineRollSnapTimer = null;
    let savaneVitrineFormatRollIdx = -1;
    let savaneVitrineFormatApplyTimer = null;
    let savaneVitrineFormatRollAnim = null;
    let savaneVitrineFormatRollEndBound = null;
    let savaneVitrinePlateSnapEndBound = null;
    let savaneVitrineVDragBias = 0;
    let savaneVitrineHSnapTimer = null;
    let savaneVitrineHSnapAnim = null;
    let savaneVitrineHSnapEndBound = null;
    let savaneVitrineHDragBias = 0;
    const SAVANE_VITRINE_H_SNAP_MS = ${VITRINE_H_SNAP_MS};
    const SAVANE_VITRINE_H_SNAP_MS_DESKTOP = ${VITRINE_H_SNAP_MS_DESKTOP};
    function savaneVitrineViewportIsMobile() {
      if (typeof b2bCatalogViewportMobile === 'function') return b2bCatalogViewportMobile();
      try {
        if (window.matchMedia('(orientation: portrait)').matches) return true;
        return window.matchMedia('(max-width: 899px)').matches;
      } catch (_e) {
        return window.innerWidth < 900;
      }
    }

    function savaneVitrineIsDesktopVitrine() {
      return (
        typeof SAVANE_VITRINE_LAYOUT !== 'undefined' &&
        SAVANE_VITRINE_LAYOUT &&
        !savaneVitrineViewportIsMobile()
      );
    }
    function savaneVitrineLoopEnabled() {
      return savaneVitrineIsDesktopVitrine() && savaneVitrineVisible.length > 1;
    }
    function savaneVitrineWrapIdx(idx) {
      const n = savaneVitrineVisible.length;
      if (!n) return 0;
      return ((idx % n) + n) % n;
    }
    function savaneVitrineSlideRadius() {
      if (!savaneVitrineIsDesktopVitrine()) return 0;
      if (savaneVitrineFocusIsRuler()) return 1;
      return ${VITRINE_WATERWHEEL_SLIDE_RADIUS};
    }
    function savaneVitrineCarouselStridePx() {
      const desk = savaneVitrineIsDesktopVitrine();
      const vw = Math.max(320, window.innerWidth || 390);
      if (!desk && savaneVitrineSlideRadius() === 0) {
        return 0;
      }
      if (desk) {
        if (savaneVitrineFocusIsRuler()) {
          return Math.round(Math.min(vw * 0.56, 540));
        }
        return Math.round(Math.min(vw * 0.2, 228));
      }
      if (savaneVitrineFocusIsRuler()) {
        return Math.round(Math.min(vw * 0.78, 360));
      }
      return SAVANE_VITRINE_H_STRIDE;
    }
    function savaneVitrineCarouselShell(abs) {
      const ruler = savaneVitrineFocusIsRuler();
      if (abs <= 0) return { sc: 1, op: 1, z: 12 };
      if (abs <= 1) {
        return ruler
          ? { sc: 0.88, op: 0.22, z: 6 }
          : { sc: 0.86, op: 0.66, z: 8 };
      }
      if (abs <= 2) {
        return ruler ? { sc: 0.78, op: 0.08, z: 3 } : { sc: 0.74, op: 0.36, z: 5 };
      }
      return ruler ? { sc: 0.7, op: 0, z: 1 } : { sc: 0.66, op: 0.18, z: 2 };
    }
    function savaneVitrineEffectiveHSnapMs() {
      return savaneVitrineIsDesktopVitrine() ? SAVANE_VITRINE_H_SNAP_MS_DESKTOP : SAVANE_VITRINE_H_SNAP_MS;
    }
    function savaneVitrineFocusFormatMeta() {
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      const fmt = item?.filter_fmt || item?.formato || savaneVitrineFormatoFilter || '';
      return savaneVitrineFormatAspectMeta(fmt);
    }
    function savaneVitrineFocusIsRuler() {
      return !!savaneVitrineFocusFormatMeta().ruler;
    }
    const SAVANE_VITRINE_SEARCH_SVG =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

    let savaneVitrineSearchSuggestIdx = 0;
    let savaneVitrineSearchSuggestItems = [];

    function savaneVitrineShouldUseSearchPicker() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return false;
      if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) return true;
      if (savaneVitrineIsDesktopVitrine()) return true;
      if (savaneVitrineUiMode === 'classic') return true;
      return false;
    }

    function savaneVitrineCollectSearchSuggestItems(termRaw, limit) {
      const max = limit != null ? limit : 48;
      const list = [];
      for (const item of CATALOGO.itens) {
        const cod = String(item.codigo_tintao || '');
        if (filterQtyOnly && typeof inSelection === 'function' && !inSelection(cod)) continue;
        if (typeof filterLikesOnly !== 'undefined' && filterLikesOnly && typeof isLiked === 'function' && !isLiked(cod)) {
          continue;
        }
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        list.push(item);
      }
      list.sort((a, b) => {
        const fa = a.filter_fmt || a.formato || '';
        const fb = b.filter_fmt || b.formato || '';
        const cmp = savaneVitrineCompareFormatoKeys(fa, fb);
        if (cmp !== 0) return cmp;
        const ta = typeof itemTitulo === 'function' ? itemTitulo(a) : '';
        const tb = typeof itemTitulo === 'function' ? itemTitulo(b) : '';
        return String(ta).localeCompare(String(tb), 'pt-BR');
      });
      return list.slice(0, max);
    }

    function savaneVitrineEnsureSearchSuggestEl() {
      let el = document.getElementById('savane-vitrine-search-suggest');
      if (el) return el;
      el = document.createElement('div');
      el.id = 'savane-vitrine-search-suggest';
      el.className = 'savane-vitrine-search-suggest';
      el.setAttribute('role', 'listbox');
      el.setAttribute('aria-label', 'Resultados da busca');
      el.hidden = true;
      el.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-savane-search-suggest-cod]');
        if (!btn) return;
        const cod = btn.getAttribute('data-savane-search-suggest-cod');
        const item = CATALOGO.itens.find((it) => String(it.codigo_tintao || '') === cod);
        if (item) savaneVitrinePickSearchItem(item);
      });
      const panel = document.getElementById('savane-vitrine-mobile-search-panel');
      if (panel) panel.appendChild(el);
      else document.body.appendChild(el);
      return el;
    }

    function savaneVitrinePositionSearchSuggest() {
      const el = document.getElementById('savane-vitrine-search-suggest');
      const search = document.getElementById('search');
      if (!el || !search || el.hidden) return;
      if (!document.documentElement.classList.contains('savane-vitrine-search-in-header')) return;
      const r = search.getBoundingClientRect();
      el.style.left = Math.max(12, r.left) + 'px';
      el.style.top = Math.round(r.bottom + 6) + 'px';
      el.style.width = Math.max(220, Math.round(r.width)) + 'px';
    }

    function savaneVitrineHideSearchSuggest() {
      const el = document.getElementById('savane-vitrine-search-suggest');
      if (el) el.hidden = true;
      savaneVitrineSearchSuggestItems = [];
      savaneVitrineSearchSuggestIdx = 0;
    }

    function savaneVitrineMountSearchSuggest() {
      const el = savaneVitrineEnsureSearchSuggestEl();
      const panel = document.getElementById('savane-vitrine-mobile-search-panel');
      if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open') && panel) {
        if (el.parentElement !== panel) panel.appendChild(el);
        return;
      }
      if (document.documentElement.classList.contains('savane-vitrine-search-in-header')) {
        if (el.parentElement !== document.body) document.body.appendChild(el);
      }
    }

    function savaneVitrineRenderSearchSuggest(termRaw) {
      if (!savaneVitrineShouldUseSearchPicker()) return;
      const term = String(termRaw || '').trim();
      savaneVitrineMountSearchSuggest();
      const el = savaneVitrineEnsureSearchSuggestEl();
      if (!term) {
        savaneVitrineHideSearchSuggest();
        return;
      }
      savaneVitrineSearchSuggestItems = savaneVitrineCollectSearchSuggestItems(termRaw);
      savaneVitrineSearchSuggestIdx = 0;
      if (!savaneVitrineSearchSuggestItems.length) {
        el.innerHTML = '<p class="savane-vitrine-search-suggest-empty">Nenhum modelo com esse texto.</p>';
        el.hidden = false;
        savaneVitrinePositionSearchSuggest();
        return;
      }
      el.innerHTML = savaneVitrineSearchSuggestItems
        .map((item, idx) => {
          const cod = String(item.codigo_tintao || '');
          const fmt = savaneVitrineFormatoLabel(item.filter_fmt || item.formato || '');
          const title = typeof itemTitulo === 'function' ? itemTitulo(item) : cod;
          const active = idx === savaneVitrineSearchSuggestIdx ? ' is-active' : '';
          return (
            '<button type="button" class="savane-vitrine-search-suggest-item' +
            active +
            '" role="option" data-savane-search-suggest-cod="' +
            cod +
            '" aria-selected="' +
            (idx === savaneVitrineSearchSuggestIdx ? 'true' : 'false') +
            '">' +
            '<span class="savane-vitrine-search-suggest-fmt">' +
            (typeof esc === 'function' ? esc(fmt) : fmt) +
            '</span>' +
            '<span class="savane-vitrine-search-suggest-title">' +
            (typeof esc === 'function' ? esc(title) : title) +
            '</span></button>'
          );
        })
        .join('');
      el.hidden = false;
      savaneVitrinePositionSearchSuggest();
    }

    function savaneVitrineSyncSearchSuggestActiveUi() {
      const el = document.getElementById('savane-vitrine-search-suggest');
      if (!el || el.hidden) return;
      el.querySelectorAll('.savane-vitrine-search-suggest-item').forEach((btn, idx) => {
        btn.classList.toggle('is-active', idx === savaneVitrineSearchSuggestIdx);
        btn.setAttribute('aria-selected', idx === savaneVitrineSearchSuggestIdx ? 'true' : 'false');
      });
      const active = el.querySelector('.savane-vitrine-search-suggest-item.is-active');
      active?.scrollIntoView({ block: 'nearest' });
    }

    function savaneVitrineSearchSuggestMove(delta) {
      if (!savaneVitrineSearchSuggestItems.length) return;
      savaneVitrineSearchSuggestIdx = savaneVitrineClamp(
        savaneVitrineSearchSuggestIdx + delta,
        0,
        savaneVitrineSearchSuggestItems.length - 1,
      );
      savaneVitrineSyncSearchSuggestActiveUi();
    }

    function savaneVitrineClassicScrollToCod(cod) {
      const root = document.getElementById('catalogo');
      const c = String(cod || '');
      if (!root || !c) return;
      let target = null;
      for (const row of root.querySelectorAll('.model-row[data-cod]')) {
        if (row.dataset.cod === c) {
          target = row;
          break;
        }
      }
      if (!target || target.classList.contains('hidden')) return;
      let el = target;
      while (el && el !== document.body) {
        if (el.tagName === 'DETAILS' && !el.open) el.open = true;
        el = el.parentElement;
      }
      savaneVitrineFormatoFilter = target.getAttribute('data-filter-fmt') || savaneVitrineFormatoFilter;
      savaneVitrineRenderFormatRail();
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.add('savane-classic-format-jump');
        window.setTimeout(() => target.classList.remove('savane-classic-format-jump'), 1400);
      });
    }

    function savaneVitrineNavigateToItem(item) {
      if (!item) return;
      const cod = String(item.codigo_tintao || '');
      if (savaneVitrineUiMode === 'classic') {
        savaneVitrineFormatoFilter = item.filter_fmt || item.formato || savaneVitrineFormatoFilter;
        savaneVitrineClassicScrollToCod(cod);
        return;
      }
      savaneVitrineFormatoFilter = item.filter_fmt || item.formato || savaneVitrineFormatoFilter;
      savaneVitrineRebuildVisibleList('');
      const idx = savaneVitrineVisible.findIndex((it) => String(it.codigo_tintao || '') === cod);
      if (idx >= 0) savaneVitrineFocusIdx = idx;
      savaneVitrineRenderAll();
      savaneVitrinePreloadAdjacentFormats('');
    }

    function savaneVitrinePickSearchItem(item) {
      savaneVitrineNavigateToItem(item);
      savaneVitrineClearSearchWithoutFilter();
    }

    function savaneVitrineCommitSearchPick(termRaw) {
      const term = termRaw != null ? termRaw : document.getElementById('search')?.value || '';
      if (!String(term).trim()) return false;
      if (!savaneVitrineSearchSuggestItems.length) {
        savaneVitrineRenderSearchSuggest(term);
      }
      if (!savaneVitrineSearchSuggestItems.length) return false;
      const item = savaneVitrineSearchSuggestItems[savaneVitrineSearchSuggestIdx] || savaneVitrineSearchSuggestItems[0];
      savaneVitrinePickSearchItem(item);
      return true;
    }

    function savaneVitrineClearSearchWithoutFilter() {
      const search = document.getElementById('search');
      if (search) search.value = '';
      savaneVitrineHideSearchSuggest();
      if (savaneVitrineUiMode === 'classic' && savaneVitrineApplySearchOrig) {
        savaneVitrineApplySearchOrig('');
        savaneVitrineRefreshFormatNavFromFilters();
      } else {
        savaneVitrineApplyFilters('');
      }
      savaneVitrineCloseMobileSearch();
      const toggle = document.getElementById('savane-vitrine-mobile-search-toggle');
      toggle?.setAttribute('aria-expanded', 'false');
      search?.blur();
    }

    function savaneVitrineCloseMobileSearch() {
      document.documentElement.classList.remove('savane-vitrine-mobile-search-open');
      savaneVitrinePositionSearchSuggest();
    }

    function savaneVitrineSyncMobileSearchInset() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return;
      const root = document.documentElement;
      const block = document.getElementById('b2b-facet-masthead-block');
      const wrap = document.getElementById('b2b-facet-masthead-wrap');
      const measure =
        block && block.getBoundingClientRect().height > 0
          ? Math.round(block.getBoundingClientRect().height)
          : wrap
            ? Math.round(wrap.getBoundingClientRect().height)
            : 0;
      if (measure > 0) root.style.setProperty('--savane-mobile-search-inset', measure + 'px');
    }

    function savaneVitrineFlushMobileSearchAndClose() {
      if (savaneVitrineShouldUseSearchPicker()) {
        savaneVitrineCommitSearchPick();
        return;
      }
      const search = document.getElementById('search');
      const term = search?.value || '';
      if (typeof applySearch === 'function') applySearch(term);
      savaneVitrineCloseMobileSearch();
      const toggle = document.getElementById('savane-vitrine-mobile-search-toggle');
      toggle?.setAttribute('aria-expanded', 'false');
      search?.blur();
    }

    function savaneVitrineBootstrapMobileSearch() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return;
      savaneVitrinePatchApplySearch();
      if (savaneVitrineIsDesktopVitrine()) return;
      savaneVitrineEnsureMobileSearchUi();
      savaneVitrineSyncHeaderSearch();
      savaneVitrineSyncMobileSearchInset();
    }

    function savaneVitrineOpenMobileSearch() {
      savaneVitrineBootstrapMobileSearch();
      const search = document.getElementById('search');
      const toggle = document.getElementById('savane-vitrine-mobile-search-toggle');
      if (!search || !toggle) return;
      savaneVitrineSyncMobileSearchInset();
      document.documentElement.classList.add('savane-vitrine-mobile-search-open');
      toggle.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => {
        try {
          search.focus({ preventScroll: true });
        } catch {
          search.focus();
        }
        if (typeof search.setSelectionRange === 'function') {
          const end = search.value.length;
          search.setSelectionRange(end, end);
        }
        if (search.value.trim()) savaneVitrineRenderSearchSuggest(search.value);
      });
    }

    function savaneVitrineEnsureMobileSearchUi() {
      const header = document.querySelector('.b2b-facet-masthead-wrap header.savane-masthead');
      const search = document.getElementById('search');
      if (!header || !search) return;
      let toggle = document.getElementById('savane-vitrine-mobile-search-toggle');
      if (!toggle) {
        toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.id = 'savane-vitrine-mobile-search-toggle';
        toggle.className = 'savane-vitrine-mobile-search-toggle';
        toggle.setAttribute('aria-label', 'Abrir pesquisa');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', 'savane-vitrine-mobile-search-panel');
        toggle.innerHTML = SAVANE_VITRINE_SEARCH_SVG;
        toggle.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) {
            savaneVitrineClearSearchWithoutFilter();
          } else {
            savaneVitrineOpenMobileSearch();
          }
        });
        const fabPeer = document.getElementById('savane-vitrine-view-mode-fab');
        if (fabPeer) header.insertBefore(toggle, fabPeer);
        else header.appendChild(toggle);
      }
      let panel = document.getElementById('savane-vitrine-mobile-search-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'savane-vitrine-mobile-search-panel';
        panel.className = 'savane-vitrine-mobile-search-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Pesquisar no catálogo');
        panel.innerHTML =
          '<div class="savane-vitrine-mobile-search-panel-inner">' +
          '<button type="button" class="savane-vitrine-mobile-search-go" aria-label="Buscar no catálogo">Buscar</button>' +
          '<button type="button" class="savane-vitrine-mobile-search-close" aria-label="Fechar pesquisa">×</button>' +
          '</div>';
        panel.querySelector('.savane-vitrine-mobile-search-go')?.addEventListener('click', (e) => {
          e.preventDefault();
          savaneVitrineFlushMobileSearchAndClose();
        });
        panel.querySelector('.savane-vitrine-mobile-search-close')?.addEventListener('click', () => {
          savaneVitrineClearSearchWithoutFilter();
        });
        panel.addEventListener('click', (e) => {
          if (e.target === panel) savaneVitrineClearSearchWithoutFilter();
        });
        document.body.appendChild(panel);
      }
      const inner = panel.querySelector('.savane-vitrine-mobile-search-panel-inner');
      const goBtn = inner?.querySelector('.savane-vitrine-mobile-search-go');
      const closeBtn = inner?.querySelector('.savane-vitrine-mobile-search-close');
      if (inner && search.parentElement !== inner) {
        inner.insertBefore(search, goBtn || closeBtn || null);
      }
      if (!search.dataset.savaneVitrineMobileSearchBound) {
        search.dataset.savaneVitrineMobileSearchBound = '1';
        search.classList.add('savane-vitrine-mobile-search-input');
        search.addEventListener(
          'keydown',
          (e) => {
            if (!savaneVitrineShouldUseSearchPicker()) {
              if (e.key === 'Enter') {
                e.preventDefault();
                savaneVitrineFlushMobileSearchAndClose();
              }
              return;
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              savaneVitrineSearchSuggestMove(1);
              return;
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              savaneVitrineSearchSuggestMove(-1);
              return;
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              savaneVitrineCommitSearchPick();
              return;
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              savaneVitrineClearSearchWithoutFilter();
            }
          },
          true,
        );
        search.addEventListener('focus', () => {
          if (!savaneVitrineShouldUseSearchPicker()) return;
          const v = search.value || '';
          if (v.trim()) savaneVitrineRenderSearchSuggest(v);
        });
        search.addEventListener('blur', () => {
          if (!savaneVitrineShouldUseSearchPicker()) return;
          window.setTimeout(() => {
            if (document.activeElement?.closest('#savane-vitrine-search-suggest')) return;
            if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) return;
            savaneVitrineHideSearchSuggest();
          }, 120);
        });
        if (!window.__savaneVitrineSearchSuggestResize) {
          window.__savaneVitrineSearchSuggestResize = true;
          window.addEventListener('resize', () => savaneVitrinePositionSearchSuggest());
        }
      }
    }

    function savaneVitrineSyncHeaderSearch() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return;
      const search = document.getElementById('search');
      const logo = document.querySelector('.savane-masthead-logo');
      const toolbar = document.querySelector('.wrap.savane-wrap-with-filters > .toolbar');
      if (!search || !logo) return;
      savaneVitrineEnsureMobileSearchUi();
      let slot = document.getElementById('savane-vitrine-header-search-slot');
      if (!slot) {
        slot = document.createElement('div');
        slot.id = 'savane-vitrine-header-search-slot';
        slot.className = 'savane-vitrine-header-search-slot';
        logo.appendChild(slot);
      }
      let home = document.getElementById('savane-vitrine-toolbar-search-home');
      const toolbarMain = search.closest('.toolbar-main');
      if (!home && toolbarMain) {
        home = document.createElement('div');
        home.id = 'savane-vitrine-toolbar-search-home';
        home.className = 'savane-vitrine-toolbar-search-home';
        toolbarMain.insertBefore(home, search);
      }
      const desk = savaneVitrineIsDesktopVitrine();
      if (desk) {
        slot.appendChild(search);
        document.documentElement.classList.add('savane-vitrine-search-in-header');
        savaneVitrineCloseMobileSearch();
        if (toolbar) toolbar.hidden = true;
      } else {
        const panelInner = document.querySelector('.savane-vitrine-mobile-search-panel-inner');
        if (panelInner && search.parentElement !== panelInner) {
          const goBtn = panelInner.querySelector('.savane-vitrine-mobile-search-go');
          const closeBtn = panelInner.querySelector('.savane-vitrine-mobile-search-close');
          panelInner.insertBefore(search, goBtn || closeBtn || null);
        }
        savaneVitrineSyncMobileSearchInset();
        document.documentElement.classList.remove('savane-vitrine-search-in-header');
        if (toolbar) toolbar.hidden = true;
      }
    }

    function savaneVitrineSetFormatSheetOpen(isOpen) {
      document.documentElement.classList.toggle('savane-vitrine-format-sheet-open', !!isOpen);
    }

    function savaneVitrineSyncFormatSheetHost() {
      const sheet = document.getElementById('savane-vitrine-format-sheet');
      const mount = document.getElementById('savane-vitrine-mount');
      if (!sheet || !mount) return;
      if (!savaneVitrineIsDesktopVitrine()) {
        if (sheet.parentElement !== document.body) document.body.appendChild(sheet);
        return;
      }
      if (sheet.parentElement !== mount) mount.appendChild(sheet);
    }

    function savaneVitrineEnsureFormatMobileDock() {
      let dock = document.getElementById('savane-vitrine-format-mobile-dock');
      if (!dock) {
        dock = document.createElement('div');
        dock.id = 'savane-vitrine-format-mobile-dock';
        dock.className = 'savane-vitrine-format-mobile-dock';
        document.body.appendChild(dock);
      }
      return dock;
    }

    function savaneVitrineDockBadgesHtml(item) {
      let html = typeof renderCatalogCardBadgeRow === 'function' ? renderCatalogCardBadgeRow(item) : '';
      if (!html || savaneVitrineIsDesktopVitrine()) return html;
      const wrap = document.createElement('div');
      wrap.innerHTML = html;
      wrap.querySelectorAll('.pedido-meta-formato').forEach((el) => el.remove());
      return wrap.innerHTML;
    }

    function savaneVitrineSyncExpandAsideDom() {
      const badges = document.getElementById('savane-vitrine-expand-badges');
      const copyZone = document.querySelector(
        '#savane-vitrine-expand-aside .savane-vitrine-dock-zone-copy',
      );
      const head = copyZone?.querySelector('.savane-vitrine-dock-copy-head');
      const moodLayout = document
        .querySelector('.savane-vitrine-expand-panel')
        ?.classList.contains('is-moodboard-layout');
      if (!moodLayout || !badges || !copyZone || !head) return;
      if (badges.parentElement !== copyZone) copyZone.appendChild(badges);
      if (head.nextElementSibling !== badges) copyZone.insertBefore(badges, head.nextElementSibling);
    }

    function savaneVitrineSyncDockCardDom() {
      const expandRoot = document.getElementById('savane-vitrine-expand');
      if (expandRoot && !expandRoot.hidden) return;
      const badges = document.getElementById('savane-vitrine-dock-badges');
      const dockCard = document.querySelector('#savane-vitrine-dock .savane-vitrine-dock-card');
      const copyZoneDock = dockCard?.querySelector(':scope > .savane-vitrine-dock-zone-copy');
      const shopZone = dockCard?.querySelector(':scope > .savane-vitrine-dock-zone-shop');
      const specBar = document.querySelector('.savane-vitrine-dock-spec-bar');
      const shopRow = document.querySelector('.savane-vitrine-dock-shop-row');
      const packBtn = document.getElementById('savane-vitrine-pack-btn');
      const desk = savaneVitrineIsDesktopVitrine();
      const copyZone =
        copyZoneDock ||
        document.querySelector('.savane-vitrine-mount.is-lookbook-dock #savane-vitrine-dock .savane-vitrine-dock-zone-copy');
      const descEl = document.getElementById('savane-vitrine-dock-desc');
      if (badges && dockCard) {
        badges.classList.remove('is-inline-title');
        if (!desk && copyZone) {
          if (badges.parentElement !== copyZone) copyZone.appendChild(badges);
          else if (descEl && descEl.parentElement === copyZone && descEl.nextElementSibling !== badges) {
            copyZone.insertBefore(badges, descEl.nextSibling);
          }
        } else if (badges.parentElement !== dockCard) {
          if (shopZone) dockCard.insertBefore(badges, shopZone);
          else dockCard.appendChild(badges);
        }
      }
      const m2Vital = document.querySelector('.savane-vitrine-dock-vital-shop-m2');
      const vitals = document.querySelector(
        '.savane-vitrine-mount.is-lookbook-dock .savane-vitrine-dock-vitals',
      );
      const totalBlock = document.getElementById('savane-vitrine-total-val')?.closest('.savane-vitrine-total-block');
      if (m2Vital && vitals && shopRow) {
        if (!desk) {
          if (m2Vital.parentElement !== vitals) vitals.insertBefore(m2Vital, vitals.firstChild);
        } else if (totalBlock && m2Vital.parentElement !== shopRow) {
          shopRow.insertBefore(m2Vital, totalBlock);
        }
      }
      if (packBtn && specBar && shopRow) {
        if (!desk) {
          if (packBtn.parentElement !== shopRow) shopRow.insertBefore(packBtn, shopRow.firstChild);
        } else if (packBtn.parentElement !== specBar) {
          specBar.insertBefore(packBtn, specBar.firstChild);
        }
      }
    }

    function savaneVitrineSyncFormatBadgeHost() {
      const badge = document.getElementById('savane-vitrine-format-badge');
      const stage = document.getElementById('savane-vitrine-stage');
      const fab = document.getElementById('savane-vitrine-format-fab');
      const dock = document.getElementById('savane-vitrine-format-mobile-dock');
      if (!badge || !stage) return;
      const desk = savaneVitrineIsDesktopVitrine();
      if (!desk) {
        badge.classList.add('is-mobile-dock');
        const mobileDock = savaneVitrineEnsureFormatMobileDock();
        mobileDock.hidden = false;
        if (fab) mobileDock.appendChild(fab);
        mobileDock.appendChild(badge);
        return;
      }
      badge.classList.remove('is-mobile-dock');
      if (dock) dock.hidden = true;
      if (fab && fab.parentElement !== document.body) document.body.appendChild(fab);
      if (badge.parentElement !== stage) {
        const afterPeek = document.getElementById('savane-vitrine-peek-next');
        if (afterPeek?.parentElement === stage) afterPeek.insertAdjacentElement('afterend', badge);
        else stage.insertBefore(badge, stage.firstChild);
      }
    }

    function savaneVitrineSyncDesktopUiClass() {
      document.documentElement.classList.toggle('savane-vitrine-desktop-ui', savaneVitrineIsDesktopVitrine());
      savaneVitrineSyncFormatSheetHost();
      savaneVitrineSyncFormatBadgeHost();
      savaneVitrineSyncDockCardDom();
      savaneVitrineSyncHeaderSearch();
      savaneVitrineSyncViewModeFab();
      savaneVitrineSyncClassicDetalhesChrome();
      if (savaneVitrineUiMode === 'grid') savaneVitrineSyncGridMobileFeedChrome();
    }
    let savaneVitrineDockPaintIdx = -1;
    let savaneVitrineFilmstripPaintIdx = -1;
    let savaneVitrineDockBound = false;
    let savaneVitrineExpandBound = false;
    let savaneVitrineExpandItem = null;
    let savaneVitrineExpandActiveUrl = '';
    let savaneVitrineMoodMainUrl = '';
    let savaneVitrineMoodAmbienteUrl = '';
    let savaneVitrineMoodTextureUrl = '';
    let savaneVitrineMoodPrincipalFaceUrl = '';
    let savaneVitrineMoodboardOpen = false;
    let savaneVitrineExpandPanelClickGuardUntil = 0;
    const SAVANE_VITRINE_PACK_SVG = ${JSON.stringify(SAVANE_VITRINE_PACK_SVG_HTML)};
    const SAVANE_VITRINE_FORMAT_FAB_ICON = ${formatoFabIconSrc};
    const SAVANE_VITRINE_VIEW_ICONS = ${viewModeIcons};

    function savaneVitrineVelPush(x, y) {
      const t = Date.now();
      savaneVitrineDrag.velSamples.push({ t, x, y });
      const cut = t - SAVANE_VITRINE_VEL_MS;
      while (savaneVitrineDrag.velSamples.length && savaneVitrineDrag.velSamples[0].t < cut) {
        savaneVitrineDrag.velSamples.shift();
      }
    }

    function savaneVitrineVelAvg() {
      const s = savaneVitrineDrag.velSamples;
      if (s.length < 2) return { vx: 0, vy: 0 };
      const a = s[0];
      const b = s[s.length - 1];
      const dt = Math.max(16, b.t - a.t);
      return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
    }

    function savaneVitrineClamp(n, lo, hi) {
      return Math.min(hi, Math.max(lo, n));
    }

    function savaneVitrineLerp(a, b, t) {
      return a + (b - a) * t;
    }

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
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const pack = typeof fmtEmbalagemText === 'function' ? fmtEmbalagemText(item) : '';
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const hay = typeof normalize === 'function'
        ? normalize(
            titulo + ' ' + (item.formato || '') + ' ' + (fab || '') + ' ' + pack + ' ' +
              (item.textura_label || '') + ' ' + (item.referencia || '') + ' ' + (item.codigo_tintao || ''),
          )
        : '';
      return terms.some((t) => hay.includes(t));
    }

    function savaneVitrineCollectFormatoKeys(termRaw) {
      const keys = [];
      const seen = new Set();
      for (const item of CATALOGO.itens) {
        const cod = String(item.codigo_tintao || '');
        if (filterQtyOnly && typeof inSelection === 'function' && !inSelection(cod)) continue;
        if (typeof filterLikesOnly !== 'undefined' && filterLikesOnly && typeof isLiked === 'function' && !isLiked(cod)) {
          continue;
        }
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        const id = item.filter_fmt || item.formato || 'outro';
        if (!seen.has(id)) {
          seen.add(id);
          keys.push(id);
        }
      }
      keys.sort((a, b) => savaneVitrineCompareFormatoKeys(a, b));
      savaneVitrineLastFormatoKeys = keys;
      const rollTrack = document.getElementById('savane-vitrine-format-roll-track');
      if (rollTrack) rollTrack.removeAttribute('data-built');
      savaneVitrinePreloadAdjacentFormats(termRaw);
      return keys;
    }

    function savaneVitrineCollectFormatoKeysVisible(termRaw) {
      if (savaneVitrineUiMode === 'classic') {
        const keys = [];
        const seen = new Set();
        const root = document.getElementById('catalogo');
        if (root) {
          for (const row of root.querySelectorAll('.model-row[data-filter-fmt]')) {
            if (row.classList.contains('hidden')) continue;
            const id = row.getAttribute('data-filter-fmt') || '';
            if (!id || seen.has(id)) continue;
            seen.add(id);
            keys.push(id);
          }
        }
        keys.sort((a, b) => savaneVitrineCompareFormatoKeys(a, b));
        savaneVitrineLastFormatoKeys = keys;
        return keys;
      }
      return savaneVitrineCollectFormatoKeys(termRaw);
    }

    function savaneVitrineRefreshFormatNavFromFilters() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return;
      const term = savaneVitrineUiMode === 'classic' ? '' : document.getElementById('search')?.value || '';
      const prevFmt = savaneVitrineFormatoFilter;
      savaneVitrineEnsureFormatoFilter(term);
      savaneVitrineRenderFormatRail();
      if (savaneVitrineUiMode !== 'classic' && savaneVitrineFormatoFilter !== prevFmt) {
        savaneVitrineRebuildVisibleList(term);
        savaneVitrineRenderAll();
        savaneVitrinePreloadAdjacentFormats(term);
      }
    }

    function savaneVitrineFormatoLabel(id) {
      if (typeof savaneFilterTagLabel === 'function') return savaneFilterTagLabel('formato', id);
      if (typeof b2bFormatoDisplay === 'function') return b2bFormatoDisplay({ formato: id });
      return String(id || '').replace(/x/gi, '×');
    }

    function savaneVitrineEnsureFormatoFilter(termRaw) {
      const keys = savaneVitrineCollectFormatoKeysVisible(termRaw);
      if (!keys.length) {
        savaneVitrineFormatoFilter = '';
        return;
      }
      if (!savaneVitrineFormatoFilter || !keys.includes(savaneVitrineFormatoFilter)) {
        savaneVitrineFormatoFilter = keys[0];
      }
    }

    function savaneVitrineTryFocusSearchHit(termRaw) {
      const terms = typeof searchTermsFromQuery === 'function' ? searchTermsFromQuery(termRaw) : [];
      if (!terms.length) return;
      const t = terms[0];
      if (t.length < 2) return;
      let hit = null;
      for (const item of CATALOGO.itens) {
        if (!savaneVitrineItemSearchOk(item, termRaw)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        const cod = String(item.codigo_tintao || '');
        const fab = typeof catalogCodigoFabricante === 'function' ? String(catalogCodigoFabricante(item) || '') : '';
        if (cod === t || fab === t) {
          hit = item;
          break;
        }
      }
      if (!hit) return;
      savaneVitrineFormatoFilter = hit.filter_fmt || hit.formato || savaneVitrineFormatoFilter;
    }

    function savaneVitrineVisibleListForFormat(fmtOverride, termRaw) {
      const term = termRaw != null ? termRaw : document.getElementById('search')?.value || '';
      const fmt = fmtOverride != null ? fmtOverride : savaneVitrineFormatoFilter;
      const list = [];
      for (const item of CATALOGO.itens) {
        const cod = String(item.codigo_tintao || '');
        if (filterQtyOnly && typeof inSelection === 'function' && !inSelection(cod)) continue;
        if (typeof filterLikesOnly !== 'undefined' && filterLikesOnly && typeof isLiked === 'function' && !isLiked(cod)) {
          continue;
        }
        if (!savaneVitrineItemSearchOk(item, term)) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        if (fmt) {
          const ff = item.filter_fmt || item.formato || '';
          if (ff !== fmt) continue;
        }
        list.push(item);
      }
      return list;
    }

    function savaneVitrineRebuildVisibleList(termRaw) {
      savaneVitrineEnsureFormatoFilter(termRaw);
      const list = savaneVitrineVisibleListForFormat(savaneVitrineFormatoFilter, termRaw);
      savaneVitrineVisible = list;
      savaneVitrineTryFocusSearchHit(termRaw);
      if (termRaw) {
        const terms = typeof searchTermsFromQuery === 'function' ? searchTermsFromQuery(termRaw) : [];
        if (terms.length === 1) {
          const t = terms[0];
          const idx = list.findIndex((it) => {
            const cod = String(it.codigo_tintao || '');
            const fab = typeof catalogCodigoFabricante === 'function' ? String(catalogCodigoFabricante(it) || '') : '';
            return cod === t || fab === t;
          });
          if (idx >= 0) savaneVitrineFocusIdx = idx;
        }
      }
      if (savaneVitrineFocusIdx >= list.length) {
        savaneVitrineFocusIdx = Math.max(0, list.length - 1);
      }
    }

    function savaneVitrineFormatoSidesFromItem(itemOrFmt) {
      const raw =
        typeof itemOrFmt === 'string'
          ? itemOrFmt
          : itemOrFmt?.filter_fmt || itemOrFmt?.formato || itemOrFmt?.formato_label || '';
      if (typeof catalogFormatoSides === 'function') {
        const s = catalogFormatoSides(raw);
        if (s) return s;
      }
      const m = String(raw).match(/(\d+[,.]?\d*)\s*[x×]\s*(\d+[,.]?\d*)/i);
      if (!m) return null;
      return { w: parseFloat(m[1].replace(',', '.')), h: parseFloat(m[2].replace(',', '.')) };
    }

    const SAVANE_VITRINE_RULER_FMT = {
      '27x113': 1,
      '18x113': 1,
      '56x113': 1,
      '19x119': 1,
      '29x119': 1,
      '56x117': 1,
      '58x119': 1,
    };

    function savaneVitrineFormatKey(fmtRaw) {
      const m = String(fmtRaw || '').toLowerCase().match(/(\d+[,.]?\d*)\s*[x×]\s*(\d+[,.]?\d*)/i);
      if (!m) return String(fmtRaw || '').toLowerCase().replace(/\\s/g, '');
      const a = m[1].replace(',', '.');
      const b = m[2].replace(',', '.');
      return a + 'x' + b;
    }

    function savaneVitrineFormatoOrderMeta(id) {
      const meta = savaneVitrineFormatAspectMeta(id);
      const sides = savaneVitrineFormatoSidesFromItem(id);
      if (!sides) {
        return {
          ruler: false,
          minSide: Number.POSITIVE_INFINITY,
          maxSide: Number.POSITIVE_INFINITY,
          area: Number.POSITIVE_INFINITY,
        };
      }
      const minSide = Math.min(sides.w, sides.h);
      const maxSide = Math.max(sides.w, sides.h);
      return { ruler: !!meta.ruler, minSide, maxSide, area: sides.w * sides.h };
    }

    function savaneVitrineCompareFormatoKeys(a, b) {
      const la = savaneVitrineFormatoLabel(a);
      const lb = savaneVitrineFormatoLabel(b);
      const cmp = la.localeCompare(lb, 'pt-BR', { numeric: true, sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return String(a).localeCompare(String(b), 'pt-BR', { numeric: true });
    }

    function savaneVitrineFormatAspectMeta(fmtRaw) {
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (!sides) {
        return { aspect: '1 / 1', ruler: false, square: true, slimFill: false };
      }
      const w = sides.w;
      const h = sides.h;
      const ratio = Math.max(w, h) / Math.min(w, h);
      const major = Math.max(w, h);
      const minor = Math.min(w, h);
      if (ratio >= 0.88 && ratio <= 1.12) {
        return { aspect: '1 / 1', ruler: false, square: true, slimFill: false };
      }
      const fmtKey = savaneVitrineFormatKey(fmtRaw);
      const isLongRuler =
        (ratio > 3 || Object.prototype.hasOwnProperty.call(SAVANE_VITRINE_RULER_FMT, fmtKey)) &&
        major >= 70;
      if (isLongRuler) {
        const thinPlank =
          minor <= 12 &&
          ratio >= 4.5 &&
          !Object.prototype.hasOwnProperty.call(SAVANE_VITRINE_RULER_FMT, fmtKey);
        if (thinPlank) {
          return {
            aspect: major + ' / ' + minor,
            ruler: false,
            square: false,
            slimFill: true,
            slimBar: false,
          };
        }
        return {
          aspect: major + ' / ' + minor,
          ruler: true,
          square: false,
          slimFill: false,
          slimBar: false,
        };
      }
      const isSlimFill =
        minor <= 12.5 ||
        (ratio >= 2 && minor <= 14.5) ||
        (ratio >= 2.5 && major < 70);
      if (isSlimFill) {
        const slimSquare = ratio >= 2.35 || major >= 22;
        if (!slimSquare) {
          return {
            aspect: major + ' / ' + minor,
            ruler: false,
            square: false,
            slimFill: false,
            slimBar: true,
          };
        }
        return { aspect: major + ' / ' + minor, ruler: false, square: false, slimFill: true, slimBar: false };
      }
      return { aspect: major + ' / ' + minor, ruler: false, square: false, slimFill: false, slimBar: false };
    }

    function savaneVitrinePhotoWantsTurnForFormat(fmtRaw, nw, nh) {
      if (!nw || !nh) return false;
      if (savaneVitrineFormatAspectMeta(fmtRaw).ruler) return false;
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (!sides || savaneVitrineAspectNearSquare(sides.w, sides.h, 1.04)) return false;
      if (nh > nw * 1.015) return true;
      return false;
    }

    function savaneVitrineFormatWantsHorizontalThumb(fmtRaw) {
      const meta = savaneVitrineFormatAspectMeta(fmtRaw);
      if (meta.ruler || meta.slimFill || meta.slimBar) return true;
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (!sides) return false;
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      return major / minor >= 2.15;
    }

    function savaneVitrineAspectNearSquare(a, b, tol) {
      if (!a || !b) return true;
      const t = tol != null ? tol : 1.05;
      const r = a / b;
      return r >= 1 / t && r <= t;
    }

    /**
     * Peça retangular: só rodar quando o JPEG veio em pé (altura > largura).
     * Já em paisagem no ficheiro → manter. Quadrado → não aplica aqui.
     */
    function savaneVitrineFactoryImageWantsLandscapeTurn(fmtRaw, nw, nh) {
      if (!nw || !nh) return false;
      const meta = savaneVitrineFormatAspectMeta(fmtRaw);
      if (meta.square || meta.ruler) return false;
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (sides && savaneVitrineAspectNearSquare(sides.w, sides.h, 1.04)) return false;
      if (nh > nw * 1.015) return true;
      if (nw > nh * 1.015) return false;
      return false;
    }

    function savaneVitrineLandscapeTurnForExhibit(fmtRaw, nw, nh) {
      return savaneVitrineFactoryImageWantsLandscapeTurn(fmtRaw, nw, nh);
    }

    /** Réguas: mesma regra da fábrica — só girar se o JPEG veio em pé; quadrado quase não gira. */
    function savaneVitrineRulerLandscapeTurn(nw, nh, boxW, boxH) {
      if (!nw || !nh) return false;
      if (nw > nh * 1.015) return false;
      if (nh > nw * 1.015) return true;
      if (savaneVitrineAspectNearSquare(nw, nh, 1.06)) return false;
      const bw = Math.max(1, boxW || 1);
      const bh = Math.max(1, boxH || 1);
      const upright = savaneVitrineContainArea(bw, bh, nw, nh);
      const rotated = savaneVitrineContainArea(bw, bh, nh, nw);
      return rotated > upright * 1.008;
    }

    function savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, boxW, boxH) {
      const meta = savaneVitrineFormatAspectMeta(fmtKey);
      const bw = Math.max(1, boxW || 1);
      const bh = Math.max(1, boxH || 1);
      if (meta?.square) {
        const scale0 = Math.min(bw / nw, bh / nh);
        const scale90 = Math.min(bw / nh, bh / nw);
        return scale90 > scale0 * 1.008;
      }
      if (meta?.ruler) return savaneVitrineRulerLandscapeTurn(nw, nh, bw, bh);
      return savaneVitrineLandscapeTurnForExhibit(fmtKey, nw, nh);
    }

    function savaneVitrineMobilePlankBoxAspect(fmtMeta, fmtRaw) {
      if (fmtMeta?.square) return null;
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (!sides || savaneVitrineAspectNearSquare(sides.w, sides.h, 1.04)) return null;
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      return { arW: major, arH: minor };
    }

    function savaneVitrineMobileStagePieceBox(fmtMeta, fmtRaw) {
      const vw = window.innerWidth || 390;
      const vh = window.innerHeight || 740;
      const dock = document.getElementById('savane-vitrine-dock');
      const film = document.querySelector('.savane-vitrine-filmstrip-wrap');
      let chromeH = 92;
      if (film) chromeH += Math.max(44, Math.round(film.getBoundingClientRect().height));
      if (dock && !dock.hidden) {
        chromeH += Math.max(120, Math.round(dock.getBoundingClientRect().height));
      } else {
        chromeH += 188;
      }
      chromeH += 16;
      const maxH = Math.max(200, Math.round(vh - chromeH));
      const maxW = Math.round(Math.min(vw * 0.96, 560));
      if (fmtMeta?.square) {
        const side = Math.min(maxW, maxH);
        return { w: side, h: side, square: true };
      }
      const plank = savaneVitrineMobilePlankBoxAspect(fmtMeta, fmtRaw);
      const parts = plank
        ? [plank.arW, plank.arH]
        : String(fmtMeta?.aspect || '')
            .split('/')
            .map((x) => parseFloat(String(x).trim()));
      if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        let arW = parts[0];
        let arH = parts[1];
        if (!fmtMeta?.square && arH > arW) {
          const t = arW;
          arW = arH;
          arH = t;
        }
        const landscapePlank = plank || (!fmtMeta?.square && arW >= arH) || arW > arH * 1.35;
        let w = maxW;
        let h = (w * arH) / arW;
        const minH = landscapePlank ? Math.max(64, Math.round(maxW * 0.26)) : 0;
        const minW = !landscapePlank ? Math.max(80, Math.round(maxH * 0.35)) : 0;
        if (landscapePlank && h < minH) {
          h = Math.min(maxH, minH);
          w = (h * arW) / arH;
        }
        if (h > maxH) {
          h = maxH;
          w = (h * arW) / arH;
        }
        if (!landscapePlank && w < minW) {
          w = Math.min(maxW, minW);
          h = (w * arH) / arW;
        }
        if (w > maxW) {
          w = maxW;
          h = (w * arH) / arW;
        }
        return { w: Math.round(w), h: Math.round(h), square: false };
      }
      return {
        w: maxW,
        h: Math.min(maxH, Math.round(maxW * 1.35)),
        square: false,
      };
    }

    function savaneVitrineGridChooseTurn(fmtRaw, nw, nh) {
      return savaneVitrineLandscapeTurnForExhibit(fmtRaw, nw, nh);
    }

    function savaneVitrineGridThumbAspectHeight(thumb, widthPx) {
      if (!thumb || !widthPx) return 0;
      const ratioRaw = thumb.style.getPropertyValue('--grid-feed-aspect') || getComputedStyle(thumb).aspectRatio;
      if (!ratioRaw || ratioRaw === 'auto') return 0;
      const parts = String(ratioRaw)
        .split('/')
        .map((s) => parseFloat(s.trim()));
      if (parts.length !== 2 || !parts[0] || !parts[1]) return 0;
      return Math.round((widthPx * parts[1]) / parts[0]);
    }

    function savaneVitrineGridThumbBox(host) {
      const card = host.closest('.savane-vitrine-grid-card');
      const desk = savaneVitrineIsDesktopVitrine();
      const feed = savaneVitrineGridUsesMobileFeed();
      const thumb = host.classList.contains('savane-vitrine-grid-card-thumb')
        ? host
        : host.closest('.savane-vitrine-grid-card-thumb');
      const rect = thumb?.getBoundingClientRect();
      let maxW = Math.max(48, Math.round(rect?.width || thumb?.clientWidth || 0));
      let maxH = Math.max(48, Math.round(rect?.height || thumb?.clientHeight || 0));
      if (maxW < 56 && card) maxW = Math.max(48, Math.round(card.clientWidth || 0));
      if (feed) {
        const fmtKey = thumb?.dataset?.fmtKey || '';
        const meta = fmtKey ? savaneVitrineFormatAspectMeta(fmtKey) : null;
        const vw = window.innerWidth || 390;
        maxW = Math.max(maxW, Math.round(vw - 14));
        if (meta?.square) {
          maxH = maxW;
          return { w: maxW, h: maxH, square: true, feed: true };
        }
        const aspectH = savaneVitrineGridThumbAspectHeight(thumb, maxW);
        if (aspectH > 0) maxH = aspectH;
        else if (maxH < Math.round(maxW * 0.35)) maxH = Math.round(maxW * 0.55);
        return { w: maxW, h: maxH, square: false, feed: true };
      }
      if (desk && thumb) {
        const aspectH = savaneVitrineGridThumbAspectHeight(thumb, maxW);
        if (aspectH > 0) maxH = Math.max(maxH, aspectH);
        else if (maxH < 56 && maxW > 0) maxH = Math.round((maxW * 4) / 3);
        if (thumb.classList.contains('is-grid-feed-square')) {
          maxH = maxW;
          return { w: maxW, h: maxH, square: true, feed: false };
        }
      } else if (maxH < 56 && maxW > 0 && desk) {
        maxH = Math.round((maxW * 4) / 3);
      }
      if (!desk) {
        const pad = 8;
        maxW = Math.max(40, maxW - pad);
        maxH = 128;
      }
      return { w: maxW, h: maxH, square: false, feed: false };
    }

    function savaneVitrineRulerPortraitPreRotatePx(boxW, boxH, nw, nh) {
      if (!boxW || !boxH || !nw || !nh) return null;
      let preW = boxH;
      let preH = preW * (nh / nw);
      if (preH > boxW) {
        preH = boxW;
        preW = preH * (nw / nh);
      }
      return { preW: Math.round(preW), preH: Math.round(preH) };
    }

    function savaneVitrineThumbBoxForHost(host) {
      const fmtKey = host.getAttribute('data-fmt-key') || host.dataset.fmtKey || '';
      const fmtMeta = fmtKey ? savaneVitrineFormatAspectMeta(fmtKey) : null;
      const prismFace = host.querySelector?.('.savane-vitrine-prism-face');
      if (prismFace && host.closest('.savane-vitrine-slide, .savane-vitrine-format-roll-piece-inner')) {
        const rect = prismFace.getBoundingClientRect();
        const w = Math.max(8, Math.round(rect.width || prismFace.clientWidth || 0));
        const h = Math.max(8, Math.round(rect.height || prismFace.clientHeight || 0));
        if (w > 8 && h > 8) {
          const sq =
            host.classList.contains('is-square') ||
            (host.classList.contains('is-slim-fill') && !!fmtMeta?.square);
          return { w, h, square: !!sq };
        }
      }
      if (host.classList.contains('savane-vitrine-grid-card-thumb')) {
        return savaneVitrineGridThumbBox(host);
      }
      const film = host.closest('.savane-vitrine-film-thumb');
      if (film) {
        const rect = film.getBoundingClientRect();
        return {
          w: Math.max(24, Math.round(rect.width || 0)),
          h: Math.max(18, Math.round(rect.height || 0)),
          square: false,
        };
      }
      const slide = host.closest('.savane-vitrine-slide');
      const roll = host.closest('.savane-vitrine-format-roll-slot');
      const center = slide?.classList.contains('is-center');
      const peek =
        slide?.classList.contains('is-peek') || (slide && !center && !slide.classList.contains('is-center'));
      const vw = window.innerWidth || 390;
      const vh = window.innerHeight || 740;
      if (roll) {
        const slimSq = host.classList.contains('is-slim-fill') || host.classList.contains('is-square');
        if (slimSq) {
          const side = Math.min(vw * 0.54, 156);
          return { w: side, h: side, square: true };
        }
        if (host.classList.contains('is-ruler')) {
          return { w: Math.min(vw * 0.76, 284), h: Math.min(vh * 0.12, 76), square: false };
        }
        return {
          w: Math.min(vw * 0.48, 148),
          h: Math.min(vh * 0.16, 88),
          square: false,
        };
      }
      if (host.classList.contains('is-slim-fill') && fmtMeta && !fmtMeta.square) {
        const stageEl = document.getElementById('savane-vitrine-stage');
        if (center && stageEl?.classList.contains('is-flat-carousel') && !savaneVitrineIsDesktopVitrine()) {
          return savaneVitrineMobileStagePieceBox(fmtMeta, fmtKey);
        }
        return {
          w: center ? Math.min(vw * 0.68, 264) : Math.min(vw * 0.52, 196),
          h: center ? Math.min(vh * 0.36, 248) : Math.min(vh * 0.26, 176),
          square: false,
        };
      }
      if (host.classList.contains('is-slim-fill') || host.classList.contains('is-square')) {
        const side = center
          ? Math.min(vw * 0.64, 248, vh * 0.38)
          : peek
            ? Math.min(vw * 0.4, 148, vh * 0.22)
            : Math.min(vw * 0.48, 168, vh * 0.3);
        return { w: side, h: side, square: true };
      }
      if (host.classList.contains('is-ruler')) {
        if (savaneVitrineIsDesktopVitrine()) {
          return {
            w: center ? Math.min(vw * 0.54, 680) : Math.min(vw * 0.38, 460),
            h: center ? Math.min(vh * 0.22, 200) : Math.min(vh * 0.16, 150),
            square: false,
          };
        }
        return {
          w: center ? Math.min(vw * 0.92, 400) : Math.min(vw * 0.76, 300),
          h: center ? Math.min(vh * 0.34, 228) : Math.min(vh * 0.24, 160),
          square: false,
        };
      }
      if (host.classList.contains('is-slim-bar')) {
        const stageEl = document.getElementById('savane-vitrine-stage');
        if (center && stageEl?.classList.contains('is-flat-carousel') && !savaneVitrineIsDesktopVitrine()) {
          return savaneVitrineMobileStagePieceBox(fmtMeta);
        }
        return {
          w: center ? Math.min(vw * 0.68, 264) : Math.min(vw * 0.52, 196),
          h: center ? Math.min(vh * 0.36, 248) : Math.min(vh * 0.26, 176),
          square: false,
        };
      }
      const stageEl = document.getElementById('savane-vitrine-stage');
      if (center && stageEl?.classList.contains('is-flat-carousel') && !savaneVitrineIsDesktopVitrine()) {
        return savaneVitrineMobileStagePieceBox(fmtMeta, fmtKey);
      }
      return {
        w: center ? Math.min(vw * 0.74, 292) : peek ? Math.min(vw * 0.4, 148) : Math.min(vw * 0.46, 168),
        h: center ? Math.min(vh * 0.44, 340) : peek ? Math.min(vh * 0.22, 148) : Math.min(vh * 0.26, 168),
        square: false,
      };
    }

  /** Área útil de contain num retângulo boxW×boxH com aspecto arW:arH */
    function savaneVitrineContainArea(boxW, boxH, arW, arH) {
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

    function savaneVitrineContainFitPx(boxW, boxH, nw, nh) {
      if (!boxW || !boxH || !nw || !nh) return null;
      let w = boxW;
      let h = (w * nh) / nw;
      if (h > boxH) {
        h = boxH;
        w = (h * nw) / nh;
      }
      return { w: Math.round(w), h: Math.round(h) };
    }

    /** Contain na caixa sem ampliar além dos pixels naturais da imagem (1:1 em CSS px). */
    function savaneVitrineContainFitNoUpscalePx(boxW, boxH, nw, nh) {
      if (!boxW || !boxH || !nw || !nh) return null;
      const scale = Math.min(1, boxW / nw, boxH / nh);
      return {
        w: Math.max(1, Math.round(nw * scale)),
        h: Math.max(1, Math.round(nh * scale)),
      };
    }

    function savaneVitrineContainFitTurnedNoUpscalePx(boxW, boxH, nw, nh) {
      if (!boxW || !boxH || !nw || !nh) return null;
      const scale = Math.min(1, boxW / nh, boxH / nw);
      return {
        preW: Math.max(1, Math.round(nw * scale)),
        preH: Math.max(1, Math.round(nh * scale)),
      };
    }

    function savaneVitrineContainFitTurnedPx(boxW, boxH, nw, nh) {
      if (!boxW || !boxH || !nw || !nh) return null;
      const scale = Math.min(boxW / nh, boxH / nw);
      return {
        preW: Math.max(1, Math.round(nw * scale)),
        preH: Math.max(1, Math.round(nh * scale)),
      };
    }

    function savaneVitrineExhibitMetrics(host) {
      const exhibit =
        host.querySelector('.savane-vitrine-prism-face') ||
        (host.classList.contains('savane-vitrine-film-thumb') ? host : null) ||
        host;
      const rect = exhibit.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || exhibit.clientWidth || 0));
      const h = Math.max(1, Math.round(rect.height || exhibit.clientHeight || 0));
      return { exhibit, w, h };
    }

    function savaneVitrineApplyExhibitFit(img, host, opts) {
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (!nw || !nh) return;
      let bw;
      let bh;
      if (opts?.box) {
        bw = opts.box.w;
        bh = opts.box.h;
      } else {
        const met = savaneVitrineExhibitMetrics(host);
        bw = met.w;
        bh = met.h;
        if (bw < 8 || bh < 8) {
          const box = savaneVitrineThumbBoxForHost(host);
          bw = box.w;
          bh = box.h;
        }
      }
      const forceTurn = opts?.forceTurn;
      const fmtKey =
        host.getAttribute('data-fmt-key') || host.dataset.fmtKey || savaneVitrineFormatoFilter || '';
      let turn = false;
      if (forceTurn === true) turn = true;
      else if (forceTurn === false) turn = false;
      else if (opts?.preferLandscape !== false) {
        turn = savaneVitrineLandscapeTurnForExhibit(fmtKey, nw, nh);
      } else if (savaneVitrinePhotoWantsTurnForFormat(fmtKey, nw, nh)) turn = true;
      else {
        const upright = savaneVitrineContainArea(bw, bh, nw, nh);
        const rotated = savaneVitrineContainArea(bw, bh, nh, nw);
        turn = rotated > upright * 1.008;
      }
      img.classList.toggle('is-ruler-landscape-turn', turn);
      img.classList.add('is-exhibit-fitted');
      img.style.objectFit = 'contain';
      img.style.objectPosition = 'center center';
      img.style.transformOrigin = 'center center';
      const allowUpscale = !!opts?.allowUpscale || !!opts?.box?.feed;
      if (turn) {
        const fit = allowUpscale
          ? savaneVitrineContainFitTurnedPx(bw, bh, nw, nh)
          : savaneVitrineContainFitTurnedNoUpscalePx(bw, bh, nw, nh);
        if (fit) {
          img.style.width = fit.preW + 'px';
          img.style.height = fit.preH + 'px';
          img.style.maxWidth = fit.preW + 'px';
          img.style.maxHeight = fit.preH + 'px';
          img.style.transform = 'rotate(-90deg) translateZ(0)';
        }
      } else {
        const fit = allowUpscale
          ? savaneVitrineContainFitPx(bw, bh, nw, nh)
          : savaneVitrineContainFitNoUpscalePx(bw, bh, nw, nh);
        img.style.width = fit ? fit.w + 'px' : '';
        img.style.height = fit ? fit.h + 'px' : '';
        img.style.maxWidth = fit ? fit.w + 'px' : bw + 'px';
        img.style.maxHeight = fit ? fit.h + 'px' : bh + 'px';
        img.style.transform = '';
      }
      img.removeAttribute('width');
      img.removeAttribute('height');
    }

    function savaneVitrineDockLeanLine(item) {
      if (!item) return '';
      const bits = [];
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      if (fab) bits.push('Ref. ' + fab);
      const fmt = item.filter_fmt || item.formato;
      if (fmt) bits.push(String(fmt).replace(/x/gi, '×'));
      if (item.uso_label) bits.push(String(item.uso_label).trim());
      else if (item.local_uso_label) bits.push(String(item.local_uso_label).trim());
      if (item.textura_codigo && String(item.textura_codigo).toUpperCase() === 'BOLD') bits.push('BOLD');
      if (item.acabamento_label) bits.push(String(item.acabamento_label).trim());
      return bits.join(' · ');
    }

    function savaneVitrineExpandUrlScore(url) {
      return savaneVitrineScoreStageUrl(url);
    }

    function savaneVitrineExpandGalleryEntries(item) {
      const gal = typeof getGaleria === 'function' ? getGaleria(item) : item.imagens || [];
      const out = [];
      const seen = new Set();
      const push = (url, tipo, label) => {
        const u = String(url || '').trim();
        if (!u || seen.has(u)) return;
        seen.add(u);
        out.push({ url: u, tipo: tipo || '', label: label || '' });
      };
      if (Array.isArray(gal)) {
        gal.forEach((im) => {
          if (!im?.url) return;
          const tipo = im.tipo || (savaneVitrineUrlIsAmbiente(im.url) ? 'ambiente' : 'principal');
          push(im.url, tipo, tipo === 'ambiente' ? 'Ambiente' : 'Face');
        });
      }
      const face = savaneVitrineStageImageForItem(item);
      if (face) push(face, 'principal', 'Face');
      out.sort((a, b) => savaneVitrineExpandUrlScore(b.url) - savaneVitrineExpandUrlScore(a.url));
      return out;
    }

    function savaneVitrineNormAmbTokens(str) {
      return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\\u0300-\\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    }

    function savaneVitrineAmbienteUrlRejected(url) {
      const u = String(url || '').toLowerCase();
      if (!u) return true;
      if (u.includes('no-image')) return true;
      if (u.includes('/ambients/1-') && /1-[a-f0-9]{6,}\\.png(?:\\?|$)/i.test(u)) return true;
      return false;
    }

    function savaneVitrineAmbienteNameTokens(item) {
      const raw = savaneVitrineNormAmbTokens(
        item?.catalogo_nome_modelo || item?.descricao || item?.formigres_titulo || '',
      );
      const stop = {
        retificada: 1,
        bold: 1,
        extra: 1,
        acetinado: 1,
        brilhante: 1,
        polida: 1,
        mate: 1,
        externo: 1,
        relevo: 1,
      };
      return raw.split(/\\s+/).filter((w) => w.length >= 4 && !stop[w]);
    }

    function savaneVitrineScoreAmbienteUrl(item, url, im) {
      if (savaneVitrineAmbienteUrlRejected(url)) return -1e9;
      const u = savaneVitrineNormAmbTokens(url).replace(/\\s+/g, '');
      let sc = savaneVitrineUrlIsAmbiente(url) ? 36 : 8;
      const principal = String(item?.imagem_url || '').toLowerCase();
      const hashM = principal.match(/([a-f0-9]{32})_original/);
      if (hashM && u.includes(hashM[1])) sc += 220;
      for (const t of savaneVitrineAmbienteNameTokens(item)) {
        if (u.includes(t)) sc += 110;
        else if (t.startsWith('terrazz') && u.includes('terrazz')) sc += 75;
        else if (t.startsWith('calacatt') && u.includes('calacat')) sc += 75;
      }
      const name = savaneVitrineNormAmbTokens(
        item?.catalogo_nome_modelo || item?.descricao || item?.formigres_titulo || '',
      );
      const conflicts = [
        ['grigio', 'grafite'],
        ['grigio', 'grafito'],
        ['bianco', 'grafite'],
        ['amazon', 'wood'],
        ['amazon', 'taupe'],
        ['travertino', 'anticato'],
        ['travertino', 'vaticano'],
        ['corten', 'oxyde'],
      ];
      for (let i = 0; i < conflicts.length; i += 1) {
        const a = conflicts[i][0];
        const b = conflicts[i][1];
        if (name.includes(a) && u.includes(b)) sc -= 900;
        if (name.includes(b) && u.includes(a)) sc -= 900;
      }
      if (im?.tipo === 'ambiente' || savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, im)) sc += 80;
      sc += savaneVitrineExpandUrlScore(url) * 0.02;
      return sc;
    }

    function savaneVitrineAmbienteUrlForItem(item) {
      const imgs = typeof getGaleria === 'function' ? getGaleria(item) : item?.imagens || [];
      if (!Array.isArray(imgs)) return '';
      let best = '';
      let bestScore = -Infinity;
      for (const im of imgs) {
        if (!im?.url) continue;
        const u = String(im.url).trim();
        const isAmb = savaneVitrineImageIsAmbienteForItem(item, im);
        if (!isAmb) continue;
        const sc = savaneVitrineScoreAmbienteUrl(item, u, im);
        if (sc > bestScore) {
          bestScore = sc;
          best = u;
        }
      }
      if (bestScore < 20) return '';
      return best;
    }

    function savaneVitrineIsSelectableFaceUrl(item, url) {
      const u = String(url || '').trim();
      if (!u) return false;
      const amb = savaneVitrineAmbienteUrlForItem(item);
      if (amb && u === amb) return false;
      if (savaneVitrineImageIsAmbienteForItem(item, u)) return false;
      return true;
    }

    function savaneVitrineFaceUrls(item) {
      const amb = savaneVitrineAmbienteUrlForItem(item);
      return savaneVitrineCollectFaceUrls(item).filter((u) => u && u !== amb);
    }

    function savaneVitrineMoodPrincipalFaceForItem(item) {
      const faces = savaneVitrineFaceUrls(item);
      return savaneVitrineStageImageForItem(item) || faces[0] || '';
    }

    function savaneVitrineRgbHex(r, g, b) {
      const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
      return '#' + h(r) + h(g) + h(b);
    }

    function savaneVitrinePaletteDist(a, b) {
      return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
    }

    function savaneVitrinePickSpreadPaletteColors(lists, limit) {
      const all = lists.flat().filter(Boolean);
      all.sort((a, b) => b.w - a.w);
      const picked = [];
      const tryPick = (minDist) => {
        for (const c of all) {
          if (picked.length >= limit) break;
          if (picked.some((p) => savaneVitrinePaletteDist(p, c) < minDist)) continue;
          picked.push(c);
        }
      };
      tryPick(26);
      if (picked.length < limit) tryPick(16);
      if (picked.length < limit) tryPick(8);
      for (const c of all) {
        if (picked.length >= limit) break;
        if (!picked.includes(c)) picked.push(c);
      }
      return picked.slice(0, limit).map((c) => savaneVitrineRgbHex(c.r, c.g, c.b));
    }

    function savaneVitrineSampleImageElementColors(img) {
      try {
        const w = 48;
        const h = 48;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return [];
        const sw = img.naturalWidth || img.width;
        const sh = img.naturalHeight || img.height;
        const margin = 0.12;
        const sx = sw * margin;
        const sy = sh * margin;
        const sww = sw * (1 - margin * 2);
        const shh = sh * (1 - margin * 2);
        ctx.drawImage(img, sx, sy, sww, shh, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        const bins = new Map();
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          if (min > 238 && max > 245) continue;
          if (max < 14) continue;
          const key = (r >> 3) + ',' + (g >> 3) + ',' + (b >> 3);
          const chroma = max - min;
          const weight = 1 + chroma * 0.85 + (255 - Math.abs((r + g + b) / 3 - 128)) * 0.08;
          const prev = bins.get(key);
          if (prev) prev.w += weight;
          else bins.set(key, { r, g, b, w: weight });
        }
        return [...bins.values()].sort((a, b) => b.w - a.w);
      } catch {
        return [];
      }
    }

    function savaneVitrineLoadImageForPalette(url) {
      const u = String(url || '').trim();
      return new Promise((resolve) => {
        if (!u || u.startsWith('data:')) {
          resolve(null);
          return;
        }
        const finish = (img) => {
          if (!img || !img.naturalWidth) {
            resolve(null);
            return;
          }
          resolve(savaneVitrineSampleImageElementColors(img));
        };
        fetch(u, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
          .then((res) => {
            if (!res.ok) throw new Error('fetch');
            return res.blob();
          })
          .then((blob) => {
            const obj = URL.createObjectURL(blob);
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
              const colors = savaneVitrineSampleImageElementColors(img);
              URL.revokeObjectURL(obj);
              resolve(colors);
            };
            img.onerror = () => {
              URL.revokeObjectURL(obj);
              resolve(null);
            };
            img.src = obj;
          })
          .catch(() => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.referrerPolicy = 'no-referrer';
            img.decoding = 'async';
            img.onload = () => finish(img);
            img.onerror = () => resolve(null);
            img.src = u;
          });
      });
    }

    function savaneVitrineSampleUrlColors(url) {
      return savaneVitrineLoadImageForPalette(url).then((list) => list || []);
    }

    function savaneVitrinePaletteFallbackHexes() {
      return ['#b8956a', '#6f4f3a', '#e8dcc8', '#8a9aa8'];
    }

    function savaneVitrinePaintPaletteSwatches(palette, hexes) {
      if (!palette) return;
      palette.innerHTML = (hexes || [])
        .slice(0, 4)
        .map(
          (hex) =>
            '<button type="button" class="savane-vitrine-palette-swatch" data-expand-delta="1" style="background:' +
            esc(hex) +
            '" title="' +
            esc(hex) +
            ' — toque para +1" aria-label="Adicionar 1 unidade (' +
            esc(hex) +
            ')"></button>',
        )
        .join('');
    }

    function savaneVitrineItemPaletteHexes(item) {
      const baked = item?.vitrine_palette;
      if (Array.isArray(baked) && baked.length >= 2) {
        return baked.filter((h) => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h)).slice(0, 4);
      }
      return [];
    }

    function savaneVitrineMoodPieceAspect(item, fmtMeta) {
      if (!item) return fmtMeta?.aspect || '3 / 4';
      const fmtKey = item.filter_fmt || item.formato || '';
      const sides = savaneVitrineFormatoSidesFromItem(fmtKey);
      if (!sides) return fmtMeta?.aspect || '3 / 4';
      if (fmtMeta?.square || savaneVitrineAspectNearSquare(sides.w, sides.h, 1.04)) {
        return '1 / 1';
      }
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      return major + ' / ' + minor;
    }

    function savaneVitrineMoodIsPlankWide(fmtMeta, fmtRaw) {
      if (fmtMeta && (fmtMeta.slimFill || fmtMeta.slimBar || fmtMeta.ruler)) return true;
      const sides = savaneVitrineFormatoSidesFromItem(fmtRaw);
      if (!sides) return false;
      const major = Math.max(sides.w, sides.h);
      const minor = Math.min(sides.w, sides.h);
      return major / minor >= 1.78;
    }

    function savaneVitrineSyncMoodPieceTurn(pieceSlot, fmtKey) {
      if (!pieceSlot) return;
      const img = pieceSlot.querySelector('img');
      if (!img) return;
      const apply = () => {
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        if (!nw || !nh) return;
        const rect = pieceSlot.getBoundingClientRect();
        const bw = Math.max(8, Math.round(rect.width || pieceSlot.clientWidth || 0));
        const bh = Math.max(8, Math.round(rect.height || pieceSlot.clientHeight || 0));
        const turn = savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, bw, bh);
        pieceSlot.classList.remove('is-turned');
        savaneVitrineApplyExhibitFit(img, pieceSlot, { forceTurn: turn, allowUpscale: true });
      };
      if (img.complete) apply();
      else img.addEventListener('load', apply, { once: true });
    }

    function savaneVitrineSyncMoodFaceThumbFits(board, fmtKey) {
      if (!board || !fmtKey) return;
      board.querySelectorAll('.savane-vitrine-mood-face-thumb').forEach((btn) => {
        const img = btn.querySelector('img');
        if (!img) return;
        const apply = () => {
          const nw = img.naturalWidth;
          const nh = img.naturalHeight;
          if (!nw || !nh) return;
          const rect = btn.getBoundingClientRect();
          const bw = Math.max(8, Math.round(rect.width || btn.clientWidth || 52));
          const bh = Math.max(8, Math.round(rect.height || btn.clientHeight || 52));
          const turn = savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, bw, bh);
          savaneVitrineApplyExhibitFit(img, btn, { forceTurn: turn, allowUpscale: true });
        };
        if (img.complete) apply();
        else img.addEventListener('load', apply, { once: true });
      });
    }

    function savaneVitrineRenderPaletteColors(item) {
      const palette = document.getElementById('savane-vitrine-expand-palette');
      if (!palette || !item) return;
      const baked = savaneVitrineItemPaletteHexes(item);
      if (baked.length >= 2) {
        savaneVitrinePaintPaletteSwatches(palette, baked);
        return;
      }
      const seenUrl = new Set();
      const urls = [];
      const pushUrl = (url) => {
        const u = String(url || '').trim();
        if (!u || seenUrl.has(u)) return;
        seenUrl.add(u);
        urls.push(u);
      };
      pushUrl(savaneVitrineMoodAmbienteUrl || savaneVitrineAmbienteUrlForItem(item));
      Promise.all(urls.map((url) => savaneVitrineSampleUrlColors(url))).then((lists) => {
        let hexes = savaneVitrinePickSpreadPaletteColors(lists, 4);
        const fallbacks = savaneVitrinePaletteFallbackHexes();
        while (hexes.length < 4 && fallbacks[hexes.length]) hexes.push(fallbacks[hexes.length]);
        savaneVitrinePaintPaletteSwatches(palette, hexes);
      });
    }

    function savaneVitrineMoodSyncPieceImg(url) {
      const img = document.querySelector('.savane-vitrine-mood-slot.is-piece[data-slot="piece"] img');
      if (img && url) img.src = url;
      document.querySelectorAll('.savane-vitrine-mood-face-thumb').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.url === url);
      });
    }

    function savaneVitrineArmExpandPanelClickGuard(ms) {
      savaneVitrineExpandPanelClickGuardUntil = Date.now() + (ms || 520);
    }

    function savaneVitrineExpandPanelClickGuarded(e) {
      if (Date.now() >= savaneVitrineExpandPanelClickGuardUntil) return false;
      if (e.target.closest('#savane-vitrine-expand-close')) return false;
      e.preventDefault();
      e.stopPropagation();
      return true;
    }

    function savaneVitrineSetMoodboardVisible(open) {
      savaneVitrineMoodboardOpen = !!open;
      const board = document.getElementById('savane-vitrine-moodboard');
      const stage = document.getElementById('savane-vitrine-expand-stage');
      const palette = document.getElementById('savane-vitrine-expand-palette');
      if (!board) return;
      const hasContent = !!String(board.innerHTML || '').trim();
      if (!hasContent) {
        board.hidden = true;
        stage?.classList.remove('has-moodboard');
        return;
      }
      board.hidden = !savaneVitrineMoodboardOpen;
      stage?.classList.toggle('has-moodboard', savaneVitrineMoodboardOpen);
      document
        .querySelector('.savane-vitrine-expand-panel')
        ?.classList.toggle('is-moodboard-layout', savaneVitrineMoodboardOpen);
      if (savaneVitrineMoodboardOpen) {
        savaneVitrineSyncExpandAsideDom();
        savaneVitrineArmExpandPanelClickGuard();
      }
    }

    function savaneVitrineMoodboardIsVisible() {
      const board = document.getElementById('savane-vitrine-moodboard');
      const root = document.getElementById('savane-vitrine-expand');
      return !!(board && root && !root.hidden && !board.hidden && board.innerHTML.trim());
    }

    function savaneVitrineToggleMoodboardFromKeyboard() {
      const root = document.getElementById('savane-vitrine-expand');
      if (!root) return;
      if (root.hidden || !savaneVitrineExpandItem) {
        const item = savaneVitrineVisible[savaneVitrineFocusIdx];
        if (!item) return;
        savaneVitrineOpenExpand(item, { showMoodboard: true });
        return;
      }
      if (savaneVitrineMoodboardIsVisible()) {
        savaneVitrineCloseExpand();
        return;
      }
      savaneVitrineRevealMoodboardInExpand();
    }

    async function savaneVitrineRevealMoodboardInExpand() {
      const item = savaneVitrineExpandItem;
      if (!item || savaneVitrineExpandOpenBusy) return;
      savaneVitrineExpandOpenBusy = true;
      savaneVitrineMoodboardOpen = true;
      const panel = document.querySelector('.savane-vitrine-expand-panel');
      panel?.classList.add('is-mood-loading');
      panel?.classList.remove('is-mood-revealing');
      savaneVitrineExpandCurtainEngage();
      try {
        await savaneVitrinePreloadMoodEssentialForItem(item, SAVANE_VITRINE_EXPAND_MOOD_OPEN_MS);
        savaneVitrineRenderMoodboard(item);
        await savaneVitrineWaitExpandMoodImgsReady();
        savaneVitrinePreloadMoodUrlsForItem(item, 1800);
        savaneVitrineSetMoodboardVisible(true);
        await savaneVitrineExpandCurtainReveal();
        savaneVitrineArmExpandPanelClickGuard();
      } catch (err) {
        console.error(err);
        savaneVitrineExpandCurtainDisengage();
      } finally {
        savaneVitrineExpandOpenBusy = false;
      }
    }

    function savaneVitrineOpenAmbienteZoom(url) {
      const u = String(url || '').trim();
      const item = savaneVitrineExpandItem;
      if (!u || !item) return;
      if (typeof openGaleria === 'function') {
        const title =
          (typeof itemTitulo === 'function' ? itemTitulo(item) : '') || 'Modelo';
        savaneVitrineMarkLightboxZoom();
        openGaleria([{ url: u, tipo: 'ambiente' }], title + ' — Ambiente', false, '', item);
        return;
      }
      window.open(u, '_blank', 'noopener,noreferrer');
    }

    function savaneVitrineOpenFaceZoom() {
      const item = savaneVitrineExpandItem;
      if (!item || typeof openGaleria !== 'function') return;
      const faceUrls = savaneVitrineFaceUrls(item);
      const fallback = String(savaneVitrineMoodMainUrl || savaneVitrineStageImageForItem(item) || '').trim();
      const urls = faceUrls.length ? faceUrls : fallback ? [fallback] : [];
      if (!urls.length) return;
      const imagens = urls.map((url) => ({ url, tipo: 'principal' }));
      const active = String(savaneVitrineMoodMainUrl || urls[0] || '');
      let startIdx = urls.indexOf(active);
      if (startIdx < 0) startIdx = 0;
      const title = ((typeof itemTitulo === 'function' ? itemTitulo(item) : '') || 'Modelo') + ' — Face';
      savaneVitrineMarkLightboxZoom();
      openGaleria(imagens, title, false, '', item, startIdx);
    }

    const SAVANE_VITRINE_MOOD_FAB_ICON =
      '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';

    function savaneVitrineMarkLightboxZoom() {
      document.getElementById('lightbox')?.classList.add('lb-vitrine-zoom');
    }

    function savaneVitrineClearLightboxZoom() {
      document.getElementById('lightbox')?.classList.remove('lb-vitrine-zoom', 'lb-vitrine-ambiente');
    }

    function savaneVitrinePaintExpandFabricanteLink(item) {
      const el = document.getElementById('savane-vitrine-expand-fabricante');
      if (!el) return;
      const fabUrl =
        item && typeof resolveFabricanteProdutoUrl === 'function'
          ? resolveFabricanteProdutoUrl(item)
          : item
            ? String(item.produto_url || '').trim()
            : '';
      if (fabUrl && /^https?:\\/\\//i.test(fabUrl)) {
        el.href = fabUrl;
        if (!el.innerHTML.trim()) el.innerHTML = SAVANE_VITRINE_MOOD_FAB_ICON;
        el.hidden = false;
      } else {
        el.hidden = true;
        el.removeAttribute('href');
      }
    }

    function savaneVitrineMoodSelectFace(url) {
      if (!url || !savaneVitrineExpandItem) return;
      if (!savaneVitrineIsSelectableFaceUrl(savaneVitrineExpandItem, url)) return;
      savaneVitrineMoodMainUrl = url;
      savaneVitrineExpandActiveUrl = url;
      savaneVitrineMoodSyncPieceImg(url);
      const hero = document.getElementById('savane-vitrine-expand-hero');
      if (hero) hero.src = url;
    }

    function savaneVitrineMoodFaceThumbsHtml(item, fmtKey, fmtMeta, activeUrl) {
      const urls = [];
      const seen = new Set();
      savaneVitrineFaceUrls(item).forEach((raw) => {
        if (!savaneVitrineIsSelectableFaceUrl(item, raw)) return;
        const u = String(raw || '').trim();
        if (!u || seen.has(u)) return;
        seen.add(u);
        urls.push(u);
      });
      if (urls.length <= 1) return '';
      const plankWide = savaneVitrineMoodIsPlankWide(fmtMeta, fmtKey);
      const aspectStyle =
        plankWide && fmtMeta?.aspect
          ? ' style="--mood-thumb-aspect:' + fmtMeta.aspect + '"'
          : '';
      const active = String(activeUrl || '').trim();
      let html =
        '<div class="savane-vitrine-mood-faces" role="list" aria-label="Miniaturas das faces">';
      urls.forEach((url) => {
        const isOn = url === active ? ' is-active' : '';
        const plankCls = plankWide ? ' is-plank-thumb' : '';
        html +=
          '<button type="button" class="savane-vitrine-mood-face-thumb' +
          isOn +
          plankCls +
          '"' +
          aspectStyle +
          ' data-url="' +
          esc(url) +
          '" role="listitem" aria-label="Selecionar face"><img src="' +
          esc(url) +
          '" alt="" loading="lazy" decoding="async" /></button>';
      });
      html += '</div>';
      return html;
    }

    function savaneVitrineRenderMoodboard(item) {
      const board = document.getElementById('savane-vitrine-moodboard');
      const stage = document.getElementById('savane-vitrine-expand-stage');
      const palette = document.getElementById('savane-vitrine-expand-palette');
      if (!board || !item) return;
      const faceUrls = savaneVitrineFaceUrls(item);
      const principalFace = savaneVitrineMoodPrincipalFaceForItem(item);
      const main =
        savaneVitrineMoodMainUrl ||
        principalFace ||
        savaneVitrineStageImageForItem(item) ||
        faceUrls[0] ||
        '';
      const ambiente = savaneVitrineMoodAmbienteUrl || savaneVitrineAmbienteUrlForItem(item) || '';
      savaneVitrineMoodMainUrl = main;
      savaneVitrineMoodAmbienteUrl = ambiente;
      savaneVitrineMoodPrincipalFaceUrl = principalFace || main;
      savaneVitrineMoodTextureUrl = savaneVitrineMoodPrincipalFaceUrl;
      const texture = savaneVitrineMoodTextureUrl;
      if (!main) {
        board.hidden = true;
        board.innerHTML = '';
        stage?.classList.remove('has-moodboard');
        savaneVitrineMoodboardOpen = false;
        if (palette) palette.innerHTML = '';
        return;
      }
      const fmtKey = item.filter_fmt || item.formato || '';
      const fmtMeta = fmtKey ? savaneVitrineFormatAspectMeta(fmtKey) : null;
      const aspect = savaneVitrineMoodPieceAspect(item, fmtMeta);
      const plankWide = savaneVitrineMoodIsPlankWide(fmtMeta, fmtKey);
      board.innerHTML =
        '<div class="savane-vitrine-mood-grid' +
        (plankWide ? ' is-plank-wide' : '') +
        '" style="--mood-fmt-aspect:' +
        aspect +
        '">' +
        '<button type="button" class="savane-vitrine-mood-slot is-piece" data-slot="piece" aria-label="Abrir galeria de faces">' +
        '<img src="' +
        esc(main) +
        '" alt="" loading="eager" decoding="async" fetchpriority="high" /></button>' +
        (ambiente
          ? '<button type="button" class="savane-vitrine-mood-slot is-ambiente" data-slot="ambiente" data-ambiente-url="' +
            esc(ambiente) +
            '" aria-label="Ver foto de ambiente ampliada"><img src="' +
            esc(ambiente) +
            '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></button>'
          : '<div class="savane-vitrine-mood-slot is-ambiente is-empty" aria-hidden="true"></div>') +
        '<div class="savane-vitrine-mood-slot is-texture" data-slot="texture" aria-hidden="true"><img src="' +
        esc(texture) +
        '" alt="" loading="lazy" decoding="async" /></div>' +
        savaneVitrineMoodFaceThumbsHtml(item, fmtKey, fmtMeta, main) +
        '</div>';
      savaneVitrineSyncMoodPieceTurn(board.querySelector('.savane-vitrine-mood-slot.is-piece'), fmtKey);
      savaneVitrineSyncMoodFaceThumbFits(board, fmtKey);
      savaneVitrineMoodSyncPieceImg(main);
      savaneVitrineRenderPaletteColors(item);
      savaneVitrineSetMoodboardVisible(savaneVitrineMoodboardOpen);
    }

    function savaneVitrineExpandSetHero(url) {
      const hero = document.getElementById('savane-vitrine-expand-hero');
      if (!hero || !url) return;
      savaneVitrineExpandActiveUrl = url;
      hero.src = url;
      document.querySelectorAll('.savane-vitrine-expand-orbit-btn').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.url === url);
      });
    }

    function savaneVitrineRefreshExpandPanel(item) {
      if (!item) return;
      const cod = item.codigo_tintao;
      const qty = typeof getQty === 'function' ? getQty(cod) : 0;
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const badges = typeof renderCatalogCardBadgeRow === 'function' ? renderCatalogCardBadgeRow(item) : '';
      document.getElementById('savane-vitrine-expand-title').textContent = titulo;
      const asideModel = document.getElementById('savane-vitrine-expand-aside-model');
      if (asideModel) {
        asideModel.textContent = titulo;
        asideModel.hidden = !titulo;
      }
      savaneVitrinePaintExpandFabricanteLink(item);
      const subEl = document.getElementById('savane-vitrine-expand-sub');
      if (subEl) {
        const showSubRef = fab && !badges;
        subEl.textContent = showSubRef ? 'Ref. ' + fab : '';
        subEl.hidden = !showSubRef;
      }
      const badgesEl = document.getElementById('savane-vitrine-expand-badges');
      if (badgesEl) badgesEl.innerHTML = badges || '';
      savaneVitrineSyncLikeBtn(document.getElementById('savane-vitrine-expand-like'), cod);
      const descEl = document.getElementById('savane-vitrine-expand-desc');
      const moodAside = savaneVitrineMoodboardOpen || savaneVitrineMoodboardIsVisible();
      if (descEl) {
        if (moodAside) {
          descEl.textContent = '';
          descEl.hidden = true;
        } else {
          descEl.hidden = false;
          const descBits = [];
          if (item.acabamento_label) descBits.push(String(item.acabamento_label).trim());
          if (item.textura_label && item.textura_label !== item.acabamento_label) {
            descBits.push(String(item.textura_label).trim());
          }
          descEl.textContent = descBits.join(' · ');
        }
      }
      savaneVitrineSyncExpandAsideDom();
      const leanEl = document.getElementById('savane-vitrine-expand-lean-line');
      if (leanEl) {
        if (badges) {
          leanEl.textContent = fab ? 'Ref. ' + fab : '';
          leanEl.hidden = !fab;
        } else {
          leanEl.hidden = false;
          leanEl.textContent =
            typeof savaneVitrineDockLeanLine === 'function' ? savaneVitrineDockLeanLine(item) : '';
        }
      }
      const precoEl = document.getElementById('savane-vitrine-expand-preco');
      if (precoEl) {
        precoEl.innerHTML = typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—';
      }
      const qtyEl = document.getElementById('savane-vitrine-expand-qty');
      if (qtyEl) {
        qtyEl.value = qty || '';
        qtyEl.dataset.cod = String(cod);
        if (typeof QTY_LABEL !== 'undefined') qtyEl.setAttribute('aria-label', QTY_LABEL);
      }
      const sub = qty && typeof itemSubtotal === 'function' ? itemSubtotal(item, qty) : null;
      const totalEl = document.getElementById('savane-vitrine-expand-total');
      if (totalEl) totalEl.textContent = sub != null ? fmtMoney(sub) : '—';
      const fd = typeof fmtDecimal === 'function' ? fmtDecimal : (n) => String(n);
      const qn = Number(qty) || 0;
      const m2tot = qn && typeof itemM2Total === 'function' ? itemM2Total(item, qn) : null;
      const cxTot = qn && typeof itemCaixasTotal === 'function' ? itemCaixasTotal(item, qn) : null;
      const pesoTot = qn && typeof itemPesoTotal === 'function' ? itemPesoTotal(item, qn) : null;
      const setVital = (id, text, isZero) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = text;
        el.classList.toggle('is-zero', !!isZero);
      };
      setVital('savane-vitrine-expand-m2', m2tot != null ? fd(m2tot) : '0', !qn || m2tot == null);
      setVital('savane-vitrine-expand-cx', cxTot != null ? fd(cxTot, 0) : '0', !qn || !cxTot);
      const kgTxt =
        pesoTot != null
          ? typeof fmtKg === 'function'
            ? fmtKg(pesoTot)
            : fd(pesoTot, 1)
          : '0';
      setVital('savane-vitrine-expand-kg', kgTxt, !qn || pesoTot == null);
      const packBody = document.getElementById('savane-vitrine-expand-pack-body');
      if (packBody && !packBody.hidden) packBody.innerHTML = savaneVitrinePackBodyHtml(item, qty);
    }

    function savaneVitrineCloseExpand() {
      const el = document.getElementById('savane-vitrine-expand');
      if (!el) return;
      el.hidden = true;
      document.documentElement.classList.remove('savane-vitrine-expand-open');
      savaneVitrineExpandItem = null;
      savaneVitrineExpandActiveUrl = '';
      savaneVitrineMoodMainUrl = '';
      savaneVitrineMoodAmbienteUrl = '';
      savaneVitrineMoodTextureUrl = '';
      savaneVitrineMoodPrincipalFaceUrl = '';
      savaneVitrineMoodboardOpen = false;
      savaneVitrineExpandPanelClickGuardUntil = 0;
      document.getElementById('savane-vitrine-expand-stage')?.classList.remove('has-moodboard');
      document.querySelector('.savane-vitrine-expand-panel')?.classList.remove('is-moodboard-layout');
      savaneVitrineExpandCurtainDisengage();
      savaneVitrineExpandOpenBusy = false;
    }

    async function savaneVitrineOpenExpand(item, opts) {
      if (!item || savaneVitrineUiMode === 'classic') return;
      if (savaneVitrineExpandOpenBusy) return;
      savaneVitrineBindExpandOnce();
      const root = document.getElementById('savane-vitrine-expand');
      const panel = root?.querySelector('.savane-vitrine-expand-panel');
      if (!root || !panel) return;
      const showMoodboard = !!(opts && opts.showMoodboard);
      savaneVitrineExpandOpenBusy = true;
      savaneVitrineExpandItem = item;
      savaneVitrineMoodboardOpen = showMoodboard;
      savaneVitrineMoodMainUrl = '';
      savaneVitrineMoodAmbienteUrl = '';
      savaneVitrineMoodTextureUrl = '';
      savaneVitrineMoodPrincipalFaceUrl = '';
      const orbit = document.getElementById('savane-vitrine-expand-orbit');
      if (orbit) {
        orbit.hidden = true;
        orbit.innerHTML = '';
      }
      root.hidden = false;
      document.documentElement.classList.add('savane-vitrine-expand-open');
      panel.classList.add('is-mood-loading');
      panel.classList.remove('is-mood-revealing');
      savaneVitrineExpandCurtainEngage();
      try {
        await savaneVitrinePreloadMoodEssentialForItem(item, SAVANE_VITRINE_EXPAND_MOOD_OPEN_MS);
        savaneVitrineRenderMoodboard(item);
        savaneVitrineExpandSetHero(savaneVitrineMoodMainUrl || savaneVitrineStageImageForItem(item));
        savaneVitrineRefreshExpandPanel(item);
        await savaneVitrineWaitExpandMoodImgsReady();
        savaneVitrinePreloadMoodUrlsForItem(item, 1800);
        savaneVitrineSetMoodboardVisible(showMoodboard);
        await savaneVitrineExpandCurtainReveal();
        savaneVitrineArmExpandPanelClickGuard();
        savaneVitrineRenderFormatRail();
        document.getElementById('savane-vitrine-expand-close')?.focus({ preventScroll: true });
      } catch (err) {
        console.error(err);
        savaneVitrineExpandCurtainDisengage();
      } finally {
        savaneVitrineExpandOpenBusy = false;
      }
    }

    function savaneVitrineBindExpandOnce() {
      if (savaneVitrineExpandBound) return;
      savaneVitrineExpandBound = true;
      const root = document.getElementById('savane-vitrine-expand');
      if (!root) return;
      const panel = root.querySelector('.savane-vitrine-expand-panel');
      const applyExpandQty = (cod, v) => {
        if (typeof setQty === 'function') setQty(cod, v);
        savaneVitrineRefreshExpandPanel(savaneVitrineExpandItem);
        savaneVitrineRenderDock();
        if (typeof updatePedidoBadge === 'function') updatePedidoBadge();
      };
      const handleExpandPanelClick = (e) => {
        if (savaneVitrineExpandPanelClickGuarded(e)) return;
        const likeBtn = e.target.closest('.savane-like-btn');
        if (likeBtn && typeof toggleLike === 'function') {
          e.preventDefault();
          const cod =
            likeBtn.dataset.cod ||
            savaneVitrineExpandItem?.codigo_tintao ||
            document.getElementById('savane-vitrine-expand-qty')?.dataset?.cod;
          if (cod) toggleLike(cod);
          savaneVitrineSyncLikeBtn(likeBtn, cod);
          return;
        }
        if (e.target.closest('#savane-vitrine-expand-close')) {
          savaneVitrineCloseExpand();
          return;
        }
        if (e.target.closest('.savane-vitrine-expand-fabricante-link')) return;
        const pieceSlot = e.target.closest('.savane-vitrine-mood-slot.is-piece[data-slot="piece"]');
        if (pieceSlot) {
          e.preventDefault();
          savaneVitrineOpenFaceZoom();
          return;
        }
        const ambSlot = e.target.closest('.savane-vitrine-mood-slot.is-ambiente[data-ambiente-url]');
        if (ambSlot?.dataset.ambienteUrl) {
          e.preventDefault();
          savaneVitrineOpenAmbienteZoom(ambSlot.dataset.ambienteUrl);
          return;
        }
        const faceThumb = e.target.closest('.savane-vitrine-mood-face-thumb[data-url]');
        if (faceThumb?.dataset.url) {
          e.preventDefault();
          savaneVitrineMoodSelectFace(faceThumb.dataset.url);
          return;
        }
        const step = e.target.closest('[data-expand-delta]');
        if (!step) return;
        const input = document.getElementById('savane-vitrine-expand-qty');
        const cod =
          input?.dataset?.cod ||
          (savaneVitrineExpandItem?.codigo_tintao != null
            ? String(savaneVitrineExpandItem.codigo_tintao)
            : '');
        if (!cod) return;
        const cur = Number(input?.value) || (typeof getQty === 'function' ? getQty(cod) : 0);
        const d = Number(step.dataset.expandDelta);
        if (!Number.isFinite(d)) return;
        applyExpandQty(cod, Math.max(0, cur + d));
      };
      panel?.addEventListener('click', handleExpandPanelClick);
      panel?.addEventListener(
        'pointerup',
        (e) => {
          if (savaneVitrineExpandPanelClickGuarded(e)) return;
        },
        true,
      );
      root.addEventListener('click', (e) => {
        if (savaneVitrineExpandPanelClickGuarded(e)) return;
        if (e.target === root) savaneVitrineCloseExpand();
      });
      root.addEventListener('change', (e) => {
        if (e.target.id !== 'savane-vitrine-expand-qty') return;
        const cod = e.target.dataset.cod;
        if (cod) applyExpandQty(cod, Number(e.target.value));
      });
      document.getElementById('savane-vitrine-expand-pack')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!savaneVitrineExpandItem) return;
        const qty =
          typeof getQty === 'function' ? getQty(savaneVitrineExpandItem.codigo_tintao) : 0;
        const sheet = document.getElementById('savane-vitrine-pack-sheet');
        if (sheet && !sheet.hidden) {
          savaneVitrineClosePackSheet();
          return;
        }
        savaneVitrineOpenPackSheet(savaneVitrineExpandItem, qty);
        document.getElementById('savane-vitrine-expand-pack')?.setAttribute('aria-expanded', 'true');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const lb = document.getElementById('lightbox');
        if (lb?.classList.contains('open')) return;
        const el = document.getElementById('savane-vitrine-expand');
        if (!el || el.hidden) return;
        e.preventDefault();
        savaneVitrineCloseExpand();
      });
    }

    function savaneVitrineTryOpenExpandFromCenterTap(target, dx, dy) {
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return false;
      if (!target?.closest?.('.savane-vitrine-slide.is-center')) return false;
      const stage = document.getElementById('savane-vitrine-stage');
      if (stage?.classList.contains('is-format-plate-drag')) return false;
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      if (!item) return false;
      savaneVitrineOpenExpand(item, { showMoodboard: true });
      return true;
    }

    function savaneVitrineRefreshExhibitImgs() {
      document
        .querySelectorAll(
          '.savane-vitrine-slide-inner img.is-exhibit-fitted, .savane-vitrine-format-roll-piece-inner img.is-exhibit-fitted, .savane-vitrine-film-thumb img.is-exhibit-fitted, .savane-vitrine-grid-card-thumb img.is-exhibit-fitted',
        )
        .forEach((img) => savaneVitrineApplyThumbWindow(img));
    }

    function savaneVitrineApplyGridThumb(img) {
      const host = img.closest('.savane-vitrine-grid-card-thumb');
      const frame = img.closest('.savane-vitrine-grid-photo-frame');
      if (!host || !frame || !img.naturalWidth || !img.naturalHeight) return;
      const fmtKey = host.dataset.fmtKey || '';
      const fmtMeta = fmtKey ? savaneVitrineFormatAspectMeta(fmtKey) : null;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      const box = savaneVitrineGridThumbBox(host);
      const squareSlot = !!(fmtMeta?.square || box.square);
      let turn = savaneVitrineGridChooseTurn(fmtKey, nw, nh);
      if (squareSlot) {
        const scale0 = Math.min(box.w / nw, box.h / nh);
        const scale90 = Math.min(box.w / nh, box.h / nw);
        turn = scale90 > scale0 * 1.008;
      }
      const card = host.closest('.savane-vitrine-grid-card');
      card?.classList.remove('is-grid-wide', 'is-grid-span-2');
      host.style.removeProperty('--grid-photo-aspect');
      host.style.removeProperty('--grid-slot-aspect');
      savaneVitrineApplyExhibitFit(img, frame, {
        forceTurn: turn,
        box,
        preferLandscape: !squareSlot,
        allowUpscale: false,
      });
      host.classList.add('is-thumb-window-lit');
    }

    function savaneVitrineApplyMobileBareStage(img, host) {
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (!nw || !nh || !host) return;
      const fmtKey =
        host.getAttribute('data-fmt-key') || host.dataset.fmtKey || savaneVitrineFormatoFilter || '';
      const meta = savaneVitrineFormatAspectMeta(fmtKey);
      const box = savaneVitrineMobileStagePieceBox(meta, fmtKey);
      host.classList.add('is-mobile-bare-stage');
      host.style.setProperty('--vitrine-fmt-aspect', 'auto');
      host.style.aspectRatio = 'auto';
      host.style.overflow = 'hidden';
      host.style.background = 'transparent';
      host.style.boxShadow = 'none';
      host.style.borderRadius = '0';
      host.style.setProperty('--vitrine-bare-w', box.w + 'px');
      host.style.setProperty('--vitrine-bare-h', box.h + 'px');
      host.style.width = box.w + 'px';
      host.style.height = box.h + 'px';
      host.style.maxWidth = box.w + 'px';
      host.style.maxHeight = box.h + 'px';
      const prism = host.querySelector('.savane-vitrine-prism');
      const face = host.querySelector('.savane-vitrine-prism-face');
      if (prism) {
        prism.style.width = '100%';
        prism.style.height = '100%';
      }
      if (face) {
        face.style.background = 'transparent';
        face.style.overflow = 'hidden';
        face.style.borderRadius = '0';
        face.style.width = '100%';
        face.style.height = '100%';
      }
      const exhibit = face || host;
      let turn = false;
      if (meta?.ruler) {
        turn = savaneVitrineRulerLandscapeTurn(nw, nh, box.w, box.h);
      } else {
        turn = savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, box.w, box.h);
      }
      savaneVitrineApplyExhibitFit(img, exhibit, {
        forceTurn: turn,
        preferLandscape: !meta?.square,
        box,
        allowUpscale: true,
      });
    }

    function savaneVitrineApplyThumbWindow(img) {
      const gridHost = img.closest('.savane-vitrine-grid-card-thumb');
      if (gridHost) {
        savaneVitrineApplyGridThumb(img);
        return;
      }
      const host = img.closest(
        '.savane-vitrine-slide-inner, .savane-vitrine-format-roll-piece-inner, .savane-vitrine-film-thumb, .savane-vitrine-mood-face-thumb',
      );
      if (!host || !img.naturalWidth || !img.naturalHeight) return;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      const fmtKey =
        host.getAttribute('data-fmt-key') ||
        host.dataset.fmtKey ||
        savaneVitrineFormatoFilter ||
        '';
      const stageEl = document.getElementById('savane-vitrine-stage');
      const centerSlide = host.closest('.savane-vitrine-slide.is-center');
      const onCarouselSlide =
        stageEl?.classList.contains('is-flat-carousel') && host.closest('.savane-vitrine-slide');
      const onFilmThumb = host.classList.contains('savane-vitrine-film-thumb');
      const onMoodFaceThumb = host.classList.contains('savane-vitrine-mood-face-thumb');
      const mobileBareStage =
        !savaneVitrineIsDesktopVitrine() &&
        !!centerSlide &&
        !onFilmThumb &&
        !onMoodFaceThumb &&
        !!host.closest('.savane-vitrine-slide');
      if (mobileBareStage) {
        savaneVitrineApplyMobileBareStage(img, host);
        host.classList.add('is-thumb-window-lit');
        return;
      }
      if (onMoodFaceThumb) {
        const rect = host.getBoundingClientRect();
        const bw = Math.max(8, Math.round(rect.width || host.clientWidth || 52));
        const bh = Math.max(8, Math.round(rect.height || host.clientHeight || 52));
        const turn = savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, bw, bh);
        savaneVitrineApplyExhibitFit(img, host, { forceTurn: turn, allowUpscale: true });
        host.classList.add('is-thumb-window-lit');
        return;
      }
      if (onFilmThumb) {
        const metaFmt = savaneVitrineFormatAspectMeta(fmtKey);
        const plankFilm = savaneVitrineMoodIsPlankWide(metaFmt, fmtKey);
        if (!metaFmt.ruler) {
          const thumbAr = plankFilm ? savaneVitrineMoodPieceAspect({ formato: fmtKey }, metaFmt) : '1 / 1';
          host.style.setProperty('--vitrine-thumb-aspect', thumbAr);
          if (!plankFilm) {
            host.style.width =
              'var(--vitrine-film-thumb-h, ' + (metaFmt.square ? '44' : '48') + 'px)';
            host.style.maxWidth = host.style.width;
          } else {
            host.style.width = 'auto';
            host.style.maxWidth = 'min(42vw, 168px)';
          }
        }
        const met = savaneVitrineExhibitMetrics(host);
        const turn = savaneVitrineExhibitTurnForBox(fmtKey, nw, nh, met.w, met.h);
        savaneVitrineApplyExhibitFit(img, host, { forceTurn: turn, allowUpscale: true });
        host.classList.add('is-thumb-window-lit');
        return;
      }
      const rulerHost =
        host.classList.contains('is-ruler') || host.classList.contains('is-ruler-fmt');
      if (rulerHost) {
        const meta = savaneVitrineFormatAspectMeta(fmtKey);
        if (!onFilmThumb) host.style.setProperty('--vitrine-fmt-aspect', meta.aspect);
        const upright = savaneVitrineContainArea(1, 1, nw, nh);
        const rotated = savaneVitrineContainArea(1, 1, nh, nw);
        const exhibitBox = savaneVitrineThumbBoxForHost(host);
        const preferTurn = savaneVitrineRulerLandscapeTurn(
          nw,
          nh,
          exhibitBox.w,
          exhibitBox.h,
        );
        savaneVitrineApplyExhibitFit(img, host, { forceTurn: preferTurn });
        host.classList.add('is-thumb-window-lit');
        return;
      }
      const box = savaneVitrineThumbBoxForHost(host);
      const forceSquare = box.square || host.classList.contains('is-square');
      let turn = false;
      let aspect = nw + ' / ' + nh;
      if (forceSquare) {
        const scale0 = Math.min(box.w / nw, box.h / nh);
        const scale90 = Math.min(box.w / nh, box.h / nw);
        turn = scale90 > scale0 * 1.008;
        aspect = '1 / 1';
      } else {
        turn = savaneVitrineLandscapeTurnForExhibit(fmtKey, nw, nh);
        if (turn) aspect = nh + ' / ' + nw;
      }
      if (onCarouselSlide && !host.classList.contains('is-ruler')) {
        const metaFmt = savaneVitrineFormatAspectMeta(fmtKey);
        host.style.setProperty('--vitrine-fmt-aspect', metaFmt.aspect);
        if (host.classList.contains('is-slim-fill') || host.classList.contains('is-square')) {
          savaneVitrineApplyExhibitFit(img, host, { forceTurn: turn });
        } else {
          savaneVitrineApplyExhibitFit(img, host, { forceTurn: turn });
        }
      } else {
        host.style.setProperty('--vitrine-fmt-aspect', aspect);
        savaneVitrineApplyExhibitFit(img, host, { forceTurn: turn });
      }
      host.classList.add('is-thumb-window-lit');
    }

    function savaneVitrineBindThumbWindowImgs(root) {
      if (!root) return;
      root
        .querySelectorAll(
          '.savane-vitrine-slide-inner img, .savane-vitrine-format-roll-piece-inner img, .savane-vitrine-film-thumb img, .savane-vitrine-mood-face-thumb img, .savane-vitrine-grid-card-thumb img',
        )
        .forEach((img) => {
        const apply = () => savaneVitrineApplyThumbWindow(img);
        if (img.dataset.thumbWindowBound === '1') {
          if (img.complete) apply();
          return;
        }
        img.dataset.thumbWindowBound = '1';
        if (img.complete) apply();
        else img.addEventListener('load', apply, { once: true });
      });
    }

    function savaneVitrineInnerFrameAttrsForFmt(fmtRaw) {
      const meta = savaneVitrineFormatAspectMeta(fmtRaw);
      const rulerCls = meta.ruler ? ' is-ruler' : '';
      const squareCls = meta.square ? ' is-square' : '';
      const slimFillCls = meta.slimFill ? ' is-slim-fill' : '';
      const slimBarCls = meta.slimBar ? ' is-slim-bar' : '';
      const style = '--vitrine-fmt-aspect:' + meta.aspect + ';';
      return { rulerCls, squareCls, slimFillCls, slimBarCls, style };
    }

    function savaneVitrineInnerFrameAttrs() {
      return savaneVitrineInnerFrameAttrsForFmt(savaneVitrineFormatoFilter);
    }

    function savaneVitrineRepresentativeForFormat(fmt) {
      for (const item of CATALOGO.itens) {
        const id = item.filter_fmt || item.formato || '';
        if (id !== fmt) continue;
        if (!savaneVitrineItemFacetOk(item)) continue;
        return item;
      }
      return null;
    }


    function savaneVitrineCarouselStyleAtAbs(abs) {
      const a = Math.min(2.35, Math.max(0, abs));
      const i0 = Math.floor(a);
      const t = a - i0;
      const k0 = savaneVitrineCarouselShell(i0);
      const k1 = savaneVitrineCarouselShell(Math.min(2, i0 + 1));
      return {
        sc: savaneVitrineLerp(k0.sc, k1.sc, t),
        op: savaneVitrineLerp(k0.op, k1.op, t),
        z: Math.round(savaneVitrineLerp(k0.z, k1.z, t)),
      };
    }

    function savaneVitrineSlideStyleAtPos(pos, dragFollow) {
      const abs = Math.min(Math.abs(pos), 2.35);
      const shell = savaneVitrineCarouselStyleAtAbs(abs);
      const stride = savaneVitrineCarouselStridePx();
      return { sc: shell.sc, op: shell.op, z: shell.z, tx: pos * stride };
    }

    function savaneVitrineSlideTransformAtPos(pos, dragFollow) {
      const st = savaneVitrineSlideStyleAtPos(pos, dragFollow);
      return 'translate(-50%, -50%) translateX(' + st.tx + 'px) scale(' + st.sc + ')';
    }

    function savaneVitrinePaintSlideAtPos(btn, pos, dragFollow) {
      const st = savaneVitrineSlideStyleAtPos(pos, dragFollow);
      btn.style.transform = savaneVitrineSlideTransformAtPos(pos, dragFollow);
      btn.style.opacity = String(st.op);
      btn.style.zIndex = String(st.z);
      const prism = btn.querySelector('.savane-vitrine-prism');
      if (prism) prism.style.transform = 'rotateY(0deg)';
      const nearCenter = Math.abs(pos) < 0.28;
      const peekMax = savaneVitrineIsDesktopVitrine() ? 2.6 : 1.35;
      const isPeek = Math.abs(pos) >= 0.62 && Math.abs(pos) <= peekMax;
      btn.classList.toggle('is-center', nearCenter);
      btn.classList.toggle('is-peek', isPeek);
      btn.classList.toggle('is-peek-prev', isPeek && pos < 0);
      btn.classList.toggle('is-peek-next', isPeek && pos > 0);
      if (nearCenter) {
        btn.style.filter = savaneVitrineFocusIsRuler()
          ? 'none'
          : 'drop-shadow(0 18px 26px rgba(0, 0, 0, 0.11))';
      } else {
        const dimMul = savaneVitrineIsDesktopVitrine() ? 0.38 : 0.55;
        const dim = Math.min(1, Math.abs(pos) * dimMul);
        btn.style.filter =
          'saturate(' + (1 - dim * 0.28) + ') brightness(' + (1 - dim * 0.18) + ')';
      }
    }

    function savaneVitrineSlideOpacityAtPos(pos) {
      return String(savaneVitrineSlideStyleAtPos(pos).op);
    }

    function savaneVitrineSlideZIndexAtPos(pos) {
      return String(savaneVitrineSlideStyleAtPos(pos).z);
    }

    function savaneVitrineHorizontalStepsFromFrac(frac) {
      if (frac <= -SAVANE_VITRINE_H_COMMIT) return 1;
      if (frac >= SAVANE_VITRINE_H_COMMIT) return -1;
      return 0;
    }

    function savaneVitrineLeadFocusIdxFromFrac(frac) {
      const n = savaneVitrineVisible.length;
      if (!n) return 0;
      if (frac <= -0.32) return savaneVitrineLoopEnabled() ? savaneVitrineWrapIdx(savaneVitrineFocusIdx + 1) : Math.min(n - 1, savaneVitrineFocusIdx + 1);
      if (frac >= 0.32) return savaneVitrineLoopEnabled() ? savaneVitrineWrapIdx(savaneVitrineFocusIdx - 1) : Math.max(0, savaneVitrineFocusIdx - 1);
      return savaneVitrineFocusIdx;
    }

    function savaneVitrineFracFromDragDx(dx) {
      return savaneVitrineClampHorizontalDragFrac(dx / SAVANE_VITRINE_H_STRIDE);
    }

    function savaneVitrineClampFormatDragFrac(frac) {
      const rubber = SAVANE_VITRINE_FORMAT_RUBBER;
      const cap = SAVANE_VITRINE_FORMAT_DRAG_MAX;
      if (frac > cap) frac = cap + rubber * Math.tanh((frac - cap) / rubber);
      if (frac < -cap) frac = -cap + rubber * Math.tanh((frac + cap) / rubber);
      const keys = savaneVitrineLastFormatoKeys;
      const idx = keys.indexOf(savaneVitrineFormatoFilter);
      const baseIdx = idx < 0 ? 0 : idx;
      const maxForward = Math.max(0, keys.length - 1 - baseIdx);
      const maxBack = baseIdx;
      const edgeRubber = rubber * 1.35;
      if (frac > maxForward + edgeRubber) {
        frac = maxForward + edgeRubber * Math.tanh((frac - maxForward) / edgeRubber);
      }
      if (frac < -maxBack - edgeRubber) {
        frac = -maxBack + edgeRubber * Math.tanh((frac + maxBack) / edgeRubber);
      }
      return frac;
    }

    function savaneVitrineClampHorizontalDragFrac(frac) {
      const rubber = 0.2;
      const cap = SAVANE_VITRINE_H_DRAG_MAX;
      if (frac > cap) frac = cap + rubber * Math.tanh((frac - cap) / rubber);
      if (frac < -cap) frac = -cap + rubber * Math.tanh((frac + cap) / rubber);
      if (savaneVitrineLoopEnabled()) return frac;
      const max = Math.max(0, savaneVitrineVisible.length - 1);
      const maxForward = max - savaneVitrineFocusIdx;
      const maxBack = savaneVitrineFocusIdx;
      if (frac < -(maxForward + rubber)) {
        frac = -maxForward + rubber * Math.tanh((frac + maxForward) / rubber);
      }
      if (frac > maxBack + rubber) {
        frac = maxBack + rubber * Math.tanh((frac - maxBack) / rubber);
      }
      return frac;
    }

    function savaneVitrineSyncDockLead(frac) {
      const lead = savaneVitrineLeadFocusIdxFromFrac(frac);
      if (lead === savaneVitrineDockPaintIdx) return;
      savaneVitrineDockPaintIdx = lead;
      savaneVitrineRenderDock(lead);
    }

    function savaneVitrineSyncFilmstripLead(frac) {
      const lead = savaneVitrineLeadFocusIdxFromFrac(frac);
      if (lead === savaneVitrineFilmstripPaintIdx) return;
      savaneVitrineFilmstripPaintIdx = lead;
      const strip = document.getElementById('savane-vitrine-filmstrip');
      if (!strip) return;
      let activeEl = null;
      strip.querySelectorAll('.savane-vitrine-film-thumb').forEach((el) => {
        const idx = Number(el.dataset.idx);
        const active = idx === lead;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active) activeEl = el;
      });
      if (activeEl) {
        const smooth = !(savaneVitrineDrag.active && savaneVitrineDrag.mode === 'h');
        savaneVitrineFilmstripScrollThumbIntoView(activeEl, smooth);
      }
    }

    function savaneVitrinePaintHorizontalFrac(frac, updateCounter, dragFollow) {
      const track = document.getElementById('savane-vitrine-track');
      if (!track) return;
      const follow = dragFollow !== false && savaneVitrineDrag.active && savaneVitrineDrag.mode === 'h';
      track.querySelectorAll('.savane-vitrine-slide').forEach((btn) => {
        const off = Number(btn.dataset.off);
        if (!Number.isFinite(off)) return;
        savaneVitrinePaintSlideAtPos(btn, off + frac, follow);
      });
      const ctr = document.getElementById('savane-vitrine-counter');
      if (ctr && savaneVitrineVisible.length && updateCounter !== false) {
        const leadIdx = savaneVitrineLeadFocusIdxFromFrac(frac);
        ctr.textContent =
          savaneVitrineVisible.length > 1
            ? leadIdx + 1 + ' / ' + savaneVitrineVisible.length + ' modelos'
            : '1 modelo';
        savaneVitrineSyncFilmstripLead(frac);
      }
    }

    function savaneVitrineEaseOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function savaneVitrineHorizontalSnapMs(fromFrac, toFrac, vx) {
      const cap = savaneVitrineEffectiveHSnapMs();
      let ms = cap;
      const dist = Math.abs(toFrac - fromFrac);
      if (dist < 0.5) ms *= 0.86;
      if (Math.abs(vx) > 0.42) ms *= 0.78;
      return Math.round(savaneVitrineClamp(ms, 200, cap));
    }

    function savaneVitrineFormatSnapMs(fromIdx, toIdx, vy) {
      let ms = SAVANE_VITRINE_FORMAT_SETTLE_MS;
      if (Math.abs(toIdx - fromIdx) < 0.08) ms *= 0.9;
      if (Math.abs(vy) > 0.48) ms *= 0.88;
      return Math.round(savaneVitrineClamp(ms, 350, 420));
    }

    function savaneVitrineClearFormatRollEndListener() {
      if (!savaneVitrineFormatRollEndBound) return;
      savaneVitrineFormatRollEndBound.el.removeEventListener(
        'transitionend',
        savaneVitrineFormatRollEndBound.fn,
      );
      savaneVitrineFormatRollEndBound = null;
    }

    function savaneVitrineCancelFormatApplyHold() {
      if (savaneVitrineFormatApplyTimer) {
        clearTimeout(savaneVitrineFormatApplyTimer);
        savaneVitrineFormatApplyTimer = null;
      }
    }

    function savaneVitrineFormatVerticalEnabled() {
      return savaneVitrineLastFormatoKeys.length >= 2 && savaneVitrineUiMode !== 'grid';
    }

    function savaneVitrineFormatRollBaseIdx(keys) {
      if (
        savaneVitrineFormatRollIdx >= 0 &&
        savaneVitrineFormatRollIdx < keys.length &&
        (savaneVitrineFormatApplyTimer ||
          savaneVitrineFormatRollAnim ||
          savaneVitrineRollSnapTimer ||
          document.getElementById('savane-vitrine-stage')?.classList.contains('is-format-plate-drag'))
      ) {
        return savaneVitrineFormatRollIdx;
      }
      let idx = keys.indexOf(savaneVitrineFormatoFilter);
      return idx < 0 ? 0 : idx;
    }

    function savaneVitrineCommitFormatFromRoll() {
      const keys = savaneVitrineLastFormatoKeys;
      const idx =
        savaneVitrineFormatRollIdx >= 0 ? savaneVitrineFormatRollIdx : keys.indexOf(savaneVitrineFormatoFilter);
      savaneVitrineCancelFormatRollSnap(true);
      savaneVitrineVDragBias = 0;
      savaneVitrineScheduleFormatApply(idx);
    }

    function savaneVitrineScheduleFormatApply(target) {
      savaneVitrineCancelFormatApplyHold();
      const keys = savaneVitrineLastFormatoKeys;
      const idx = savaneVitrineClamp(Math.round(target), 0, Math.max(0, keys.length - 1));
      savaneVitrineFormatRollIdx = idx;
      const hold = SAVANE_VITRINE_FORMAT_APPLY_HOLD_MS;
      if (hold > 0) {
        savaneVitrineFormatApplyTimer = setTimeout(() => {
          savaneVitrineFormatApplyTimer = null;
          savaneVitrineFinalizeFormatAtIdx(idx);
        }, hold);
      } else {
        savaneVitrineFinalizeFormatAtIdx(idx);
      }
    }

    function savaneVitrineCommitFormatDataAfterPlate(idx, term) {
      const keys = savaneVitrineLastFormatoKeys;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      const fmt = keys[safe];
      if (!fmt) return;
      if (document.documentElement.classList.contains('savane-vitrine-expand-open')) savaneVitrineCloseExpand();
      savaneVitrinePendingGridAfterFormat = savaneVitrineUiMode === 'grid';
      if (savaneVitrineUiMode === 'vitrine') mountExitGrid();
      savaneVitrineCloseFormatSheet();
      savaneVitrineFormatoFilter = fmt;
      savaneVitrineFocusIdx = 0;
      savaneVitrineFormatRollIdx = -1;
      savaneVitrineApplyFilters(term);
    }

    function savaneVitrineFormatBreezeProfile(turbo) {
      if (turbo) {
        return { ms: SAVANE_VITRINE_FORMAT_TURBO_MS, shift: SAVANE_VITRINE_FORMAT_TURBO_SHIFT, blur: false };
      }
      return {
        ms: SAVANE_VITRINE_FORMAT_BREEZE_MS,
        shift: SAVANE_VITRINE_FORMAT_BREEZE_SHIFT,
        blur: true,
      };
    }

    function savaneVitrineSetVoilaPending(on) {
      document.getElementById('savane-vitrine-mount')?.classList.toggle('is-format-voila-pending', !!on);
    }

    function savaneVitrineMoodUrlsForItem(item) {
      if (!item) return [];
      const seen = new Set();
      const out = [];
      const push = (u) => {
        const s = String(u || '').trim();
        if (!s || seen.has(s)) return;
        seen.add(s);
        out.push(s);
      };
      push(savaneVitrineMoodPrincipalFaceForItem(item));
      savaneVitrineFaceUrls(item).forEach(push);
      push(savaneVitrineAmbienteUrlForItem(item));
      savaneVitrineExpandGalleryEntries(item).forEach((e) => push(e.url));
      return out;
    }

    function savaneVitrineMoodEssentialUrlsForItem(item) {
      if (!item) return [];
      const seen = new Set();
      const out = [];
      const push = (u) => {
        const s = String(u || '').trim();
        if (!s || seen.has(s)) return;
        seen.add(s);
        out.push(s);
      };
      const main = savaneVitrineMoodPrincipalFaceForItem(item);
      push(main);
      push(savaneVitrineAmbienteUrlForItem(item));
      push(main);
      return out;
    }

    function savaneVitrinePreloadMoodEssentialForItem(item, maxMsPer) {
      const urls = savaneVitrineMoodEssentialUrlsForItem(item);
      if (!urls.length) return Promise.resolve(true);
      const cap = maxMsPer > 0 ? maxMsPer : SAVANE_VITRINE_MOOD_PRELOAD_MS;
      return Promise.all(urls.map((u) => savaneVitrinePreloadUrlReady(u, cap)));
    }

    function savaneVitrinePreloadUrlReady(url, maxMs) {
      const u = String(url || '').trim();
      if (!u) return Promise.resolve(false);
      let im = savaneVitrineImageCache.get(u);
      if (!im) {
        im = new Image();
        im.decoding = 'async';
        im.src = u;
        savaneVitrineImageCache.set(u, im);
      }
      if (im.complete && im.naturalWidth > 0) return Promise.resolve(true);
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve(!!(im.complete && im.naturalWidth > 0));
        };
        im.addEventListener('load', done, { once: true });
        im.addEventListener('error', done, { once: true });
        if (maxMs > 0) window.setTimeout(done, maxMs);
      });
    }

    function savaneVitrinePreloadMoodUrlsForItem(item, maxMsPer) {
      const urls = savaneVitrineMoodUrlsForItem(item);
      if (!urls.length) return Promise.resolve(true);
      const cap = maxMsPer > 0 ? maxMsPer : SAVANE_VITRINE_MOOD_PRELOAD_MS;
      return Promise.all(urls.map((u) => savaneVitrinePreloadUrlReady(u, cap)));
    }

    function savaneVitrinePreloadFormatVoilaBundle(idx, term) {
      const keys = savaneVitrineLastFormatoKeys;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      const fmt = keys[safe];
      const list = savaneVitrineVisibleListForFormat(fmt, term);
      const hero = list[0] || savaneVitrineFirstItemForFormat(fmt, term);
      const jobs = [savaneVitrinePreloadItemReady(hero, 1600)];
      list.slice(1, 6).forEach((it) => jobs.push(savaneVitrinePreloadItemReady(it, 900)));
      jobs.push(savaneVitrinePreloadMoodEssentialForItem(hero, SAVANE_VITRINE_MOOD_PRELOAD_MS));
      return Promise.all(jobs);
    }

    let savaneVitrineFocusMoodTimer = null;
    function savaneVitrinePreloadMoodForFocusedItem() {
      if (savaneVitrineFocusMoodTimer) clearTimeout(savaneVitrineFocusMoodTimer);
      savaneVitrineFocusMoodTimer = setTimeout(() => {
        savaneVitrineFocusMoodTimer = null;
        const item = savaneVitrineVisible[savaneVitrineFocusIdx];
        if (!item || savaneVitrineUiMode === 'classic') return;
        savaneVitrinePreloadMoodEssentialForItem(item, 900);
      }, 380);
    }

    function savaneVitrineExpandCurtainResize(canvas, w, h) {
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.floor(w));
      const ch = Math.max(1, Math.floor(h));
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      canvas.style.width = cw + 'px';
      canvas.style.height = ch + 'px';
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: cw, h: ch };
    }

    function savaneVitrineExpandCurtainSeed(w, h) {
      const area = w * h;
      const count = savaneVitrineClamp(Math.round(area / 3800), 36, 160);
      const parts = [];
      for (let i = 0; i < count; i++) {
        const accent = Math.random() < 0.22;
        parts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: accent ? 1 + Math.random() * 2.2 : 0.4 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * 0.32,
          vy: 0.12 + Math.random() * 0.48,
          ph: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 1.05,
          accent,
          a: 0.1 + Math.random() * (accent ? 0.38 : 0.26),
        });
      }
      savaneVitrineExpandCurtainParts = parts;
    }

    function savaneVitrineExpandCurtainPaint() {
      const canvas = document.getElementById('savane-vitrine-expand-curtain-canvas');
      if (!canvas || !savaneVitrineExpandCurtainParts) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = (performance.now() - savaneVitrineExpandCurtainT0) * 0.001;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < savaneVitrineExpandCurtainParts.length; i++) {
        const p = savaneVitrineExpandCurtainParts[i];
        p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.11;
        p.y += p.vy + Math.cos(t * p.sp * 0.72 + p.ph) * 0.07;
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        if (p.y > h + 10) {
          p.y = -6;
          p.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.accent
          ? 'rgba(154, 118, 82, ' + p.a + ')'
          : 'rgba(168, 166, 162, ' + p.a + ')';
        ctx.fill();
      }
    }

    function savaneVitrineExpandCurtainLoop() {
      savaneVitrineExpandCurtainPaint();
      savaneVitrineExpandCurtainRaf = requestAnimationFrame(savaneVitrineExpandCurtainLoop);
    }

    function savaneVitrineExpandCurtainEngage() {
      const curtain = document.getElementById('savane-vitrine-expand-curtain');
      const canvas = document.getElementById('savane-vitrine-expand-curtain-canvas');
      const panel = document.querySelector('.savane-vitrine-expand-panel');
      if (!curtain || !panel) return;
      panel.style.setProperty('--savane-vitrine-expand-curtain-reveal', SAVANE_VITRINE_EXPAND_CURTAIN_REVEAL_MS + 'ms');
      if (!savaneVitrineExpandCurtainOn) {
        savaneVitrineExpandCurtainOn = true;
        savaneVitrineExpandCurtainT0 = performance.now();
        curtain.hidden = false;
        curtain.classList.remove('is-dissolving');
        if (!savaneVitrineFormatCurtainReduced() && canvas) {
          const rect = panel.getBoundingClientRect();
          const dim = savaneVitrineExpandCurtainResize(canvas, rect.width, rect.height);
          if (dim) savaneVitrineExpandCurtainSeed(dim.w, dim.h);
          savaneVitrineExpandCurtainRaf = requestAnimationFrame(savaneVitrineExpandCurtainLoop);
        }
      }
    }

    function savaneVitrineExpandCurtainDisengage() {
      const curtain = document.getElementById('savane-vitrine-expand-curtain');
      const canvas = document.getElementById('savane-vitrine-expand-curtain-canvas');
      if (savaneVitrineExpandCurtainRaf) {
        cancelAnimationFrame(savaneVitrineExpandCurtainRaf);
        savaneVitrineExpandCurtainRaf = 0;
      }
      savaneVitrineExpandCurtainOn = false;
      savaneVitrineExpandCurtainParts = null;
      if (curtain) {
        curtain.classList.remove('is-dissolving');
        curtain.hidden = true;
      }
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      document.querySelector('.savane-vitrine-expand-panel')?.classList.remove('is-mood-loading', 'is-mood-revealing');
    }

    function savaneVitrineExpandCurtainReveal() {
      const curtain = document.getElementById('savane-vitrine-expand-curtain');
      const panel = document.querySelector('.savane-vitrine-expand-panel');
      panel?.classList.remove('is-mood-loading');
      panel?.classList.add('is-mood-revealing');
      if (curtain) curtain.classList.add('is-dissolving');
      return new Promise((resolve) => {
        window.setTimeout(() => {
          savaneVitrineExpandCurtainDisengage();
          resolve();
        }, SAVANE_VITRINE_EXPAND_CURTAIN_REVEAL_MS + 36);
      });
    }

    function savaneVitrineWaitExpandMoodImgsReady() {
      return new Promise((resolve) => {
        const imgs = Array.from(
          document.querySelectorAll(
            '#savane-vitrine-expand-hero, #savane-vitrine-moodboard .is-piece img, #savane-vitrine-moodboard .is-ambiente img',
          ),
        );
        if (!imgs.length) {
          resolve();
          return;
        }
        let pending = 0;
        const tick = () => {
          pending -= 1;
          if (pending <= 0) resolve();
        };
        imgs.forEach((img) => {
          if (img.complete && img.naturalWidth > 0) return;
          pending += 1;
          img.addEventListener('load', tick, { once: true });
          img.addEventListener('error', tick, { once: true });
        });
        if (pending === 0) resolve();
        else window.setTimeout(resolve, 320);
      });
    }

  function savaneVitrineFormatCurtainReduced() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_e) {
      return false;
    }
  }

  function savaneVitrineFormatCurtainEls() {
    return {
      curtain: document.getElementById('savane-vitrine-format-curtain'),
      canvas: document.getElementById('savane-vitrine-format-curtain-canvas'),
    };
  }

  function savaneVitrineFormatCurtainResize(canvas) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(window.innerWidth));
    const h = Math.max(1, Math.floor(window.innerHeight));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function savaneVitrineFormatCurtainSeedParticles(w, h) {
    const area = w * h;
    const count = savaneVitrineClamp(Math.round(area / 5200), 48, 220);
    const parts = [];
    for (let i = 0; i < count; i++) {
      const accent = Math.random() < 0.22;
      parts.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: accent ? 1.1 + Math.random() * 2.4 : 0.45 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.15 + Math.random() * 0.55,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.1,
        accent,
        a: 0.12 + Math.random() * (accent ? 0.42 : 0.28),
      });
    }
    savaneVitrineFormatCurtainParts = parts;
  }

  function savaneVitrineFormatCurtainPaintFrame() {
    const { canvas } = savaneVitrineFormatCurtainEls();
    if (!canvas || !savaneVitrineFormatCurtainParts) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const t = (performance.now() - savaneVitrineFormatCurtainT0) * 0.001;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < savaneVitrineFormatCurtainParts.length; i++) {
      const p = savaneVitrineFormatCurtainParts[i];
      p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.12;
      p.y += p.vy + Math.cos(t * p.sp * 0.7 + p.ph) * 0.08;
      if (p.x < -8) p.x = w + 8;
      if (p.x > w + 8) p.x = -8;
      if (p.y > h + 10) {
        p.y = -6;
        p.x = Math.random() * w;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (p.accent) {
        ctx.fillStyle = 'rgba(154, 118, 82, ' + p.a + ')';
      } else {
        ctx.fillStyle = 'rgba(168, 166, 162, ' + p.a + ')';
      }
      ctx.fill();
    }
  }

  function savaneVitrineFormatCurtainLoop() {
    savaneVitrineFormatCurtainPaintFrame();
    savaneVitrineFormatCurtainRaf = requestAnimationFrame(savaneVitrineFormatCurtainLoop);
  }

  function savaneVitrineFormatCurtainEngage() {
    const { curtain, canvas } = savaneVitrineFormatCurtainEls();
    const mount = document.getElementById('savane-vitrine-mount');
    if (!curtain) return;
    mount?.style.setProperty('--savane-vitrine-curtain-reveal', SAVANE_VITRINE_CURTAIN_REVEAL_MS + 'ms');
    if (!savaneVitrineFormatCurtainOn) {
      savaneVitrineFormatCurtainOn = true;
      savaneVitrineFormatCurtainT0 = performance.now();
      curtain.hidden = false;
      curtain.classList.remove('is-dissolving');
      curtain.setAttribute('aria-hidden', 'false');
      if (!savaneVitrineFormatCurtainReduced() && canvas) {
        const dim = savaneVitrineFormatCurtainResize(canvas);
        if (dim) savaneVitrineFormatCurtainSeedParticles(dim.w, dim.h);
        savaneVitrineFormatCurtainRaf = requestAnimationFrame(savaneVitrineFormatCurtainLoop);
      }
    }
  }

  function savaneVitrineFormatCurtainDisengage() {
    const { curtain, canvas } = savaneVitrineFormatCurtainEls();
    if (savaneVitrineFormatCurtainRaf) {
      cancelAnimationFrame(savaneVitrineFormatCurtainRaf);
      savaneVitrineFormatCurtainRaf = 0;
    }
    savaneVitrineFormatCurtainOn = false;
    savaneVitrineFormatCurtainParts = null;
    if (curtain) {
      curtain.classList.remove('is-dissolving');
      curtain.hidden = true;
      curtain.setAttribute('aria-hidden', 'true');
    }
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    document.getElementById('savane-vitrine-mount')?.classList.remove('is-format-revealing');
  }

  function savaneVitrineFormatCurtainReveal() {
    const mount = document.getElementById('savane-vitrine-mount');
    const { curtain } = savaneVitrineFormatCurtainEls();
    mount?.classList.add('is-format-revealing');
    if (curtain) curtain.classList.add('is-dissolving');
    return new Promise((resolve) => {
      window.setTimeout(() => {
        savaneVitrineFormatCurtainDisengage();
        resolve();
      }, SAVANE_VITRINE_CURTAIN_REVEAL_MS + 40);
    });
  }

  function savaneVitrineWaitFormatStageReady() {
    return new Promise((resolve) => {
      const done = () => resolve();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const img = document.querySelector(
            '.savane-vitrine-slide.is-center .savane-vitrine-prism-face img',
          );
          if (!img || (img.complete && img.naturalWidth > 0)) done();
          else {
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            window.setTimeout(done, 400);
          }
        });
      });
    });
  }

  function savaneVitrineFormatCurtainFinishBusy() {
    savaneVitrineSetVoilaPending(false);
    savaneVitrineSetFormatRollUi(false);
    savaneVitrineFormatNavBusy = false;
    savaneVitrineResolveInitialReveal();
    const keys = savaneVitrineLastFormatoKeys;
    const chainTurbo = savaneVitrineFormatBurstTurbo;
    savaneVitrineFormatBurstTurbo = false;
    if (savaneVitrineFormatQueuedTargetIdx != null) {
      const nextQ = savaneVitrineFormatQueuedTargetIdx;
      if (keys[nextQ] && keys[nextQ] !== savaneVitrineFormatoFilter) {
        savaneVitrineFormatQueuedTargetIdx = null;
        savaneVitrineAnimateFormatRollToTarget(nextQ, 0, { turbo: chainTurbo, skipQueue: true });
      } else {
        savaneVitrineFormatQueuedTargetIdx = null;
      }
    }
  }

  async function savaneVitrineRunFormatCurtainPipeline() {
    if (savaneVitrineFormatCurtainPipeRunning) return;
    savaneVitrineFormatCurtainPipeRunning = true;
    const holdStart = performance.now();
    try {
      while (savaneVitrineFormatCurtainCommitIdx != null) {
        const safe = savaneVitrineFormatCurtainCommitIdx;
        savaneVitrineFormatCurtainCommitIdx = null;
        const term = document.getElementById('search')?.value || '';
        await savaneVitrinePreloadFormatVoilaBundle(safe, term);
        if (savaneVitrineFormatCurtainCommitIdx != null) continue;
        savaneVitrineTeardownPlateBreeze(savaneVitrineCenterPlateInner());
        savaneVitrineCommitFormatDataAfterPlate(safe, term);
        await savaneVitrineWaitFormatStageReady();
        if (savaneVitrineFormatCurtainCommitIdx != null) continue;
        const elapsed = performance.now() - holdStart;
        const wait = Math.max(0, SAVANE_VITRINE_CURTAIN_MIN_MS - elapsed);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        if (savaneVitrineFormatCurtainCommitIdx != null) continue;
        await savaneVitrineFormatCurtainReveal();
        break;
      }
    } finally {
      savaneVitrineFormatCurtainPipeRunning = false;
      if (savaneVitrineFormatCurtainCommitIdx != null) {
        savaneVitrineRunFormatCurtainPipeline();
        return;
      }
      savaneVitrineFormatCurtainFinishBusy();
    }
  }

  function savaneVitrineFinalizeFormatAtIdx(idx, opts) {
    const keys = savaneVitrineLastFormatoKeys;
    const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
    const fmt = keys[safe];
    if (!fmt || fmt === savaneVitrineFormatoFilter) {
      savaneVitrineFormatRollIdx = -1;
      savaneVitrineFormatCurtainCommitIdx = null;
      savaneVitrineFormatNavBusy = false;
      savaneVitrineSetFormatRollUi(false);
      savaneVitrineTeardownPlateBreeze(savaneVitrineCenterPlateInner());
      savaneVitrineSetVoilaPending(false);
      if (!savaneVitrineFormatCurtainPipeRunning) savaneVitrineFormatCurtainDisengage();
      savaneVitrineUpdateFormatPeeks();
      return;
    }
    if (savaneVitrineFormatNavBusy && !(opts && opts.force)) return;
    if (savaneVitrineFormatNavBusy && savaneVitrineFormatCurtainPipeRunning) {
      savaneVitrineFormatCurtainCommitIdx = safe;
      return;
    }
    savaneVitrineCancelFormatApplyHold();
    savaneVitrineCancelFormatRollSnap(true);
    savaneVitrineVDragBias = 0;
    savaneVitrineFormatNavBusy = true;
    savaneVitrineSetVoilaPending(true);
    savaneVitrineFormatCurtainEngage();
    savaneVitrineFormatCurtainCommitIdx = safe;
    savaneVitrineRunFormatCurtainPipeline();
  }

    function savaneVitrineFlushFormatQueue() {
      savaneVitrineFormatQueueTimer = null;
      if (savaneVitrineFormatQueuedTargetIdx == null) return;
      if (savaneVitrineFormatCurtainPipeRunning) {
        savaneVitrineFormatCurtainCommitIdx = savaneVitrineFormatQueuedTargetIdx;
        savaneVitrineFormatQueuedTargetIdx = null;
        return;
      }
      if (savaneVitrineFormatNavBusy) {
        savaneVitrineFormatQueueTimer = setTimeout(savaneVitrineFlushFormatQueue, 48);
        return;
      }
      const idx = savaneVitrineFormatQueuedTargetIdx;
      savaneVitrineFormatQueuedTargetIdx = null;
      const turbo = savaneVitrineFormatBurstTurbo;
      savaneVitrineCancelFormatRollSnap(true);
      savaneVitrineVDragBias = 0;
      savaneVitrineAnimateFormatRollToTarget(idx, 0, { turbo, skipQueue: true });
    }

    function savaneVitrineQueueFormatTarget(idx) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      const now = Date.now();
      const rapid = savaneVitrineFormatLastInputAt > 0 && now - savaneVitrineFormatLastInputAt < SAVANE_VITRINE_FORMAT_TURBO_GAP;
      savaneVitrineFormatBurstTurbo = savaneVitrineFormatBurstTurbo || rapid;
      savaneVitrineFormatLastInputAt = now;
      savaneVitrineFormatQueuedTargetIdx = safe;
      if (savaneVitrineFormatQueueTimer) clearTimeout(savaneVitrineFormatQueueTimer);
      const wait = rapid ? SAVANE_VITRINE_FORMAT_TURBO_DEBOUNCE : 10;
      savaneVitrineFormatQueueTimer = setTimeout(savaneVitrineFlushFormatQueue, wait);
    }

    function savaneVitrineCommitFormatAtIdxInstant(idx) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      if (savaneVitrineUiMode === 'classic') {
        savaneVitrineClassicCommitFormatAtIdx(safe);
        return;
      }
      const fmt = keys[safe];
      if (!fmt || fmt === savaneVitrineFormatoFilter) {
        savaneVitrineRenderFormatRail();
        return;
      }
      savaneVitrineFormatoFilter = fmt;
      savaneVitrineFocusIdx = 0;
      if (document.documentElement.classList.contains('savane-vitrine-expand-open')) {
        savaneVitrineCloseExpand();
      }
      savaneVitrinePendingGridAfterFormat = savaneVitrineUiMode === 'grid';
      if (savaneVitrineUiMode === 'vitrine') mountExitGrid();
      savaneVitrineCloseFormatSheet();
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
    }

    function savaneVitrineSnapPlateFormatFrom(startIdx, targetIdx, vy) {
      const keys = savaneVitrineLastFormatoKeys;
      const target = savaneVitrineClamp(Math.round(targetIdx), 0, Math.max(0, keys.length - 1));
      const stage = document.getElementById('savane-vitrine-stage');
      savaneVitrineSetFormatRollUi(true);
      stage?.classList.remove('is-format-limit-top', 'is-format-limit-bottom');
      savaneVitrineCancelFormatRollSnap(true);
      savaneVitrineVDragBias = 0;
      savaneVitrineTeardownPlateBreeze(savaneVitrineCenterPlateInner());
      if (keys[target] !== savaneVitrineFormatoFilter) {
        const rapid = Date.now() - savaneVitrineFormatLastInputAt < SAVANE_VITRINE_FORMAT_TURBO_GAP;
        savaneVitrineFormatBurstTurbo = savaneVitrineFormatBurstTurbo || rapid;
        savaneVitrineFormatLastInputAt = Date.now();
        savaneVitrineScheduleFormatApply(target);
      } else {
        savaneVitrineSetFormatRollUi(false);
        savaneVitrineUpdateFormatPeeks();
      }
    }

    function savaneVitrineAnimateFormatRollToTarget(targetIdx, vy, opts) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(targetIdx, 0, keys.length - 1);
      if (savaneVitrineUiMode === 'grid') {
        savaneVitrineCommitFormatAtIdxInstant(safe);
        return;
      }
      if (!(opts && opts.skipQueue)) {
        savaneVitrineQueueFormatTarget(safe);
        return;
      }
      if (
        keys[safe] === savaneVitrineFormatoFilter &&
        !savaneVitrineRollSnapTimer &&
        !savaneVitrineFormatNavBusy
      ) {
        savaneVitrineRenderFormatRail();
        return;
      }
      savaneVitrineCancelFormatApplyHold();
      savaneVitrineCancelFormatRollSnap(true);
      savaneVitrineVDragBias = 0;
      savaneVitrineFinalizeFormatAtIdx(safe, { turbo: !!(opts && opts.turbo), force: true });
    }

    function savaneVitrineCancelFormatRollSnap(abandon) {
      if (savaneVitrineRollSnapTimer) {
        clearTimeout(savaneVitrineRollSnapTimer);
        savaneVitrineRollSnapTimer = null;
      }
      savaneVitrineClearFormatRollEndListener();
      savaneVitrineClearPlateSnapEndListener();
      const stage = document.getElementById('savane-vitrine-stage');
      if (abandon) {
        savaneVitrineFormatRollAnim = null;
        stage?.classList.remove('is-format-snapping');
        stage?.style.removeProperty('--savane-vitrine-format-settle-live');
      }
    }

    function savaneVitrineInterruptFormatRoll() {
      const anim = savaneVitrineFormatRollAnim;
      const keys = savaneVitrineLastFormatoKeys;
      let baseIdx = savaneVitrineFormatRollBaseIdx(keys);
      if (baseIdx < 0) baseIdx = 0;
      if (!anim) {
        savaneVitrineCancelFormatRollSnap(true);
        return savaneVitrineVDragBias;
      }
      const elapsed = Date.now() - anim.t0;
      const t = Math.min(1, elapsed / anim.ms);
      const currentIdx = anim.fromIdx + (anim.toIdx - anim.fromIdx) * savaneVitrineEaseOutCubic(t);
      savaneVitrineCancelFormatRollSnap(true);
      savaneVitrineSetFormatRollUi(true);
      savaneVitrinePaintPlateBreezeDrag(currentIdx);
      return currentIdx - baseIdx;
    }

    function savaneVitrineClearHSnapEndListener() {
      if (!savaneVitrineHSnapEndBound) return;
      savaneVitrineHSnapEndBound.el.removeEventListener('transitionend', savaneVitrineHSnapEndBound.fn);
      savaneVitrineHSnapEndBound = null;
    }

    function savaneVitrineCancelHSnap(abandon) {
      if (savaneVitrineHSnapTimer) {
        clearTimeout(savaneVitrineHSnapTimer);
        savaneVitrineHSnapTimer = null;
      }
      savaneVitrineClearHSnapEndListener();
      if (abandon) {
        savaneVitrineHSnapAnim = null;
        const stage = document.getElementById('savane-vitrine-stage');
        stage?.classList.remove('is-snapping');
        stage?.style.removeProperty('--savane-vitrine-snap-live');
      }
    }

    function savaneVitrineInterruptHSnap() {
      const anim = savaneVitrineHSnapAnim;
      if (!anim) {
        savaneVitrineCancelHSnap(true);
        return savaneVitrineHDragBias;
      }
      const elapsed = Date.now() - anim.t0;
      const t = Math.min(1, elapsed / anim.ms);
      const current = anim.from + (anim.to - anim.from) * savaneVitrineEaseOutCubic(t);
      savaneVitrineCancelHSnap(true);
      savaneVitrinePaintHorizontalFrac(current, true, false);
      return current;
    }

    function savaneVitrineFinishHSnap() {
      if (!savaneVitrineHSnapAnim) return;
      const done = savaneVitrineHSnapAnim.done;
      savaneVitrineHSnapAnim = null;
      savaneVitrineCancelHSnap(true);
      if (typeof done === 'function') done();
    }

    function savaneVitrineAnimateHorizontalFrac(fromFrac, toFrac, done, snapMs) {
      savaneVitrineCancelHSnap(true);
      const stage = document.getElementById('savane-vitrine-stage');
      const track = document.getElementById('savane-vitrine-track');
      const ms = snapMs || savaneVitrineEffectiveHSnapMs();
      savaneVitrineHSnapAnim = { from: fromFrac, to: toFrac, t0: Date.now(), ms, done };
      stage?.classList.remove('is-dragging');
      stage?.classList.add('is-snapping');
      stage?.style.setProperty('--savane-vitrine-snap-live', ms + 'ms');
      savaneVitrinePaintHorizontalFrac(fromFrac, false, false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          savaneVitrinePaintHorizontalFrac(toFrac, true, false);
          savaneVitrineHSnapTimer = setTimeout(savaneVitrineFinishHSnap, ms + 36);
          const slide =
            track?.querySelector('.savane-vitrine-slide.is-center') ||
            track?.querySelector('.savane-vitrine-slide');
          if (slide) {
            const onEnd = (ev) => {
              if (ev.propertyName !== 'transform') return;
              savaneVitrineFinishHSnap();
            };
            savaneVitrineHSnapEndBound = { el: slide, fn: onEnd };
            slide.addEventListener('transitionend', onEnd);
          }
        });
      });
    }

    function savaneVitrineCommitHorizontalDrag(frac, done, vx) {
      const max = Math.max(0, savaneVitrineVisible.length - 1);
      const idxBase = savaneVitrineFocusIdx;
      let steps = savaneVitrineHorizontalStepsFromFrac(frac);
      if (steps === 0) {
        if (frac <= -0.18 || (vx < -0.34 && frac <= 0.06)) steps = 1;
        else if (frac >= 0.18 || (vx > 0.34 && frac >= -0.06)) steps = -1;
      }
      if (savaneVitrineLoopEnabled()) {
        if (steps === 0) {
          if (Math.abs(frac) < 0.04) {
            savaneVitrineHDragBias = 0;
            savaneVitrineRenderTrack();
            if (typeof done === 'function') done();
            return;
          }
          const snapMs0 = savaneVitrineHorizontalSnapMs(frac, 0, vx || 0);
          savaneVitrineAnimateHorizontalFrac(frac, 0, () => {
            savaneVitrineHDragBias = 0;
            savaneVitrineRenderTrack();
            if (typeof done === 'function') done();
          }, snapMs0);
          return;
        }
        savaneVitrineFocusIdx = savaneVitrineWrapIdx(idxBase + steps);
        savaneVitrineDockPaintIdx = savaneVitrineFocusIdx;
        savaneVitrineRenderTrack();
        const snapMsLoop = savaneVitrineHorizontalSnapMs(frac, 0, vx || 0);
        savaneVitrineAnimateHorizontalFrac(frac, 0, () => {
          savaneVitrineHDragBias = 0;
          savaneVitrinePaintHorizontalFrac(0, true);
          savaneVitrineRenderDock();
          savaneVitrineFilmstripPaintIdx = savaneVitrineFocusIdx;
          savaneVitrineSyncFilmstripActive();
          if (typeof done === 'function') done();
        }, snapMsLoop);
        return;
      }
      steps = savaneVitrineClamp(steps, -idxBase, max - idxBase);
      const snapMs = savaneVitrineHorizontalSnapMs(frac, steps === 0 ? 0 : -steps, vx || 0);
      if (steps === 0) {
        if (Math.abs(frac) < 0.04) {
          savaneVitrineHDragBias = 0;
          savaneVitrineRenderTrack();
          if (typeof done === 'function') done();
          return;
        }
        savaneVitrineAnimateHorizontalFrac(frac, 0, () => {
          savaneVitrineHDragBias = 0;
          savaneVitrineRenderTrack();
          if (typeof done === 'function') done();
        }, snapMs);
        return;
      }
      savaneVitrineFocusIdx = idxBase + steps;
      savaneVitrineDockPaintIdx = savaneVitrineFocusIdx;
      savaneVitrineRenderTrack();
      savaneVitrineAnimateHorizontalFrac(frac, 0, () => {
        savaneVitrineHDragBias = 0;
        savaneVitrinePaintHorizontalFrac(0, true);
        savaneVitrineRenderDock();
        savaneVitrineFilmstripPaintIdx = savaneVitrineFocusIdx;
        savaneVitrineSyncFilmstripActive();
        if (typeof done === 'function') done();
      }, snapMs);
    }

    function savaneVitrineUrlLooksCejatelStudioFace(url) {
      return /_F[C]?[0-9]+_T[0-9]+/i.test(String(url || ''));
    }

    function savaneVitrineGalleryHasCejatelStudioFaces(item) {
      if (typeof CATALOG_SKIN === 'undefined' || CATALOG_SKIN !== 'cejatel' || !item) return false;
      const imgs = Array.isArray(item.imagens) ? item.imagens : [];
      return imgs.some((im) => im?.url && savaneVitrineUrlLooksCejatelStudioFace(im.url));
    }

    /** Cejatel: JPG de cena (ex. Apolo-Black.jpg) vem com tipo "face" mas não é tile FC/T. */
    function savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, imOrUrl) {
      if (!savaneVitrineGalleryHasCejatelStudioFaces(item)) return false;
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u || savaneVitrineUrlLooksCejatelStudioFace(u)) return false;
      if (im.tipo !== 'face') return false;
      return true;
    }

    function savaneVitrineUrlIsAmbiente(url) {
      const u = String(url || '').toLowerCase();
      if (!u) return false;
      if (
        u.includes('/ambients/') ||
        u.includes('/ambient/') ||
        u.includes('imgamb') ||
        u.includes('-amb.') ||
        u.includes('ambiente')
      ) {
        return true;
      }
      // Cejatel: cenas de ambiente vêm muitas vezes com tipo "face" (ex. Cena-31_Cejatel_…)
      if (
        u.includes('cena-') ||
        u.includes('cena_')
      ) {
        return true;
      }
      return false;
    }

    function savaneVitrineImageIsAmbienteForItem(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || savaneVitrineUrlIsAmbiente(u)) return true;
      return savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, im);
    }

    /** Carrossel / vitrine: melhor resolução disponível (_original / alta); exibição sem upscale no CSS. */
    function savaneVitrineScoreStageUrl(url) {
      const u = String(url || '').toLowerCase();
      if (!u) return -999;
      let score = 0;
      if (u.startsWith('data:image/')) score -= 40;
      if (u.includes('_original')) score += 200;
      if (u.includes('-alta-')) score += 150;
      if (u.includes('-site-')) score += 100;
      if (u.includes('-f1-') || u.includes('f1-') || /imgf\d+/i.test(u)) score += 40;
      if (u.includes('-baixa-')) score += 25;
      if (savaneVitrineUrlIsAmbiente(u)) score -= 500;
      else if (u.includes('/ambients/')) score -= 80;
      if (u.includes('thumb-trim/')) score += 180;
      if (u.includes('imgprincipal')) score += 30;
      if (u.endsWith('.webp')) score += 5;
      if (u.endsWith('.jpg') || u.endsWith('.jpeg')) score += 3;
      return score;
    }

    function savaneVitrineScoreFaceUrl(url) {
      return savaneVitrineScoreStageUrl(url);
    }

    /** Grelha (tipo Uniqlo): bytes baixos — evita _original na PLP. */
    function savaneVitrineScoreGridUrl(url) {
      const u = String(url || '').toLowerCase();
      if (!u) return -999;
      if (savaneVitrineUrlIsAmbiente(u)) return -999;
      let score = 0;
      if (u.startsWith('data:image/')) score += 220;
      if (u.includes('_original')) score -= 180;
      if (u.includes('-f1-') || u.includes('f1-')) score += 90;
      if (u.includes('-baixa-')) score += 85;
      if (u.includes('-site-')) score += 55;
      if (u.includes('-alta-')) score += 15;
      if (u.includes('/ambients/')) score -= 80;
      if (u.includes('thumb-trim/')) score -= 40;
      if (u.endsWith('.webp')) score += 20;
      if (u.endsWith('.jpg') || u.endsWith('.jpeg')) score += 12;
      return score;
    }

    function savaneVitrineExhibitFaceUrlForItem(item, scoreFn, opts) {
      if (!item) return '';
      const preferMax = opts?.preferMaxResolution === true;
      const fmtMeta = item.formato ? savaneVitrineFormatAspectMeta(item.formato) : null;
      const squareFmt = fmtMeta?.square === true;
      const ranked = savaneVitrineCollectFaceUrls(item)
        .map((url) => ({ url, score: scoreFn(url) }))
        .sort((a, b) => b.score - a.score);
      const nonAmbient = ranked.filter((r) => !savaneVitrineUrlIsAmbiente(r.url));
      const pool = nonAmbient.length ? nonAmbient : ranked;
      if (preferMax) {
        const best = pool.find((r) => r.score > -100);
        return best?.url || pool[0]?.url || '';
      }
      const bestNonOriginal = pool.find((r) => r.score > -100 && !String(r.url).includes('_original'));
      if (bestNonOriginal) return bestNonOriginal.url;
      const bestAny = pool.find((r) => r.score > -100);
      const face = bestAny?.url || pool[0]?.url || '';
      if (face && !face.includes('_original')) return face;
      if (!squareFmt && face && face.includes('_original')) return face;
      return face || '';
    }

    function savaneVitrineGridImageForItem(item) {
      if (item?.vitrine_use_trim && item?.thumb_card_src) return String(item.thumb_card_src);
      const faceStage = savaneVitrineExhibitFaceUrlForItem(item, savaneVitrineScoreStageUrl, {
        preferMaxResolution: true,
      });
      if (faceStage) return faceStage;
      const face = savaneVitrineExhibitFaceUrlForItem(item, savaneVitrineScoreGridUrl);
      const fmtMeta = item?.formato ? savaneVitrineFormatAspectMeta(item.formato) : null;
      const squareFmt = fmtMeta?.square === true;
      if (face) return face;
      if (item?.thumb_card_src) return String(item.thumb_card_src);
      if (typeof loadPdfThumbs === 'function' && squareFmt) {
        const thumbs = loadPdfThumbs();
        const candidates = [item.imagem_url, ...(savaneVitrineCollectFaceUrls(item) || [])].filter(Boolean);
        for (const key of candidates) {
          const data = thumbs[key];
          if (data && String(data).startsWith('data:image/')) return data;
        }
      }
      return savaneVitrineImageForItem(item);
    }

    function savaneVitrineStageImageForItem(item) {
      if (item?.vitrine_use_trim && item?.thumb_card_src) return String(item.thumb_card_src);
      const face = savaneVitrineExhibitFaceUrlForItem(item, savaneVitrineScoreStageUrl, {
        preferMaxResolution: true,
      });
      if (face) return face;
      if (item?.thumb_card_src) return String(item.thumb_card_src);
      return '';
    }

    function savaneVitrineGridImgTag(item, idx) {
      const src = savaneVitrineGridImageForItem(item);
      if (!src) return '';
      const desk = savaneVitrineIsDesktopVitrine();
      const eagerLimit = desk ? 10 : 4;
      const eager = idx < eagerLimit;
      const attrs =
        ' loading="' +
        (eager ? 'eager' : 'lazy') +
        '" decoding="async"' +
        (eager && idx < (desk ? 5 : 2) ? ' fetchpriority="high"' : '');
      return '<img src="' + esc(src) + '" alt=""' + attrs + ' />';
    }

    function savaneVitrineCollectFaceUrls(item) {
      const urls = [];
      const push = (raw) => {
        const u = String(raw || '').trim();
        if (!u || urls.includes(u) || savaneVitrineUrlIsAmbiente(u)) return;
        urls.push(u);
      };
      const imgs = typeof getGaleria === 'function' ? getGaleria(item) : item.imagens || [];
      if (Array.isArray(imgs)) {
        imgs.forEach((im) => {
          if (!im) return;
          if (savaneVitrineImageIsAmbienteForItem(item, im)) return;
          push(im.url);
        });
      }
      if (!urls.length && item?.imagem_url && !savaneVitrineImageIsAmbienteForItem(item, item.imagem_url)) {
        push(item.imagem_url);
      }
      return urls;
    }

    function savaneVitrineBestStageFaceUrl(item) {
      return savaneVitrineStageImageForItem(item);
    }

    function savaneVitrineSiteFaceUrl(item) {
      return savaneVitrineBestStageFaceUrl(item);
    }

    function savaneVitrineCapUpscaleVisualPx(vW, vH, nw, nh, turn) {
      const natW = Math.max(1, turn ? nh : nw);
      const natH = Math.max(1, turn ? nw : nh);
      const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
      const maxW = natW / dpr;
      const maxH = natH / dpr;
      let w = vW;
      let h = vH;
      if (w > maxW || h > maxH) {
        const s = Math.min(maxW / w, maxH / h, 1);
        w *= s;
        h *= s;
      }
      return { w: Math.round(w), h: Math.round(h) };
    }

    function savaneVitrineImageForItem(item) {
      const stage = savaneVitrineStageImageForItem(item);
      if (stage) return stage;
      return '';
    }

    function savaneVitrineImageIsTrimmed(item, src) {
      if (item?.thumb_card_src && src === item.thumb_card_src) return true;
      return String(src || '').indexOf('thumb-trim/') >= 0;
    }

    function savaneVitrineImageIsSiteFace(item, src) {
      if (!src) return false;
      if (savaneVitrineImageIsTrimmed(item, src)) return false;
      const site = savaneVitrineSiteFaceUrl(item);
      return site && src === site;
    }

    function savaneVitrinePieceImgClass(item, src) {
      if (item?.vitrine_light_face && !savaneVitrineImageIsTrimmed(item, src)) {
        return 'savane-vitrine-piece-light';
      }
      if (savaneVitrineImageIsSiteFace(item, src)) return 'savane-vitrine-piece-face';
      if (savaneVitrineImageIsTrimmed(item, src)) return 'savane-vitrine-piece-trim';
      return 'savane-vitrine-piece-fallback';
    }

    function savaneVitrineSuppressClickAfterGesture(dx, dy) {
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        savaneVitrineSuppressTapUntil = Date.now() + 420;
      }
    }

    function savaneVitrineShouldIgnoreTap() {
      return Date.now() < savaneVitrineSuppressTapUntil;
    }

    function savaneVitrinePreloadItem(item, priority) {
      const src = savaneVitrineImageForItem(item);
      if (!src) return null;
      let im = savaneVitrineImageCache.get(src);
      if (!im) {
        im = new Image();
        if (priority === 'high' && 'fetchPriority' in im) im.fetchPriority = 'high';
        im.decoding = 'async';
        im.src = src;
        savaneVitrineImageCache.set(src, im);
      }
      return im;
    }

    function savaneVitrinePreloadItemReady(item, maxMs) {
      const im = savaneVitrinePreloadItem(item, 'high');
      if (!im) return Promise.resolve(false);
      if (im.complete && im.naturalWidth > 0) return Promise.resolve(true);
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve(!!(im.complete && im.naturalWidth > 0));
        };
        im.addEventListener('load', done, { once: true });
        im.addEventListener('error', done, { once: true });
        if (maxMs > 0) window.setTimeout(done, maxMs);
      });
    }

    function savaneVitrineFormatIndexFor(fmt) {
      const keys = savaneVitrineLastFormatoKeys;
      const id = fmt != null ? fmt : savaneVitrineFormatoFilter;
      const idx = keys.indexOf(id);
      return idx < 0 ? 0 : idx;
    }

    function savaneVitrineFirstItemForFormat(fmt, termRaw) {
      const list = savaneVitrineVisibleListForFormat(fmt, termRaw);
      if (list[0]) return list[0];
      return savaneVitrineRepresentativeForFormat(fmt);
    }

    function savaneVitrinePreloadAdjacentFormats(termRaw) {
      const keys = savaneVitrineLastFormatoKeys;
      if (keys.length < 2) return;
      const idx = savaneVitrineFormatIndexFor();
      const term = termRaw != null ? termRaw : document.getElementById('search')?.value || '';
      [-1, 1].forEach((d) => {
        const j = idx + d;
        if (j < 0 || j >= keys.length) return;
        const it = savaneVitrineFirstItemForFormat(keys[j], term);
        if (it) savaneVitrinePreloadItem(it, 'low');
      });
    }

    function savaneVitrineCenterPlateInner() {
      return document.querySelector('#savane-vitrine-track .savane-vitrine-slide.is-center .savane-vitrine-slide-inner');
    }

    function savaneVitrinePlatePrismHtml(item) {
      const src = item ? savaneVitrineImageForItem(item) : '';
      const imgCls = src ? savaneVitrinePieceImgClass(item, src) : 'savane-vitrine-piece-fallback';
      const faceHtml = src
        ? '<img class="' + imgCls + '" src="' + esc(src) + '" alt="" decoding="sync" />'
        : '—';
      return (
        '<span class="savane-vitrine-prism" style="transform:none" aria-hidden="true">' +
        '<span class="savane-vitrine-prism-face savane-vitrine-exhibit-window">' +
        faceHtml +
        '</span></span>'
      );
    }

    function savaneVitrineWirePlateBreezeImg(layer) {
      const img = layer?.querySelector('img');
      if (!img) {
        layer?.classList.remove('is-forging');
        return;
      }
      const reveal = () => {
        layer.classList.add('is-decoded');
        savaneVitrineBindThumbWindowImgs(layer);
        requestAnimationFrame(() => savaneVitrineRefreshExhibitImgs());
      };
      if (img.complete && img.naturalWidth > 0) reveal();
      else {
        layer.classList.add('is-forging');
        img.addEventListener('load', reveal, { once: true });
        img.addEventListener('error', reveal, { once: true });
      }
    }

    function savaneVitrineTeardownPlateBreeze(inner) {
      if (!inner || !inner.classList.contains('is-plate-breeze-host')) return;
      const prism =
        inner.querySelector('.savane-vitrine-plate-breeze-layer.is-incoming .savane-vitrine-prism') ||
        inner.querySelector('.savane-vitrine-plate-breeze-layer .savane-vitrine-prism') ||
        inner.querySelector('.savane-vitrine-prism');
      const body = prism ? prism.outerHTML : '';
      inner.classList.remove('is-plate-breeze-host');
      inner.style.removeProperty('--savane-vitrine-breeze-ms');
      inner.innerHTML = body;
      if (body) savaneVitrineBindThumbWindowImgs(inner);
      requestAnimationFrame(() => savaneVitrineRefreshExhibitImgs());
    }

    function savaneVitrineClearPlateSnapEndListener() {
      if (!savaneVitrinePlateSnapEndBound) return;
      savaneVitrinePlateSnapEndBound.el.removeEventListener(
        'transitionend',
        savaneVitrinePlateSnapEndBound.fn,
      );
      savaneVitrinePlateSnapEndBound = null;
    }

    function savaneVitrineEnsurePlateBreeze(inner, neighborItem, dir, profile) {
      if (!inner) return null;
      const shift = profile?.shift || SAVANE_VITRINE_FORMAT_BREEZE_SHIFT;
      let breeze = inner.querySelector('.savane-vitrine-plate-breeze');
      if (!breeze) {
        const curPrism = inner.querySelector('.savane-vitrine-prism');
        const curHtml = curPrism ? curPrism.outerHTML : '';
        const inHtml = savaneVitrinePlatePrismHtml(neighborItem);
        inner.innerHTML =
          '<div class="savane-vitrine-plate-breeze">' +
          '<span class="savane-vitrine-plate-breeze-layer is-outgoing">' +
          curHtml +
          '</span><span class="savane-vitrine-plate-breeze-layer is-incoming">' +
          inHtml +
          '</span></div>';
        inner.classList.add('is-plate-breeze-host');
        breeze = inner.querySelector('.savane-vitrine-plate-breeze');
        if (breeze) breeze.dataset.dir = String(dir);
        savaneVitrineBindThumbWindowImgs(inner.querySelector('.is-outgoing'));
        const incoming = inner.querySelector('.is-incoming');
        savaneVitrineWirePlateBreezeImg(incoming);
      }
      const out = breeze.querySelector('.is-outgoing');
      const inc = breeze.querySelector('.is-incoming');
      if (dir > 0) {
        if (out) out.style.transform = 'translate3d(0,0,0)';
        if (inc) inc.style.transform = 'translate3d(0,' + shift + 'px,0)';
      } else {
        if (out) out.style.transform = 'translate3d(0,' + -shift + 'px,0)';
        if (inc) inc.style.transform = 'translate3d(0,0,0)';
      }
      return breeze;
    }

    function savaneVitrineRunPlateBreezeSwap(inner, neighborItem, dir, profile) {
      if (!inner) return Promise.resolve();
      const breeze = savaneVitrineEnsurePlateBreeze(inner, neighborItem, dir, profile);
      if (!breeze) return Promise.resolve();
      const ms = profile.ms || SAVANE_VITRINE_FORMAT_BREEZE_MS;
      const shift = profile.shift || SAVANE_VITRINE_FORMAT_BREEZE_SHIFT;
      inner.style.setProperty('--savane-vitrine-breeze-ms', ms + 'ms');
      breeze.classList.remove('is-snapping', 'is-breeze-blur');
      const out = breeze.querySelector('.is-outgoing');
      const inc = breeze.querySelector('.is-incoming');
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          savaneVitrineClearPlateSnapEndListener();
          resolve();
        };
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (profile.blur) breeze.classList.add('is-breeze-blur');
            breeze.classList.add('is-snapping');
            if (dir > 0) {
              if (out) out.style.transform = 'translate3d(0,' + -shift + 'px,0)';
              if (inc) inc.style.transform = 'translate3d(0,0,0)';
            } else {
              if (out) out.style.transform = 'translate3d(0,' + shift + 'px,0)';
              if (inc) inc.style.transform = 'translate3d(0,0,0)';
            }
            const el = inc || out;
            if (el) {
              const onEnd = (ev) => {
                if (ev.propertyName !== 'transform') return;
                done();
              };
              savaneVitrinePlateSnapEndBound = { el, fn: onEnd };
              el.addEventListener('transitionend', onEnd);
            }
            window.setTimeout(done, ms + 36);
          });
        });
      });
    }

    function savaneVitrinePaintPlateBreezeDrag(floatIdx, profile) {
      const keys = savaneVitrineLastFormatoKeys;
      const inner = savaneVitrineCenterPlateInner();
      if (!inner || !keys.length) return;
      const base = Math.floor(floatIdx);
      const frac = floatIdx - base;
      const safeBase = savaneVitrineClamp(base, 0, keys.length - 1);
      const term = document.getElementById('search')?.value || '';
      const prof = profile || savaneVitrineFormatBreezeProfile(false);
      const shift = prof.shift;
      if (Math.abs(frac) < 0.01) {
        savaneVitrineTeardownPlateBreeze(inner);
        return;
      }
      let neighborIdx = null;
      let dir = 0;
      if (frac > 0 && safeBase < keys.length - 1) {
        neighborIdx = safeBase + 1;
        dir = 1;
      } else if (frac < 0 && safeBase > 0) {
        neighborIdx = safeBase - 1;
        dir = -1;
      }
      if (neighborIdx == null) return;
      const nItem = savaneVitrineFirstItemForFormat(keys[neighborIdx], term);
      savaneVitrinePreloadItem(nItem, 'high');
      const breeze = savaneVitrineEnsurePlateBreeze(inner, nItem, dir, prof);
      if (!breeze) return;
      breeze.classList.remove('is-snapping', 'is-breeze-blur');
      const t = Math.min(1, Math.abs(frac));
      const out = breeze.querySelector('.is-outgoing');
      const inc = breeze.querySelector('.is-incoming');
      if (dir > 0) {
        if (out) out.style.transform = 'translate3d(0,' + -shift * t + 'px,0)';
        if (inc) inc.style.transform = 'translate3d(0,' + shift * (1 - t) + 'px,0)';
      } else {
        if (out) out.style.transform = 'translate3d(0,' + shift * t + 'px,0)';
        if (inc) inc.style.transform = 'translate3d(0,' + -shift * (1 - t) + 'px,0)';
      }
    }

    function savaneVitrinePreloadAround() {
      for (let d = -3; d <= 3; d++) {
        const idx = savaneVitrineFocusIdx + d;
        if (idx < 0 || idx >= savaneVitrineVisible.length) continue;
        savaneVitrinePreloadItem(savaneVitrineVisible[idx], d === 0 ? 'high' : 'low');
      }
    }

    function savaneVitrineUpdateFormatPeeks() {
      const keys = savaneVitrineLastFormatoKeys;
      const idx = keys.indexOf(savaneVitrineFormatoFilter);
      const peekPrev = document.getElementById('savane-vitrine-peek-prev');
      const peekNext = document.getElementById('savane-vitrine-peek-next');
      const badge = document.getElementById('savane-vitrine-format-badge');
      if (badge) badge.textContent = savaneVitrineFormatoLabel(savaneVitrineFormatoFilter);
      const peekFmt = savaneVitrineIsDesktopVitrine();
      if (peekPrev) {
        peekPrev.textContent = peekFmt && idx > 0 ? savaneVitrineFormatoLabel(keys[idx - 1]) : '';
      }
      if (peekNext) {
        peekNext.textContent =
          peekFmt && idx >= 0 && idx < keys.length - 1 ? savaneVitrineFormatoLabel(keys[idx + 1]) : '';
      }
      savaneVitrineRenderFormatRail();
    }

    let savaneVitrineFormatRailBound = false;
    const savaneVitrineFormatRailDrag = { active: false, previewIdx: -1 };

    function savaneVitrineFormatRailIdxFromClientY(clientY) {
      const index = document.getElementById('savane-vitrine-format-rail-index');
      const keys = savaneVitrineLastFormatoKeys;
      if (!index || !keys.length) return 0;
      const rect = index.getBoundingClientRect();
      const y = savaneVitrineClamp(clientY - rect.top, 0, Math.max(1, rect.height));
      const t = y / Math.max(1, rect.height);
      return savaneVitrineClamp(Math.floor(t * keys.length), 0, keys.length - 1);
    }

    function savaneVitrineFormatRailShowBubble(clientX, clientY, label) {
      const bubble = document.getElementById('savane-vitrine-format-rail-bubble');
      if (!bubble) return;
      bubble.hidden = false;
      bubble.textContent = label;
      bubble.style.left = Math.round(clientX) + 'px';
      bubble.style.top = Math.round(clientY) + 'px';
    }

    function savaneVitrineFormatRailHideBubble() {
      const bubble = document.getElementById('savane-vitrine-format-rail-bubble');
      if (bubble) bubble.hidden = true;
    }

    function savaneVitrineFormatRailPaintPreview(idx) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      savaneVitrineFormatRailDrag.previewIdx = safe;
      document.querySelectorAll('.savane-vitrine-format-rail-item').forEach((el) => {
        const i = Number(el.dataset.idx);
        const isPreview = i === safe;
        const isActive = keys[i] === savaneVitrineFormatoFilter && !isPreview;
        el.classList.toggle('is-preview', isPreview);
        el.classList.toggle('is-active', isActive || isPreview);
      });
    }

    function savaneVitrineClassicScrollToFirstFormat(fmtKey) {
      const root = document.getElementById('catalogo');
      if (!root || !fmtKey) return;
      let target = null;
      for (const row of root.querySelectorAll('.model-row[data-filter-fmt]')) {
        if (row.classList.contains('hidden')) continue;
        if (row.getAttribute('data-filter-fmt') === fmtKey) {
          target = row;
          break;
        }
      }
      if (!target) return;
      let el = target;
      while (el && el !== document.body) {
        if (el.tagName === 'DETAILS' && !el.open) el.open = true;
        el = el.parentElement;
      }
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.add('savane-classic-format-jump');
        window.setTimeout(() => target.classList.remove('savane-classic-format-jump'), 1400);
      });
    }

    function savaneVitrineClassicCommitFormatAtIdx(idx) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      const fmt = keys[safe];
      if (!fmt) return;
      savaneVitrineFormatoFilter = fmt;
      savaneVitrineCloseFormatSheet();
      savaneVitrineRenderFormatRail();
      savaneVitrineClassicScrollToFirstFormat(fmt);
    }

    function savaneVitrineCommitFormatAtIdx(idx) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      const safe = savaneVitrineClamp(idx, 0, keys.length - 1);
      if (savaneVitrineUiMode === 'classic') {
        savaneVitrineClassicCommitFormatAtIdx(safe);
        return;
      }
      if (savaneVitrineUiMode === 'grid') {
        savaneVitrineCommitFormatAtIdxInstant(safe);
        return;
      }
      savaneVitrineAnimateFormatRollToTarget(safe, 0, { skipQueue: true });
    }

    function savaneVitrineWantGridBrowse() {
      return savaneVitrineVisible.length >= 2;
    }

    let savaneVitrineFormatMobileBound = false;

    function savaneVitrineFormatFabIconHtml() {
      if (SAVANE_VITRINE_FORMAT_FAB_ICON) {
        return (
          '<img class="savane-vitrine-format-fab-ico" src="' +
          SAVANE_VITRINE_FORMAT_FAB_ICON +
          '" alt="" decoding="async" aria-hidden="true" />'
        );
      }
      return '';
    }

    function savaneVitrineEnsureFormatFab() {
      let fab = document.getElementById('savane-vitrine-format-fab');
      if (!fab) {
        fab = document.createElement('button');
        fab.type = 'button';
        fab.id = 'savane-vitrine-format-fab';
        fab.className = 'fab savane-vitrine-format-fab';
        fab.setAttribute('aria-label', 'Escolher formato');
        fab.setAttribute('aria-haspopup', 'dialog');
        fab.setAttribute('aria-controls', 'savane-vitrine-format-sheet');
        fab.hidden = true;
        fab.innerHTML = savaneVitrineFormatFabIconHtml();
        document.body.appendChild(fab);
      } else if (SAVANE_VITRINE_FORMAT_FAB_ICON && !fab.querySelector('.savane-vitrine-format-fab-ico')) {
        fab.innerHTML = savaneVitrineFormatFabIconHtml();
      }
      return fab;
    }

    function savaneVitrineOpenFormatSheet() {
      savaneVitrineSyncFormatSheetHost();
      const sheet = document.getElementById('savane-vitrine-format-sheet');
      const fab = document.getElementById('savane-vitrine-format-fab');
      if (!sheet || sheet.hidden === false) return;
      sheet.hidden = false;
      savaneVitrineSetFormatSheetOpen(true);
      if (fab) fab.setAttribute('aria-expanded', 'true');
      const list = document.getElementById('savane-vitrine-format-sheet-list');
      requestAnimationFrame(() => {
        const active = list?.querySelector('.savane-vitrine-format-sheet-item.is-active');
        active?.scrollIntoView({ block: 'nearest' });
      });
    }

    function savaneVitrineCloseFormatSheet() {
      const sheet = document.getElementById('savane-vitrine-format-sheet');
      const fab = document.getElementById('savane-vitrine-format-fab');
      if (sheet) sheet.hidden = true;
      savaneVitrineSetFormatSheetOpen(false);
      if (fab) fab.setAttribute('aria-expanded', 'false');
    }

    function savaneVitrineRenderFormatSheet(keys) {
      const list = document.getElementById('savane-vitrine-format-sheet-list');
      if (!list) return;
      if (!keys || !keys.length) {
        list.innerHTML =
          '<p class="savane-vitrine-format-sheet-empty">Nenhum formato com os filtros atuais. Limpe ou ajuste os filtros.</p>';
        return;
      }
      const activeKey = savaneVitrineFormatoFilter;
      list.innerHTML = keys
        .map((k, i) => {
          const lbl = savaneVitrineFormatoLabel(k);
          const active = k === activeKey ? ' is-active' : '';
          return (
            '<button type="button" class="savane-vitrine-format-sheet-item' +
            active +
            '" data-idx="' +
            i +
            '" data-fmt="' +
            esc(k) +
            '" role="option" aria-selected="' +
            (active ? 'true' : 'false') +
            '"><span>' +
            esc(lbl) +
            '</span><span class="savane-vitrine-format-sheet-item-check" aria-hidden="true">✓</span></button>'
          );
        })
        .join('');
    }

    function savaneVitrineSyncFormatFab(keys) {
      const fab = savaneVitrineEnsureFormatFab();
      if (!fab) return;
      const filterActive =
        typeof savaneFilterAnyActive === 'function' && savaneFilterAnyActive();
      const show =
        !savaneVitrineIsDesktopVitrine() && (keys.length >= 2 || (keys.length === 0 && filterActive));
      fab.hidden = !show;
      if (!show) savaneVitrineCloseFormatSheet();
      const lbl = savaneVitrineFormatoLabel(savaneVitrineFormatoFilter);
      fab.setAttribute(
        'aria-label',
        show ? 'Formato: ' + lbl + '. Abrir lista de formatos' : 'Escolher formato',
      );
      savaneVitrineSyncFormatBadgeHost();
    }

    function savaneVitrineBindFormatMobileOnce() {
      if (savaneVitrineFormatMobileBound) return;
      savaneVitrineFormatMobileBound = true;
      savaneVitrineEnsureFormatFab()?.addEventListener('click', () => {
        const n = savaneVitrineLastFormatoKeys.length;
        if (n === 1) return;
        savaneVitrineOpenFormatSheet();
      });
      const sheet = document.getElementById('savane-vitrine-format-sheet');
      sheet?.addEventListener('click', (e) => {
        if (e.target.closest('[data-format-sheet-close]')) {
          savaneVitrineCloseFormatSheet();
          return;
        }
        const btn = e.target.closest('.savane-vitrine-format-sheet-item');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        if (Number.isFinite(idx)) savaneVitrineCommitFormatAtIdx(idx);
      });
    }

    function savaneVitrineRenderFormatRail() {
      savaneVitrineBindFormatRailOnce();
      savaneVitrineBindFormatMobileOnce();
      const termForKeys =
        savaneVitrineUiMode === 'classic' ? '' : document.getElementById('search')?.value || '';
      savaneVitrineCollectFormatoKeysVisible(termForKeys);
      const rail = document.getElementById('savane-vitrine-format-rail');
      const index = document.getElementById('savane-vitrine-format-rail-index');
      const keys = savaneVitrineLastFormatoKeys;
      if (!savaneVitrineIsDesktopVitrine()) {
        if (rail) rail.hidden = true;
        if (index) index.innerHTML = '';
        savaneVitrineFormatRailHideBubble();
        savaneVitrineRenderFormatSheet(keys);
        savaneVitrineSyncFormatFab(keys);
        return;
      }
      savaneVitrineCloseFormatSheet();
      const fab = document.getElementById('savane-vitrine-format-fab');
      if (fab) fab.hidden = true;
      if (!rail || !index) return;
      if (!keys.length) {
        rail.hidden = true;
        index.innerHTML = '';
        savaneVitrineFormatRailHideBubble();
        savaneVitrineRenderFormatSheet(keys);
        savaneVitrineSyncFormatFab(keys);
        return;
      }
      rail.hidden = false;
      const activeKey = savaneVitrineFormatoFilter;
      index.innerHTML = keys
        .map((k, i) => {
          const lbl = savaneVitrineFormatoLabel(k);
          const active = k === activeKey ? ' is-active' : '';
          return (
            '<span class="savane-vitrine-format-rail-item' +
            active +
            '" data-idx="' +
            i +
            '" data-fmt="' +
            esc(k) +
            '" role="option" aria-selected="' +
            (active ? 'true' : 'false') +
            '">' +
            esc(lbl) +
            '</span>'
          );
        })
        .join('');
      requestAnimationFrame(() => {
        const activeEl = index.querySelector('.savane-vitrine-format-rail-item.is-active');
        activeEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }

    function savaneVitrineBindFormatRailOnce() {
      if (savaneVitrineFormatRailBound) return;
      savaneVitrineFormatRailBound = true;
      const index = document.getElementById('savane-vitrine-format-rail-index');
      const hit = document.getElementById('savane-vitrine-format-rail-hit');
      if (!index) return;
      index.addEventListener('click', (e) => {
        const el = e.target.closest('.savane-vitrine-format-rail-item');
        if (!el) return;
        const idx = Number(el.dataset.idx);
        if (Number.isFinite(idx)) savaneVitrineCommitFormatAtIdx(idx);
      });
      const railCommitPreview = () => {
        const preview = savaneVitrineFormatRailDrag.previewIdx;
        savaneVitrineFormatRailDrag.active = false;
        savaneVitrineFormatRailHideBubble();
        if (preview >= 0 && Number.isFinite(preview)) {
          savaneVitrineCommitFormatAtIdx(preview);
        }
        savaneVitrineFormatRailDrag.previewIdx = -1;
      };
      const railMove = (clientX, clientY) => {
        const keys = savaneVitrineLastFormatoKeys;
        if (!keys.length) return;
        const idx = savaneVitrineFormatRailIdxFromClientY(clientY);
        savaneVitrineFormatRailPaintPreview(idx);
        savaneVitrineFormatRailShowBubble(
          clientX,
          clientY,
          savaneVitrineFormatoLabel(keys[idx]),
        );
      };
      hit?.addEventListener('pointerdown', (e) => {
        if (!savaneVitrineIsDesktopVitrine()) return;
        if (e.button !== 0) return;
        savaneVitrineFormatRailDrag.active = true;
        try {
          hit.setPointerCapture(e.pointerId);
        } catch (_) {}
        railMove(e.clientX, e.clientY);
      });
      hit?.addEventListener('pointermove', (e) => {
        if (!savaneVitrineFormatRailDrag.active) return;
        railMove(e.clientX, e.clientY);
      });
      const railUp = (e) => {
        if (!savaneVitrineFormatRailDrag.active) return;
        try {
          hit.releasePointerCapture(e.pointerId);
        } catch (_) {}
        railCommitPreview();
      };
      hit?.addEventListener('pointerup', railUp);
      hit?.addEventListener('pointercancel', railUp);
      index.addEventListener(
        'wheel',
        (e) => {
          if (!savaneVitrineIsDesktopVitrine()) return;
          if (Math.abs(e.deltaY) < 2) return;
          e.preventDefault();
          e.stopPropagation();
          savaneVitrineStepFormato(e.deltaY > 0 ? 1 : -1);
        },
        { passive: false },
      );
    }

    function savaneVitrineSetFormatRollUi(on) {
      document.getElementById('savane-vitrine-stage')?.classList.toggle('is-format-plate-drag', on);
    }

    function savaneVitrineFormatRollEnsure() {
      const track = document.getElementById('savane-vitrine-format-roll-track');
      if (!track || track.dataset.built) return;
      const keys = savaneVitrineLastFormatoKeys;
      track.innerHTML = keys
        .map((k) => {
          const item = savaneVitrineRepresentativeForFormat(k);
          const meta = savaneVitrineFormatAspectMeta(k);
          const src = item ? savaneVitrineImageForItem(item) : '';
          const imgCls = src ? savaneVitrinePieceImgClass(item, src) : '';
          const shapeCls =
            (meta.square ? ' is-square' : '') +
            (meta.ruler ? ' is-ruler' : '') +
            (meta.slimFill ? ' is-slim-fill' : '') +
            (meta.slimBar ? ' is-slim-bar' : '');
          return (
            '<div class="savane-vitrine-format-roll-slot" data-fmt="' +
            esc(k) +
            '"><span class="savane-vitrine-format-roll-lbl">' +
            esc(savaneVitrineFormatoLabel(k)) +
            '</span><span class="savane-vitrine-format-roll-piece-inner' +
            shapeCls +
            '" data-fmt-key="' +
            esc(k) +
            '" style="--vitrine-fmt-aspect:' +
            meta.aspect +
            '">' +
            (src
              ? '<img class="' + imgCls + '" src="' + esc(src) + '" alt="" loading="lazy" decoding="async" />'
              : '—') +
            '</span></div>'
          );
        })
        .join('');
      track.dataset.built = '1';
      savaneVitrineBindThumbWindowImgs(track);
    }

    function savaneVitrineFormatRollOffset(idx, dy) {
      const win = document.querySelector('.savane-vitrine-format-roll-window');
      const h = win?.clientHeight || 280;
      return h / 2 - (idx * SAVANE_VITRINE_FORMAT_LINE + SAVANE_VITRINE_FORMAT_LINE / 2) + (dy || 0);
    }

    function savaneVitrineFormatRollPaint(idx, dy, animate, dragFollow) {
      const track = document.getElementById('savane-vitrine-format-roll-track');
      const stage = document.getElementById('savane-vitrine-stage');
      if (!track) return;
      savaneVitrineFormatRollEnsure();
      const follow = dragFollow || (savaneVitrineDrag.active && savaneVitrineDrag.mode === 'v');
      const msLive = stage?.style.getPropertyValue('--savane-vitrine-format-settle-live');
      track.style.transition = animate
        ? 'transform ' + (msLive || SAVANE_VITRINE_FORMAT_SETTLE_MS + 'ms') + ' ' + '${VITRINE_FORMAT_V_EASE}'
        : 'none';
      if (animate && !follow) stage?.classList.add('is-format-snapping');
      else if (!animate && !follow) stage?.classList.remove('is-format-snapping');
      track.style.transform = 'translate3d(0,' + savaneVitrineFormatRollOffset(idx, dy) + 'px,0)';
      track.querySelectorAll('.savane-vitrine-format-roll-slot').forEach((slot, i) => {
        const d = i - idx;
        const dist = Math.abs(d);
        slot.classList.toggle('is-active', dist < 0.42);
        slot.classList.toggle('is-near', dist < 1.15);
        const rotMul = follow ? 11 : 16;
        const rotCap = follow ? 36 : 52;
        const rotX = savaneVitrineClamp(d * -rotMul, -rotCap, rotCap);
        const sc = Math.max(follow ? 0.82 : 0.74, 1 - dist * (follow ? 0.055 : 0.08));
        const tz = -Math.min(follow ? 44 : 72, dist * (follow ? 14 : 22));
        slot.style.transform =
          'rotateX(' + rotX + 'deg) translateZ(' + tz + 'px) scale(' + sc + ')';
        slot.style.opacity = String(Math.max(0.22, 1 - dist * (follow ? 0.26 : 0.32)));
      });
    }

    function savaneVitrineApplyDragVisuals() {
      const stage = document.getElementById('savane-vitrine-stage');
      const wrap = document.getElementById('savane-vitrine-track-wrap');
      if (!stage) return;
      if (wrap) wrap.style.transform = '';
      const { mode, dx, dy } = savaneVitrineDrag;
      stage.classList.toggle('is-dragging', savaneVitrineDrag.active && !!mode);
      stage.classList.toggle('is-drag-v', mode === 'v');
      if (mode === 'v') {
        savaneVitrineSetFormatRollUi(true);
        const keys = savaneVitrineLastFormatoKeys;
        let baseIdx = savaneVitrineFormatRollBaseIdx(keys);
        const formatFrac = savaneVitrineClampFormatDragFrac(
          savaneVitrineVDragBias + -dy / SAVANE_VITRINE_FORMAT_LINE,
        );
        const floatIdx = baseIdx + formatFrac;
        stage.classList.toggle('is-format-limit-top', baseIdx <= 0 && dy > 24);
        stage.classList.toggle('is-format-limit-bottom', baseIdx >= keys.length - 1 && dy < -24);
        savaneVitrineCancelFormatRollSnap(true);
        savaneVitrinePaintPlateBreezeDrag(floatIdx);
        return;
      }
      savaneVitrineSetFormatRollUi(false);
      stage.classList.remove('is-format-limit-top', 'is-format-limit-bottom');
      if (mode === 'h') {
        const frac = savaneVitrineClampHorizontalDragFrac(
          savaneVitrineFracFromDragDx(dx) + savaneVitrineHDragBias,
        );
        savaneVitrinePaintHorizontalFrac(frac, true, true);
        savaneVitrineSyncDockLead(frac);
        savaneVitrineSyncFilmstripLead(frac);
      }
    }

    function savaneVitrineRenderTrack() {
      if (savaneVitrineUiMode === 'classic') return;
      const track = document.getElementById('savane-vitrine-track');
      const mount = document.getElementById('savane-vitrine-mount');
      const dock = document.getElementById('savane-vitrine-dock');
      const wrap = document.getElementById('savane-vitrine-track-wrap');
      if (!track || !mount) return;
      if (wrap) wrap.style.transform = '';
      if (!savaneVitrineVisible.length) {
        mount.hidden = false;
        track.innerHTML = '<p class="savane-vitrine-empty">Nenhum modelo com os filtros atuais.</p>';
        if (dock) dock.hidden = true;
        return;
      }
      mount.hidden = false;
      const stage = document.getElementById('savane-vitrine-stage');
      stage?.classList.add('is-flat-carousel');
      stage?.classList.toggle('is-mobile-solo-stage', !savaneVitrineIsDesktopVitrine());
      stage?.classList.toggle('is-ruler-format', savaneVitrineFocusIsRuler());
      savaneVitrinePreloadAround();
      savaneVitrineUpdateFormatPeeks();
      const slides = [];
      const rad = savaneVitrineSlideRadius();
      const loop = savaneVitrineLoopEnabled();
      const nVis = savaneVitrineVisible.length;
      for (let off = -rad; off <= rad; off++) {
        const idx = loop ? savaneVitrineWrapIdx(savaneVitrineFocusIdx + off) : savaneVitrineFocusIdx + off;
        if (!loop && (idx < 0 || idx >= nVis)) continue;
        const item = savaneVitrineVisible[idx];
        const src = savaneVitrineImageForItem(item);
        const imgCls = src ? savaneVitrinePieceImgClass(item, src) : 'savane-vitrine-piece-fallback';
        const title = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
        const center = off === 0;
        const itemFmt = item.filter_fmt || item.formato || savaneVitrineFormatoFilter;
        const innerFrame = savaneVitrineInnerFrameAttrsForFmt(itemFmt);
        const faceHtml = src
          ? '<img class="' + imgCls + '" src="' + esc(src) + '" alt="" loading="' + (center ? 'eager' : 'lazy') +
            '" decoding="' + (center ? 'sync' : 'async') + '" fetchpriority="' + (center ? 'high' : 'low') +
            '" />'
          : '—';
        const peekCls =
          off === -1 ? ' is-peek is-peek-prev' : off === 1 ? ' is-peek is-peek-next' : '';
        slides.push(
          '<button type="button" class="savane-vitrine-slide' + (center ? ' is-center' : '') + peekCls +
            '" data-idx="' + idx + '" data-off="' + off + '" style="transform:' + savaneVitrineSlideTransformAtPos(off) +
            ';opacity:' + savaneVitrineSlideOpacityAtPos(off) +
            ';z-index:' + savaneVitrineSlideZIndexAtPos(off) + '" aria-label="' + esc(title) + '">' +
            '<span class="savane-vitrine-slide-inner' +
            innerFrame.rulerCls +
            innerFrame.squareCls +
            innerFrame.slimFillCls +
            innerFrame.slimBarCls +
            '" data-fmt-key="' +
            esc(itemFmt) +
            '" style="' +
            innerFrame.style +
            '">' +
            '<span class="savane-vitrine-prism" style="transform:none" aria-hidden="true">' +
            '<span class="savane-vitrine-prism-face savane-vitrine-exhibit-window">' +
            faceHtml +
            '</span></span></span></button>',
        );
      }
      track.innerHTML = slides.join('');
      track.querySelectorAll('.savane-vitrine-slide:not(.is-center)').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (savaneVitrineDrag.active || savaneVitrineShouldIgnoreTap()) return;
          const idx = Number(btn.dataset.idx);
          if (Number.isFinite(idx)) {
            savaneVitrineFocusIdx = idx;
            savaneVitrineRenderAll();
          }
        });
      });
      savaneVitrineBindThumbWindowImgs(track);
      if (!savaneVitrineIsDesktopVitrine()) {
        savaneVitrineHDragBias = 0;
        savaneVitrinePaintHorizontalFrac(0, false, false);
      }
      track.querySelector('.savane-vitrine-slide.is-center')?.addEventListener('click', () => {
        if (savaneVitrineDrag.active || savaneVitrineShouldIgnoreTap()) return;
        const stage = document.getElementById('savane-vitrine-stage');
        if (stage?.classList.contains('is-format-plate-drag')) return;
        const item = savaneVitrineVisible[savaneVitrineFocusIdx];
        if (!item) return;
        savaneVitrineSuppressTapUntil = Date.now() + 520;
        savaneVitrineOpenExpand(item, { showMoodboard: true });
      });
      const ctr = document.getElementById('savane-vitrine-counter');
      if (ctr) {
        ctr.textContent = savaneVitrineVisible.length > 1
          ? savaneVitrineFocusIdx + 1 + ' / ' + savaneVitrineVisible.length + ' modelos'
          : '1 modelo';
      }
      savaneVitrinePreloadMoodForFocusedItem();
    }

    function savaneVitrineDockSpecRowHtml(cells, opts) {
      opts = opts || {};
      if (!cells.length || typeof renderPedidoSpecTable !== 'function') return '';
      const colMod = cells.length === 2 ? ' savane-vitrine-dock-spec-cols-2' : '';
      const pedidoCls = opts.pedido ? ' is-pedido' : '';
      return (
        '<div class="savane-vitrine-dock-spec-row' + pedidoCls + colMod + '">' +
        renderPedidoSpecTable(cells, { pdf: true }) +
        '</div>'
      );
    }

    function savaneVitrinePackBodyHtml(item, qty) {
      if (typeof itemEmbalagem !== 'function') return '<p class="savane-vitrine-pack-empty">Sem dados de embalagem.</p>';
      const emb = itemEmbalagem(item);
      const fd = typeof fmtDecimal === 'function' ? fmtDecimal : (n) => String(n);
      const rows = [];
      const hasEmb = emb.cxpl || emb.m2cx || emb.m2pl || emb.pesoPl || emb.pesoCx;
      if (hasEmb) {
        rows.push(
          savaneVitrineDockSpecRowHtml([
            { label: 'Cx/pl', text: emb.cxpl != null ? String(emb.cxpl) : '—' },
            { label: 'm²/cx', text: emb.m2cx != null ? fd(emb.m2cx) : '—' },
            { label: 'm²/pl', text: emb.m2pl != null ? fd(emb.m2pl) : '—' },
          ]),
        );
        const kgCells = [];
        if (emb.pesoCx != null) kgCells.push({ label: 'Kg/cx', text: fd(emb.pesoCx, 1) });
        kgCells.push({ label: 'Kg/pl', text: emb.pesoPl != null ? fd(emb.pesoPl, 1) : '—' });
        rows.push(savaneVitrineDockSpecRowHtml(kgCells));
      }
      if (!rows.length) return '<p class="savane-vitrine-pack-empty">Sem dados de embalagem.</p>';
      return '<div class="savane-vitrine-dock-spec" aria-label="Embalagem e palete">' + rows.join('') + '</div>';
    }

    function savaneVitrineClosePackSheet() {
      const sheet = document.getElementById('savane-vitrine-pack-sheet');
      const btn = document.getElementById('savane-vitrine-pack-btn');
      const expandBtn = document.getElementById('savane-vitrine-expand-pack');
      if (sheet) sheet.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (expandBtn) expandBtn.setAttribute('aria-expanded', 'false');
    }

    function savaneVitrineOpenPackSheet(item, qty) {
      const sheet = document.getElementById('savane-vitrine-pack-sheet');
      const body = document.getElementById('savane-vitrine-pack-body');
      const btn = document.getElementById('savane-vitrine-pack-btn');
      const expandBtn = document.getElementById('savane-vitrine-expand-pack');
      if (!sheet || !body || !item) return;
      if (sheet.parentElement !== document.body) document.body.appendChild(sheet);
      body.innerHTML = savaneVitrinePackBodyHtml(item, qty);
      sheet.hidden = false;
      if (btn) btn.setAttribute('aria-expanded', 'true');
      if (expandBtn) expandBtn.setAttribute('aria-expanded', 'true');
    }

    function savaneVitrineTogglePackSheet() {
      const sheet = document.getElementById('savane-vitrine-pack-sheet');
      if (!sheet) return;
      if (!sheet.hidden) {
        savaneVitrineClosePackSheet();
        return;
      }
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      if (!item) return;
      const qty = typeof getQty === 'function' ? getQty(item.codigo_tintao) : 0;
      savaneVitrineOpenPackSheet(item, qty);
    }

    function savaneVitrinePaintDockSpec(item, cod, qty) {
      const zoneShop = document.querySelector('.savane-vitrine-dock-zone-shop');
      const host = document.getElementById('savane-vitrine-dock-spec');
      const useRich =
        savaneVitrineIsDesktopVitrine() &&
        typeof B2B_RICH_CARD !== 'undefined' &&
        B2B_RICH_CARD &&
        typeof renderPedidoSpecTable === 'function';
      if (!host || !zoneShop) return;
      if (!useRich || !item) {
        host.innerHTML = '';
        host.hidden = true;
        zoneShop.classList.remove('is-rich-spec-desktop');
        return;
      }
      zoneShop.classList.add('is-rich-spec-desktop');
      host.hidden = false;
      const qn = Number(qty) || 0;
      const fd = typeof fmtDecimal === 'function' ? fmtDecimal : (n) => String(n);
      const m2tot = qn && typeof itemM2Total === 'function' ? itemM2Total(item, qn) : null;
      const cxTot = qn && typeof itemCaixasTotal === 'function' ? itemCaixasTotal(item, qn) : null;
      const pesoTot = qn && typeof itemPesoTotal === 'function' ? itemPesoTotal(item, qn) : null;
      const sub = qn && typeof itemSubtotal === 'function' ? itemSubtotal(item, qn) : null;
      const qtyLabel = typeof QTY_LABEL !== 'undefined' ? QTY_LABEL : 'Paletes';
      const qtyInput =
        '<input type="number" class="qty-input catalog-card-spec-qty-input" id="savane-vitrine-dock-qty" min="0" max="20" step="1" inputmode="numeric" enterkeyhint="next" autocomplete="off" value="' +
        (qn || '') +
        '" data-cod="' +
        esc(String(cod)) +
        '" aria-label="' +
        esc(qtyLabel) +
        '" placeholder="0" />';
      const cells = [
        {
          label: 'Preço/m²',
          preco: true,
          html: typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—',
        },
        { label: qtyLabel, qty: true, html: qtyInput },
        {
          label: 'm²',
          text: m2tot != null ? fd(m2tot) : '0',
          valueClass: 'catalog-card-spec-m2',
        },
        {
          label: 'Caixas',
          text: cxTot != null ? fd(cxTot, 0) : '0',
          valueClass: 'catalog-card-spec-cx',
        },
      ];
      if (typeof QTY_UNIT !== 'undefined' && QTY_UNIT === 'palete') {
        cells.push({
          label: 'Peso',
          text:
            pesoTot != null
              ? typeof fmtKg === 'function'
                ? fmtKg(pesoTot)
                : fd(pesoTot, 1)
              : '0',
          valueClass: 'catalog-card-spec-peso',
        });
      }
      cells.push({
        label: 'Total',
        text: sub != null ? (typeof fmtMoney === 'function' ? fmtMoney(sub) : '—') : '0',
        valueClass: 'catalog-card-spec-sub',
      });
      host.innerHTML = renderPedidoSpecTable(cells);
    }

    function savaneVitrineEnsureDockShell() {
      const dock = document.getElementById('savane-vitrine-dock');
      if (!dock) return null;
      if (dock.dataset.shell === '9') return dock;
      dock.dataset.shell = '9';
      dock.innerHTML =
        '<div class="savane-vitrine-dock-card catalog-card catalog-card-b2b catalog-card-carmelo pedido-card">' +
        '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-copy">' +
        '<div class="savane-vitrine-dock-copy-head">' +
        '<div class="savane-vitrine-dock-copy-main">' +
        '<h2 class="savane-vitrine-dock-title" id="savane-vitrine-dock-title"></h2>' +
        '<p class="savane-vitrine-dock-lean-line" id="savane-vitrine-dock-lean-line"></p>' +
        '<p class="savane-vitrine-dock-meta" id="savane-vitrine-dock-ref" hidden></p></div>' +
        '<div class="savane-vitrine-dock-preco"><span class="savane-vitrine-dock-preco-val" id="savane-vitrine-dock-preco-val"></span>' +
        '<span class="savane-vitrine-dock-preco-lbl">Preço/m²</span></div></div>' +
        '<p class="savane-vitrine-dock-desc" id="savane-vitrine-dock-desc"></p></div>' +
        '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-badges catalog-card-spec-block">' +
        '<div id="savane-vitrine-dock-badges"></div></div>' +
        '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-shop">' +
        '<div class="savane-vitrine-dock-spec-bar">' +
        '<button type="button" class="savane-vitrine-pack-btn" id="savane-vitrine-pack-btn" aria-expanded="false" aria-controls="savane-vitrine-pack-sheet" title="Packing — embalagem geral" aria-label="Packing, embalagem geral">' +
        SAVANE_VITRINE_PACK_SVG +
        '<span class="savane-vitrine-pack-btn-label">PACKING</span></button>' +
        '<div class="savane-vitrine-dock-spec-host" id="savane-vitrine-dock-spec" hidden></div></div>' +
        '<div class="savane-vitrine-dock-shop-row savane-vitrine-dock-legacy-shop">' +
        '<div class="savane-vitrine-qty-row">' +
        '<button type="button" class="savane-vitrine-step" data-delta="-1" aria-label="Menos paletes">−</button>' +
        '<input type="number" class="qty-input" id="savane-vitrine-dock-qty" min="0" max="20" step="1" inputmode="numeric" value="" aria-label="' +
        (typeof QTY_LABEL !== 'undefined' ? esc(QTY_LABEL) : 'Quantidade') +
        '" placeholder="0" />' +
        '<button type="button" class="savane-vitrine-step" data-delta="1" aria-label="Mais paletes">+</button></div>' +
        '<div class="savane-vitrine-dock-vital savane-vitrine-dock-vital-shop-m2" aria-label="Metros quadrados">' +
        '<span class="savane-vitrine-dock-vital-l">m²</span>' +
        '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-vital-m2">0</span></div>' +
        '<div class="savane-vitrine-total-block" title="Total do modelo">' +
        '<span class="savane-vitrine-total-val" id="savane-vitrine-total-val">—</span>' +
        '<span class="savane-vitrine-total-lbl" aria-hidden="true">Total</span></div></div>' +
        '<div class="savane-vitrine-dock-zone savane-vitrine-dock-zone-vitals" aria-label="Resumo do pedido">' +
        '<div class="savane-vitrine-dock-vitals savane-vitrine-dock-vitals--pair">' +
        '<div class="savane-vitrine-dock-vital"><span class="savane-vitrine-dock-vital-l">Caixas</span>' +
        '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-vital-cx">0</span></div>' +
        '<div class="savane-vitrine-dock-vital"><span class="savane-vitrine-dock-vital-l">Kg</span>' +
        '<span class="savane-vitrine-dock-vital-v is-zero" id="savane-vitrine-vital-kg">0</span></div>' +
        '</div></div></div></div>';
      savaneVitrineBindDockOnce();
      savaneVitrineSyncDockCardDom();
      return dock;
    }

    function savaneVitrineDockActiveCod() {
      const expandRoot = document.getElementById('savane-vitrine-expand');
      const expandQty = document.getElementById('savane-vitrine-expand-qty');
      if (expandRoot && !expandRoot.hidden) {
        if (expandQty?.dataset?.cod) return String(expandQty.dataset.cod);
        if (savaneVitrineExpandItem?.codigo_tintao != null) {
          return String(savaneVitrineExpandItem.codigo_tintao);
        }
      }
      const input = document.getElementById('savane-vitrine-dock-qty');
      const fromInput = input?.dataset?.cod;
      if (fromInput) return String(fromInput);
      const item = savaneVitrineVisible[savaneVitrineFocusIdx];
      return item?.codigo_tintao != null ? String(item.codigo_tintao) : '';
    }

    const SAVANE_VITRINE_PALETE_MAX = 20;

    function savaneVitrineClampPaleteQty(val) {
      const n = Math.floor(Number(val) || 0);
      return Math.max(0, Math.min(SAVANE_VITRINE_PALETE_MAX, n));
    }

    function savaneVitrineApplyDockQtyCod(cod, val) {
      if (!cod || typeof setQty !== 'function') return;
      setQty(cod, savaneVitrineClampPaleteQty(val));
      savaneVitrineRenderDock();
      const expand = document.getElementById('savane-vitrine-expand');
      if (savaneVitrineExpandItem && expand && !expand.hidden) {
        savaneVitrineRefreshExpandPanel(savaneVitrineExpandItem);
      }
      if (typeof updatePedidoBadge === 'function') updatePedidoBadge();
    }

    function savaneVitrineApplyDockQtyDelta(delta) {
      const cod = savaneVitrineDockActiveCod();
      if (!cod) return;
      const cur = typeof getQty === 'function' ? getQty(cod) : 0;
      savaneVitrineApplyDockQtyCod(cod, cur + delta);
    }

    function savaneVitrineApplyDockQtyAbsolute(val) {
      const cod = savaneVitrineDockActiveCod();
      if (!cod) return;
      savaneVitrineApplyDockQtyCod(cod, val);
    }

    function savaneVitrineSyncLikeBtn(btn, cod) {
      if (!btn) return;
      if (typeof isLiked !== 'function') {
        btn.hidden = true;
        return;
      }
      btn.hidden = false;
      btn.dataset.cod = String(cod);
      const on = isLiked(cod);
      btn.classList.toggle('is-liked', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'Remover dos curtidos' : 'Curtir para comparar depois');
    }

    function savaneVitrineBindDockOnce() {
      if (savaneVitrineDockBound) return;
      savaneVitrineDockBound = true;
      const dock = document.getElementById('savane-vitrine-dock');
      const sheet = document.getElementById('savane-vitrine-pack-sheet');
      const applyQty = (cod, v) => savaneVitrineApplyDockQtyCod(cod, v);
      dock?.addEventListener('click', (e) => {
        const likeBtn = e.target.closest('.savane-like-btn');
        if (likeBtn && typeof toggleLike === 'function') {
          e.preventDefault();
          toggleLike(likeBtn.dataset.cod || savaneVitrineDockActiveCod());
          savaneVitrineSyncLikeBtn(likeBtn, likeBtn.dataset.cod);
          return;
        }
        if (e.target.closest('#savane-vitrine-pack-btn')) {
          e.preventDefault();
          savaneVitrineTogglePackSheet();
          return;
        }
        const step = e.target.closest('.savane-vitrine-step[data-delta]');
        if (!step || !step.closest('#savane-vitrine-dock')) return;
        const input = document.getElementById('savane-vitrine-dock-qty');
        const cod = savaneVitrineDockActiveCod();
        if (!cod) return;
        const cur = Number(input?.value) || (typeof getQty === 'function' ? getQty(cod) : 0);
        const d = Number(step.dataset.delta);
        if (!Number.isFinite(d)) return;
        applyQty(cod, Math.max(0, cur + d));
      });
      dock?.addEventListener('input', (e) => {
        const input = e.target.closest('#savane-vitrine-dock-qty, .savane-vitrine-dock-spec-host .qty-input');
        if (!input) return;
        const cod = input.dataset.cod;
        if (cod) applyQty(cod, input.value);
      });
      dock?.addEventListener('change', (e) => {
        const input = e.target.closest('#savane-vitrine-dock-qty, .savane-vitrine-dock-spec-host .qty-input');
        if (!input) return;
        const cod = input.dataset.cod;
        if (cod) applyQty(cod, Number(input.value));
      });
      sheet?.addEventListener('click', (e) => {
        if (e.target.closest('[data-pack-close]')) savaneVitrineClosePackSheet();
      });
    }

    function savaneVitrineRefreshDockValues(focusIdxOverride) {
      const focusIdx =
        focusIdxOverride != null && Number.isFinite(focusIdxOverride)
          ? focusIdxOverride
          : savaneVitrineFocusIdx;
      const item = savaneVitrineVisible[focusIdx];
      const titleEl = document.getElementById('savane-vitrine-dock-title');
      if (!item || !titleEl) return;
      const cod = item.codigo_tintao;
      const qty = typeof getQty === 'function' ? getQty(cod) : 0;
      const titulo = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const sub = qty && typeof itemSubtotal === 'function' ? itemSubtotal(item, qty) : null;
      const fab = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
      const badges = savaneVitrineDockBadgesHtml(item);
      titleEl.textContent = titulo;
      const refEl = document.getElementById('savane-vitrine-dock-ref');
      if (refEl) {
        if (fab) {
          refEl.hidden = false;
          refEl.textContent = 'Ref. ' + fab;
        } else {
          refEl.hidden = true;
          refEl.textContent = '';
        }
      }
      const descEl = document.getElementById('savane-vitrine-dock-desc');
      const badgesEl = document.getElementById('savane-vitrine-dock-badges');
      if (badgesEl) badgesEl.innerHTML = badges || '';
      savaneVitrineSyncLikeBtn(document.getElementById('savane-vitrine-stage-like'), cod);
      if (descEl) {
        if (badges && !savaneVitrineIsDesktopVitrine()) {
          const subBits = [];
          if (item.acabamento_label) subBits.push(String(item.acabamento_label).trim());
          if (item.textura_label && item.textura_label !== item.acabamento_label) {
            subBits.push(String(item.textura_label).trim());
          }
          descEl.textContent = subBits.join(' · ');
        } else {
          const descBits = [];
          if (item.acabamento_label) descBits.push(String(item.acabamento_label).trim());
          if (item.textura_label && item.textura_label !== item.acabamento_label) {
            descBits.push(String(item.textura_label).trim());
          }
          descEl.textContent = descBits.join(' · ');
        }
      }
      if (typeof savaneVitrineSyncDockCardDom === 'function') savaneVitrineSyncDockCardDom();
      const leanEl = document.getElementById('savane-vitrine-dock-lean-line');
      if (leanEl) {
        if (badges) {
          const fabOnly = typeof catalogCodigoFabricante === 'function' ? catalogCodigoFabricante(item) : '';
          leanEl.textContent = fabOnly ? 'Ref. ' + fabOnly : '';
          leanEl.hidden = !fabOnly;
        } else {
          leanEl.hidden = false;
          leanEl.textContent = savaneVitrineDockLeanLine(item);
        }
      }
      const precoEl = document.getElementById('savane-vitrine-dock-preco-val');
      if (precoEl) {
        precoEl.innerHTML = typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—';
      }
      const qtyEl = document.getElementById('savane-vitrine-dock-qty');
      if (qtyEl) {
        qtyEl.value = qty || '';
        qtyEl.dataset.cod = String(cod);
        if (typeof QTY_LABEL !== 'undefined') qtyEl.setAttribute('aria-label', QTY_LABEL);
      }
      const totalEl = document.getElementById('savane-vitrine-total-val');
      if (totalEl) totalEl.textContent = sub != null ? fmtMoney(sub) : '—';
      const fd = typeof fmtDecimal === 'function' ? fmtDecimal : (n) => String(n);
      const qn = Number(qty) || 0;
      const m2tot = qn && typeof itemM2Total === 'function' ? itemM2Total(item, qn) : null;
      const cxTot = qn && typeof itemCaixasTotal === 'function' ? itemCaixasTotal(item, qn) : null;
      const pesoTot = qn && typeof itemPesoTotal === 'function' ? itemPesoTotal(item, qn) : null;
      const setVital = (id, text, isZero) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = text;
        el.classList.toggle('is-zero', !!isZero);
      };
      setVital('savane-vitrine-vital-m2', m2tot != null ? fd(m2tot) : '0', !qn || m2tot == null);
      setVital('savane-vitrine-vital-cx', cxTot != null ? fd(cxTot, 0) : '0', !qn || !cxTot);
      const kgTxt =
        pesoTot != null
          ? typeof fmtKg === 'function'
            ? fmtKg(pesoTot)
            : fd(pesoTot, 1)
          : '0';
      setVital('savane-vitrine-vital-kg', kgTxt, !qn || pesoTot == null);
      savaneVitrinePaintDockSpec(item, cod, qty);
      const sheet = document.getElementById('savane-vitrine-pack-sheet');
      if (sheet && !sheet.hidden) {
        const body = document.getElementById('savane-vitrine-pack-body');
        if (body) body.innerHTML = savaneVitrinePackBodyHtml(item, qty);
      }
    }

    function savaneVitrineStepFormato(delta) {
      const keys = savaneVitrineLastFormatoKeys;
      if (!keys.length) return;
      let idx = keys.indexOf(savaneVitrineFormatoFilter);
      if (idx < 0) idx = 0;
      const next = idx + delta;
      if (next < 0 || next >= keys.length) return;
      savaneVitrineAnimateFormatRollToTarget(next, 0, { skipQueue: true });
    }

    function savaneVitrineRenderDock(focusIdxOverride) {
      const dock = savaneVitrineEnsureDockShell();
      if (!dock) return;
      const mount = document.getElementById('savane-vitrine-mount');
      const gridOpen =
        savaneVitrineUiMode === 'grid' || !!mount?.classList.contains('is-grid-view');
      if (gridOpen) {
        dock.hidden = true;
        savaneVitrineClosePackSheet();
        return;
      }
      const focusIdx =
        focusIdxOverride != null && Number.isFinite(focusIdxOverride)
          ? focusIdxOverride
          : savaneVitrineFocusIdx;
      const item = savaneVitrineVisible[focusIdx];
      if (!item) {
        dock.hidden = true;
        savaneVitrineClosePackSheet();
        return;
      }
      dock.hidden = false;
      savaneVitrineDockPaintIdx = focusIdx;
      savaneVitrineRefreshDockValues(focusIdx);
    }

    function savaneVitrineUpdateStatCount() {
      const countEl = document.getElementById('stat-modelos-count');
      const labelEl = document.getElementById('stat-modelos-label');
      if (countEl) countEl.textContent = String(savaneVitrineVisible.length);
      if (labelEl) {
        labelEl.textContent = savaneVitrineVisible.length === TOTAL_MODELOS ? 'modelos' : 'de ' + TOTAL_MODELOS;
      }
    }

    const SAVANE_VITRINE_GRID_MIN = 12;
    const SAVANE_VITRINE_GRID_CHUNK = 30;
    let savaneVitrineGridShowCount = 0;
    let savaneVitrineGridScrollBound = false;
    let savaneVitrineViewBound = false;
    let savaneVitrineUiMode = 'vitrine';
    let savaneVitrineViewModeFabBound = false;
    let savaneVitrineViewModeMenuOpen = false;
    function savaneVitrineViewModeIconKey(mode) {
      if (mode === 'classic') return 'list';
      return 'vitrine';
    }

    function savaneVitrineViewModeIconUrl(mode) {
      const key = savaneVitrineViewModeIconKey(mode);
      return (SAVANE_VITRINE_VIEW_ICONS && SAVANE_VITRINE_VIEW_ICONS[key]) || '';
    }

    function savaneVitrinePaintViewModeIcon(el, mode) {
      if (!el) return;
      const iconUrl = savaneVitrineViewModeIconUrl(mode);
      if (!iconUrl) return;
      const mask = 'url("' + iconUrl + '")';
      el.style.maskImage = mask;
      el.style.webkitMaskImage = mask;
    }

    function savaneVitrineCloseViewModeMenu() {
      const fab = document.getElementById('savane-vitrine-view-mode-fab');
      if (!fab) return;
      savaneVitrineViewModeMenuOpen = false;
      fab.classList.remove('is-open');
      const trigger = fab.querySelector('.savane-vitrine-view-mode-fab-trigger');
      trigger?.setAttribute('aria-expanded', 'false');
    }

    function savaneVitrineToggleViewModeMenu() {
      const fab = document.getElementById('savane-vitrine-view-mode-fab');
      if (!fab) return;
      savaneVitrineViewModeMenuOpen = !savaneVitrineViewModeMenuOpen;
      fab.classList.toggle('is-open', savaneVitrineViewModeMenuOpen);
      const trigger = fab.querySelector('.savane-vitrine-view-mode-fab-trigger');
      trigger?.setAttribute('aria-expanded', savaneVitrineViewModeMenuOpen ? 'true' : 'false');
    }

    function savaneVitrineSyncClassicDetalhesChrome() {
      const root = document.documentElement;
      const classicMobile =
        savaneVitrineUiMode === 'classic' &&
        typeof SAVANE_VITRINE_LAYOUT !== 'undefined' &&
        SAVANE_VITRINE_LAYOUT &&
        !savaneVitrineIsDesktopVitrine();
      const filterFab = document.getElementById('b2b-facet-filter-fab');
      if (filterFab) {
        if (classicMobile || (savaneVitrineUiMode === 'classic' && typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT)) {
          filterFab.classList.remove('is-visible', 'is-menu-open');
          filterFab.hidden = true;
        } else if (typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT) {
          filterFab.hidden = false;
        }
      }
      const block = document.getElementById('b2b-facet-masthead-block');
      if (classicMobile && block) {
        const h = Math.max(0, Math.round(block.getBoundingClientRect().height));
        root.style.setProperty('--savane-classic-head-inset', h + 'px');
        if (typeof savaneSyncSidebarTop === 'function') savaneSyncSidebarTop();
      } else {
        root.style.removeProperty('--savane-classic-head-inset');
      }
    }

    let savaneVitrineClassicChromeObs = null;
    function savaneVitrineEnsureClassicDetalhesChromeObs() {
      if (savaneVitrineClassicChromeObs || typeof ResizeObserver === 'undefined') return;
      const block = document.getElementById('b2b-facet-masthead-block');
      if (!block) return;
      savaneVitrineClassicChromeObs = new ResizeObserver(() => savaneVitrineSyncClassicDetalhesChrome());
      savaneVitrineClassicChromeObs.observe(block);
    }

    function savaneVitrineSyncUiChromeClasses() {
      document.documentElement.classList.toggle('savane-vitrine-ui-grid', savaneVitrineUiMode === 'grid');
      document.documentElement.classList.toggle('savane-vitrine-ui-classic', savaneVitrineUiMode === 'classic');
      savaneVitrineEnsureClassicDetalhesChromeObs();
      savaneVitrineSyncClassicDetalhesChrome();
    }

    function savaneVitrineGetUiMode() {
      return savaneVitrineUiMode;
    }

    function savaneVitrineBindLikesBrowseBar(bar) {
      if (!bar || bar.dataset.savaneLikesBrowseBarBound === '1') return;
      bar.dataset.savaneLikesBrowseBarBound = '1';
      bar.querySelector('[data-savane-likes-browse-close]')?.addEventListener('click', () => {
        if (typeof filterLikesOnly !== 'undefined' && filterLikesOnly && typeof toggleFilterLikesOnly === 'function') {
          toggleFilterLikesOnly();
          return;
        }
        if (typeof savaneVitrineExitLikesBrowseMode === 'function') savaneVitrineExitLikesBrowseMode();
      });
      bar.querySelector('[data-savane-likes-browse-reset]')?.addEventListener('click', () => {
        if (typeof resetAllLikes === 'function') resetAllLikes();
      });
    }

    function savaneVitrineEnsureLikesBrowseBar() {
      let bar = document.getElementById('savane-likes-browse-bar');
      const barHtml =
        '<p class="savane-likes-browse-bar-text">Minhas curtidas</p>' +
        '<div class="savane-likes-browse-bar-actions">' +
        '<button type="button" class="savane-likes-browse-bar-reset" data-savane-likes-browse-reset>Zerar curtidas</button>' +
        '<button type="button" class="savane-likes-browse-bar-close" data-savane-likes-browse-close>Fechar e voltar à vitrine</button>' +
        '</div>';
      if (bar) {
        if (!bar.querySelector('[data-savane-likes-browse-reset]')) bar.innerHTML = barHtml;
        savaneVitrineBindLikesBrowseBar(bar);
        return;
      }
      const anchor =
        document.querySelector('.b2b-facet-masthead-wrap') ||
        document.querySelector('.wrap.savane-wrap-with-filters') ||
        document.getElementById('catalogo');
      if (!anchor) return;
      bar = document.createElement('div');
      bar.id = 'savane-likes-browse-bar';
      bar.className = 'savane-likes-browse-bar';
      bar.hidden = true;
      bar.setAttribute('role', 'status');
      bar.innerHTML = barHtml;
      anchor.insertAdjacentElement('afterend', bar);
      savaneVitrineBindLikesBrowseBar(bar);
    }

    function savaneVitrineSyncLikesBrowseChrome() {
      const on = typeof filterLikesOnly !== 'undefined' && filterLikesOnly;
      document.documentElement.classList.toggle('savane-likes-browse-active', on);
      savaneVitrineEnsureLikesBrowseBar();
      const bar = document.getElementById('savane-likes-browse-bar');
      if (bar) bar.hidden = !on;
      savaneVitrineSyncViewModeFab();
    }

    function savaneVitrineEnterLikesBrowseMode() {
      if (typeof savaneCloseFilterMenu === 'function') savaneCloseFilterMenu();
      savaneVitrineSyncLikesBrowseChrome();
      if (savaneVitrineUiMode !== 'classic') savaneVitrineEnterClassicCatalog();
      else if (savaneVitrineApplySearchOrig) savaneVitrineApplySearchOrig(document.getElementById('search')?.value || '');
      else if (typeof applySearch === 'function') applySearch(document.getElementById('search')?.value || '');
    }

    function savaneVitrineExitLikesBrowseMode() {
      savaneVitrineSyncLikesBrowseChrome();
      if (savaneVitrineUiMode === 'classic') savaneVitrineEnterVitrineFromClassic();
      else if (typeof applySearch === 'function') applySearch(document.getElementById('search')?.value || '');
    }

    function savaneVitrineSelectViewMode(mode) {
      savaneVitrineCloseViewModeMenu();
      if (mode === 'vitrine' && typeof filterLikesOnly !== 'undefined' && filterLikesOnly) return;
      if (mode === savaneVitrineUiMode) return;
      if (mode === 'vitrine') {
        if (savaneVitrineUiMode === 'classic') savaneVitrineEnterVitrineFromClassic();
        else {
          savaneVitrineUiMode = 'vitrine';
          mountExitGrid();
          document.documentElement.classList.remove('savane-vitrine-ui-classic');
          const mount = document.getElementById('savane-vitrine-mount');
          if (mount) mount.hidden = false;
          savaneVitrineRenderAll();
          savaneVitrineRenderFormatRail();
        }
        savaneVitrineSyncViewModeFab();
        return;
      }
      if (mode === 'classic') savaneVitrineEnterClassicCatalog();
    }

    function savaneVitrineEnsureViewModeFab() {
      const header = document.querySelector('.b2b-facet-masthead-wrap header.savane-masthead');
      if (!header) return null;
      let fab = document.getElementById('savane-vitrine-view-mode-fab');
      if (!fab) {
        fab = document.createElement('div');
        fab.id = 'savane-vitrine-view-mode-fab';
        fab.className = 'savane-vitrine-view-mode-fab';
        fab.innerHTML =
          '<button type="button" class="savane-vitrine-view-mode-fab-trigger" aria-expanded="false" aria-haspopup="true" aria-label="Modo de visualização">' +
          '<span class="savane-vitrine-view-mode-icon savane-vitrine-view-mode-icon-trigger" aria-hidden="true"></span></button>' +
          '<div class="savane-vitrine-view-mode-menu" role="menu" aria-label="Escolher modo"></div>';
        header.appendChild(fab);
        const menu = fab.querySelector('.savane-vitrine-view-mode-menu');
        [
          ['vitrine', 'Modo vitrine'],
          ['classic', 'Modo detalhes'],
        ].forEach(([mode, lbl]) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'savane-vitrine-view-mode-menu-item';
          btn.dataset.viewMode = mode;
          btn.setAttribute('role', 'menuitem');
          btn.setAttribute('aria-label', lbl);
          btn.innerHTML = '<span class="savane-vitrine-view-mode-icon" aria-hidden="true"></span>';
          menu.appendChild(btn);
        });
      }
      if (!savaneVitrineViewModeFabBound) {
        savaneVitrineViewModeFabBound = true;
        fab.querySelector('.savane-vitrine-view-mode-fab-trigger')?.addEventListener('click', (e) => {
          e.stopPropagation();
          savaneVitrineToggleViewModeMenu();
        });
        fab.querySelector('.savane-vitrine-view-mode-menu')?.addEventListener('click', (e) => {
          const item = e.target.closest('.savane-vitrine-view-mode-menu-item');
          if (!item || item.disabled) return;
          savaneVitrineSelectViewMode(item.dataset.viewMode);
        });
        document.addEventListener('click', (e) => {
          if (!savaneVitrineViewModeMenuOpen) return;
          if (e.target.closest('#savane-vitrine-view-mode-fab')) return;
          savaneVitrineCloseViewModeMenu();
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            savaneVitrineCloseViewModeMenu();
            if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) {
              savaneVitrineCloseMobileSearch();
              document.getElementById('savane-vitrine-mobile-search-toggle')?.setAttribute('aria-expanded', 'false');
            }
          }
        });
      }
      return fab;
    }

    function savaneVitrineSyncViewModeFab() {
      const fab = savaneVitrineEnsureViewModeFab();
      if (!fab) return;
      fab.querySelector('[data-view-mode="grid"]')?.remove();
      if (savaneVitrineUiMode === 'grid') {
        savaneVitrineUiMode = 'vitrine';
        mountExitGrid();
      }
      const toggle = document.getElementById('savane-vitrine-grid-toggle');
      if (toggle) toggle.hidden = true;
      savaneVitrinePaintViewModeIcon(
        fab.querySelector('.savane-vitrine-view-mode-icon-trigger'),
        savaneVitrineUiMode === 'classic' ? 'classic' : 'vitrine',
      );
      const likesBrowseLock = typeof filterLikesOnly !== 'undefined' && filterLikesOnly;
      fab.querySelectorAll('.savane-vitrine-view-mode-menu-item').forEach((item) => {
        const mode = item.dataset.viewMode;
        const on = mode === 'vitrine' ? savaneVitrineUiMode === 'vitrine' : savaneVitrineUiMode === 'classic';
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-checked', on ? 'true' : 'false');
        if (mode === 'vitrine') {
          item.disabled = likesBrowseLock;
          item.classList.toggle('is-disabled', likesBrowseLock);
          item.setAttribute('aria-disabled', likesBrowseLock ? 'true' : 'false');
        }
        savaneVitrinePaintViewModeIcon(item.querySelector('.savane-vitrine-view-mode-icon'), mode);
      });
      savaneVitrineSyncUiChromeClasses();
    }

    function savaneVitrineEnterClassicCatalog() {
      savaneVitrineUiMode = 'classic';
      savaneVitrineCloseViewModeMenu();
      document.documentElement.classList.remove('savane-vitrine-ui-grid');
      document.documentElement.classList.add('savane-vitrine-ui-classic');
      mountExitGrid();
      const mount = document.getElementById('savane-vitrine-mount');
      if (mount) {
        mount.hidden = false;
        mount.classList.add('is-format-chrome-only');
        mount.classList.remove('is-grid-view');
      }
      savaneVitrineCloseFormatSheet();
      if (typeof renderCatalogoClassicBody === 'function') renderCatalogoClassicBody();
      else if (savaneVitrineApplySearchOrig) {
        savaneVitrineApplySearchOrig(document.getElementById('search')?.value || '');
      }
      savaneVitrineRenderFormatRail();
      savaneVitrineSyncViewModeFab();
      savaneVitrineBootstrapMobileSearch();
      requestAnimationFrame(() => {
        document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    function savaneVitrineEnterVitrineFromClassic() {
      savaneVitrineUiMode = 'vitrine';
      savaneVitrineCloseViewModeMenu();
      document.documentElement.classList.remove('savane-vitrine-ui-classic');
      const mount = document.getElementById('savane-vitrine-mount');
      if (mount) {
        mount.hidden = false;
        mount.classList.remove('is-format-chrome-only');
      }
      mountExitGrid();
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
      savaneVitrineRenderFormatRail();
      savaneVitrineSyncViewModeFab();
    }

    function savaneVitrineSyncGridToggleChrome() {
      const icon = document.querySelector('#savane-vitrine-grid-toggle .savane-vitrine-grid-toggle-icon');
      if (icon) savaneVitrinePaintViewModeIcon(icon, 'grid');
    }

    function savaneVitrineBindViewUiOnce() {
      if (savaneVitrineViewBound) return;
      savaneVitrineViewBound = true;
      const gridBtn = document.getElementById('savane-vitrine-grid-toggle');
      savaneVitrineSyncGridToggleChrome();
      gridBtn?.addEventListener('click', () => {
        const mount = document.getElementById('savane-vitrine-mount');
        const on = !mount?.classList.contains('is-grid-view');
        if (on) {
          if (savaneVitrineVisible.length < SAVANE_VITRINE_GRID_MIN) return;
          mountEnterGrid();
        } else {
          mountExitGrid();
          savaneVitrineRenderAll();
        }
        savaneVitrineSyncViewModeFab();
      });
      document.getElementById('savane-vitrine-filmstrip')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.savane-vitrine-film-thumb');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        if (!Number.isFinite(idx)) return;
        savaneVitrineFocusIdx = savaneVitrineClamp(idx, 0, Math.max(0, savaneVitrineVisible.length - 1));
        mountExitGrid();
        savaneVitrineRenderAll();
      });
      const strip = document.getElementById('savane-vitrine-filmstrip');
      if (strip && !strip.dataset.wheelBound) {
        strip.dataset.wheelBound = '1';
        strip.addEventListener(
          'wheel',
          (e) => {
            if (savaneVitrineFormatNavBusy) return;
            const dx = e.deltaX;
            const dy = e.deltaY;
            if (savaneVitrineIsDesktopVitrine() && Math.abs(dy) > Math.abs(dx) * 0.55) {
              if (Math.abs(dy) >= 8) {
                e.preventDefault();
                savaneVitrineStepFormato(dy > 0 ? 1 : -1);
              }
              return;
            }
            if (Math.abs(dx) <= Math.abs(dy) * 0.6) return;
            strip.scrollLeft += dx;
            e.preventDefault();
          },
          { passive: false },
        );
      }
    }

    function mountEnterGrid() {
      const mount = document.getElementById('savane-vitrine-mount');
      const gridEl = document.getElementById('savane-vitrine-grid');
      const gridBtn = document.getElementById('savane-vitrine-grid-toggle');
      const dock = document.getElementById('savane-vitrine-dock');
      if (!mount || !gridEl || !savaneVitrineVisible.length) return;
      savaneVitrineSyncDesktopUiClass();
      if (typeof ensurePdfThumbsCatalogLoaded === 'function') {
        ensurePdfThumbsCatalogLoaded().catch(() => {});
      }
      document.documentElement.classList.remove('savane-vitrine-ui-classic');
      mount.hidden = false;
      mount.classList.remove('is-format-chrome-only');
      gridEl.hidden = false;
      mount.classList.add('is-grid-view');
      savaneVitrineUiMode = 'grid';
      if (dock) dock.hidden = true;
      savaneVitrineClosePackSheet();
      if (gridBtn) gridBtn.setAttribute('aria-pressed', 'true');
      savaneVitrineRenderGrid();
      savaneVitrineRenderFormatRail();
      savaneVitrineSyncUiChromeClasses();
      savaneVitrineSyncGridMobileFeedChrome();
      savaneVitrineSyncViewModeFab();
    }

    function mountExitGrid() {
      const mount = document.getElementById('savane-vitrine-mount');
      const gridEl = document.getElementById('savane-vitrine-grid');
      const gridBtn = document.getElementById('savane-vitrine-grid-toggle');
      mount?.classList.add('is-lookbook-dock');
      mount?.classList.remove('is-grid-view', 'is-grid-mobile-feed');
      if (gridBtn) gridBtn.setAttribute('aria-pressed', 'false');
      if (savaneVitrineUiMode === 'grid') savaneVitrineUiMode = 'vitrine';
      const showToggle = savaneVitrineVisible.length >= SAVANE_VITRINE_GRID_MIN;
      if (gridEl && !showToggle) gridEl.hidden = true;
      savaneVitrineSyncUiChromeClasses();
      savaneVitrineSyncViewModeFab();
    }

    function savaneVitrineFilmstripScrollThumbIntoView(thumbEl, smooth) {
      const wrap = thumbEl?.closest('.savane-vitrine-filmstrip-wrap');
      const strip = document.getElementById('savane-vitrine-filmstrip');
      if (!thumbEl || !strip || !wrap) return;
      const behavior = smooth !== false ? 'smooth' : 'auto';
      try {
        thumbEl.scrollIntoView({ behavior, inline: 'center', block: 'nearest' });
      } catch (_) {
        const thumbRect = thumbEl.getBoundingClientRect();
        const wrapRect = wrap.getBoundingClientRect();
        const stripRect = strip.getBoundingClientRect();
        const thumbCenter = thumbRect.left + thumbRect.width / 2;
        const wrapCenter = wrapRect.left + wrapRect.width / 2;
        const delta = thumbCenter - wrapCenter;
        strip.scrollLeft = savaneVitrineClamp(
          strip.scrollLeft + delta,
          0,
          Math.max(0, strip.scrollWidth - strip.clientWidth),
        );
      }
    }

    function savaneVitrineSyncFilmstripActive(smooth) {
      savaneVitrineFilmstripPaintIdx = savaneVitrineFocusIdx;
      const strip = document.getElementById('savane-vitrine-filmstrip');
      if (!strip) return;
      let activeEl = null;
      strip.querySelectorAll('.savane-vitrine-film-thumb').forEach((el) => {
        const idx = Number(el.dataset.idx);
        const active = idx === savaneVitrineFocusIdx;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active) activeEl = el;
      });
      if (activeEl) {
        savaneVitrineFilmstripScrollThumbIntoView(activeEl, smooth);
      }
    }

    function savaneVitrineRenderFilmstrip() {
      savaneVitrineBindViewUiOnce();
      const strip = document.getElementById('savane-vitrine-filmstrip');
      const gridBtn = document.getElementById('savane-vitrine-grid-toggle');
      const gridEl = document.getElementById('savane-vitrine-grid');
      if (!strip) return;
      if (!savaneVitrineVisible.length) {
        strip.innerHTML = '';
        strip.removeAttribute('data-sig');
        savaneVitrineFilmstripPaintIdx = -1;
        if (gridBtn) gridBtn.hidden = true;
        if (gridEl) gridEl.hidden = true;
        return;
      }
      const sig = savaneVitrineVisible.map((it) => String(it.codigo_tintao || '')).join('|');
      if (
        strip.dataset.sig === sig &&
        strip.querySelectorAll('.savane-vitrine-film-thumb').length === savaneVitrineVisible.length
      ) {
        savaneVitrineSyncFilmstripActive();
        return;
      }
      strip.dataset.sig = sig;
      const showGridToggle = savaneVitrineVisible.length >= SAVANE_VITRINE_GRID_MIN;
      const gridOpen = document.getElementById('savane-vitrine-mount')?.classList.contains('is-grid-view');
      if (gridBtn) {
        gridBtn.hidden = !showGridToggle;
        if (!gridBtn.hidden) savaneVitrineSyncGridToggleChrome();
      }
      if (gridEl) {
        gridEl.hidden = !showGridToggle && !gridOpen && !savaneVitrineWantGridBrowse();
      }
      const parts = [];
      savaneVitrineVisible.forEach((item, idx) => {
        const src = savaneVitrineImageForItem(item);
        const title = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
        const active = idx === savaneVitrineFocusIdx;
        const itemFmt = item.filter_fmt || item.formato || savaneVitrineFormatoFilter;
        const fmtMeta = savaneVitrineFormatAspectMeta(itemFmt);
        const plankFilm = savaneVitrineMoodIsPlankWide(fmtMeta, itemFmt);
        const thumbAspect = fmtMeta.ruler
          ? fmtMeta.aspect
          : plankFilm
            ? savaneVitrineMoodPieceAspect(item, fmtMeta)
            : '1 / 1';
        const rulerCls = fmtMeta.ruler ? ' is-ruler-fmt' : '';
        parts.push(
          '<button type="button" class="savane-vitrine-film-thumb' +
            rulerCls +
            (active ? ' is-active' : '') +
            '" data-idx="' +
            idx +
            '" style="--vitrine-thumb-aspect:' +
            thumbAspect +
            ';" role="option" aria-label="' +
            esc(title) +
            '" aria-selected="' +
            (active ? 'true' : 'false') +
            '">' +
            (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" />' : '·') +
            '</button>',
        );
      });
      strip.innerHTML = parts.join('');
      savaneVitrineBindThumbWindowImgs(strip);
      requestAnimationFrame(() => {
        savaneVitrineSyncFilmstripActive();
        strip.querySelectorAll('.savane-vitrine-film-thumb img').forEach((img) => {
          if (img.complete) savaneVitrineApplyThumbWindow(img);
        });
      });
    }

    function savaneVitrineGridUsesMobileFeed() {
      return !savaneVitrineIsDesktopVitrine() && savaneVitrineUiMode === 'grid';
    }

    function savaneVitrineSyncGridMobileFeedChrome() {
      const mount = document.getElementById('savane-vitrine-mount');
      mount?.classList.toggle('is-grid-mobile-feed', savaneVitrineGridUsesMobileFeed());
    }

    function savaneVitrineGridCardHtml(item, idx) {
      const title = typeof itemTitulo === 'function' ? itemTitulo(item) : '';
      const fab =
        typeof catalogCodigoFabricante === 'function' ? String(catalogCodigoFabricante(item) || '') : '';
      const precoHtml = typeof fmtPrecoHtml === 'function' ? fmtPrecoHtml(item.preco_m2) : '—';
      const active = idx === savaneVitrineFocusIdx ? ' is-active' : '';
      const fmtRaw = item.filter_fmt || item.formato || savaneVitrineFormatoFilter || '';
      const itemFmt = esc(fmtRaw);
      const fmtMeta = savaneVitrineFormatAspectMeta(fmtRaw);
      const thumbAspect = fmtMeta.aspect || '3 / 4';
      const squareFeedCls = fmtMeta.square ? ' is-grid-feed-square' : '';
      const fmtLabel = esc(String(item.formato || item.filter_fmt || savaneVitrineFormatoFilter || '').toUpperCase());
      const metaBits = [fmtLabel, fab ? esc(fab) : ''].filter(Boolean).join(' · ');
      return (
        '<button type="button" class="savane-vitrine-grid-card' + active + '" data-idx="' + idx + '">' +
        '<div class="savane-vitrine-grid-card-thumb' +
        squareFeedCls +
        '" data-fmt-key="' +
        itemFmt +
        '" style="--grid-feed-aspect:' +
        thumbAspect +
        '">' +
        '<div class="savane-vitrine-grid-photo-frame">' +
        savaneVitrineGridImgTag(item, idx) +
        '</div></div><div class="savane-vitrine-grid-card-body">' +
        (metaBits ? '<p class="savane-vitrine-grid-card-meta">' + metaBits + '</p>' : '') +
        '<p class="savane-vitrine-grid-card-title">' +
        esc(title) +
        '</p><div class="savane-vitrine-grid-card-row">' +
        '<span class="savane-vitrine-grid-card-price">' +
        precoHtml +
        '</span></div></div></button>'
      );
    }

    function savaneVitrineBindGridClick(grid) {
      if (!grid || grid.dataset.savaneGridClickBound === '1') return;
      grid.dataset.savaneGridClickBound = '1';
      grid.onclick = (e) => {
        const btn = e.target.closest('.savane-vitrine-grid-card');
        if (!btn) return;
        const idx = Number(btn.dataset.idx);
        if (!Number.isFinite(idx)) return;
        savaneVitrineFocusIdx = savaneVitrineClamp(idx, 0, savaneVitrineVisible.length - 1);
        savaneVitrineUiMode = 'vitrine';
        mountExitGrid();
        savaneVitrineRenderAll();
        savaneVitrineSyncViewModeFab();
      };
    }

    function savaneVitrineBindGridVirtualScroll() {
      const grid = document.getElementById('savane-vitrine-grid');
      if (!grid || savaneVitrineGridScrollBound) return;
      savaneVitrineGridScrollBound = true;
      let ticking = false;
      grid.addEventListener(
        'scroll',
        () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(() => {
            ticking = false;
            if (savaneVitrineUiMode !== 'grid') return;
            if (savaneVitrineGridShowCount >= savaneVitrineVisible.length) return;
            if (grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 300) {
              savaneVitrineRenderGrid({ reset: false });
            }
          });
        },
        { passive: true },
      );
    }

    function savaneVitrineRenderGrid(opts) {
      const grid = document.getElementById('savane-vitrine-grid');
      if (!grid || !savaneVitrineVisible.length) return;
      const reset = opts?.reset !== false;
      const keepCount = opts?.keepCount === true;
      const total = savaneVitrineVisible.length;

      if (!reset) {
        const inner = grid.querySelector('.savane-vitrine-grid-inner');
        if (!inner) {
          savaneVitrineRenderGrid({ reset: true });
          return;
        }
        const from = savaneVitrineGridShowCount;
        const next = Math.min(from + SAVANE_VITRINE_GRID_CHUNK, total);
        if (next <= from) return;
        const chunk = [];
        for (let idx = from; idx < next; idx++) {
          chunk.push(savaneVitrineGridCardHtml(savaneVitrineVisible[idx], idx));
        }
        const sentinel = inner.querySelector('.savane-vitrine-grid-sentinel');
        if (sentinel) sentinel.insertAdjacentHTML('beforebegin', chunk.join(''));
        else inner.insertAdjacentHTML('beforeend', chunk.join(''));
        savaneVitrineGridShowCount = next;
        if (savaneVitrineGridShowCount >= total && sentinel) sentinel.remove();
        savaneVitrineBindThumbWindowImgs(inner);
        savaneVitrineSyncGridMobileFeedChrome();
        inner.querySelectorAll('img').forEach((img) => {
          if (img.complete) savaneVitrineApplyGridThumb(img);
        });
        return;
      }

      if (!keepCount || !savaneVitrineGridShowCount) {
        savaneVitrineGridShowCount = Math.min(SAVANE_VITRINE_GRID_CHUNK, total);
      } else {
        savaneVitrineGridShowCount = Math.min(savaneVitrineGridShowCount, total);
      }
      const cards = [];
      for (let idx = 0; idx < savaneVitrineGridShowCount; idx++) {
        cards.push(savaneVitrineGridCardHtml(savaneVitrineVisible[idx], idx));
      }
      const tail =
        savaneVitrineGridShowCount < total
          ? '<div class="savane-vitrine-grid-sentinel" aria-hidden="true"></div>'
          : '';
      grid.innerHTML = '<div class="savane-vitrine-grid-inner">' + cards.join('') + tail + '</div>';
      savaneVitrineSyncGridMobileFeedChrome();
      savaneVitrineBindGridVirtualScroll();
      savaneVitrineBindGridClick(grid);
      savaneVitrineBindThumbWindowImgs(grid);
      requestAnimationFrame(() => {
        grid.querySelectorAll('.savane-vitrine-grid-card-thumb img').forEach((img) => {
          if (img.complete) savaneVitrineApplyGridThumb(img);
        });
      });
    }

    function savaneVitrineRenderAll() {
      if (savaneVitrineUiMode === 'classic') return;
      savaneVitrineDockPaintIdx = savaneVitrineFocusIdx;
      savaneVitrineRenderTrack();
      savaneVitrineRenderDock();
      savaneVitrineRenderFilmstrip();
      if (!savaneVitrineIsDesktopVitrine()) {
        requestAnimationFrame(() => {
          document.querySelectorAll('.savane-vitrine-slide.is-center img').forEach((img) => {
            if (img.complete) savaneVitrineApplyThumbWindow(img);
          });
        });
      }
      savaneVitrineUpdateStatCount();
      savaneVitrineSyncViewModeFab();
      if (savaneVitrinePendingGridAfterFormat) {
        savaneVitrinePendingGridAfterFormat = false;
        if (savaneVitrineUiMode === 'grid' && savaneVitrineWantGridBrowse()) mountEnterGrid();
        else if (savaneVitrineUiMode === 'vitrine') mountExitGrid();
      } else if (document.getElementById('savane-vitrine-mount')?.classList.contains('is-grid-view')) {
        savaneVitrineRenderGrid();
      }
    }

    function savaneVitrineStep(delta) {
      if (!savaneVitrineVisible.length) return;
      if (savaneVitrineLoopEnabled()) {
        savaneVitrineFocusIdx = savaneVitrineWrapIdx(savaneVitrineFocusIdx + delta);
      } else {
        savaneVitrineFocusIdx = Math.min(
          savaneVitrineVisible.length - 1,
          Math.max(0, savaneVitrineFocusIdx + delta),
        );
      }
      savaneVitrineDockPaintIdx = savaneVitrineFocusIdx;
      savaneVitrineRenderAll();
    }

    function savaneVitrineEndDrag(endTarget) {
      const { mode, dx, dy, tapTarget } = savaneVitrineDrag;
      const tapEl = endTarget || tapTarget;
      if (!mode && savaneVitrineDrag.startedOnPiece && savaneVitrineTryOpenExpandFromCenterTap(tapEl, dx, dy)) {
        savaneVitrineSuppressTapUntil = Date.now() + 520;
        savaneVitrineDrag.active = false;
        savaneVitrineDrag.mode = '';
        savaneVitrineDrag.dx = 0;
        savaneVitrineDrag.dy = 0;
        savaneVitrineDrag.velSamples = [];
        savaneVitrineDrag.tapTarget = null;
        savaneVitrineDrag.formatOnly = false;
        document.getElementById('savane-vitrine-stage')?.classList.remove('is-dragging', 'is-drag-v');
        return;
      }
      savaneVitrineSuppressClickAfterGesture(dx, dy);
      savaneVitrineDrag.active = false;
      const stage = document.getElementById('savane-vitrine-stage');
      stage?.classList.remove('is-dragging', 'is-drag-v');
      if (mode === 'h') {
        savaneVitrineSetFormatRollUi(false);
        const frac = savaneVitrineClampHorizontalDragFrac(
          savaneVitrineFracFromDragDx(dx) + savaneVitrineHDragBias,
        );
        const { vx } = savaneVitrineVelAvg();
        const velNudge = savaneVitrineClamp(-vx * 0.12, -0.48, 0.48);
        savaneVitrineCommitHorizontalDrag(frac + velNudge, () => {
          savaneVitrineUpdateStatCount();
        }, vx);
      } else if (mode === 'v') {
        const keys = savaneVitrineLastFormatoKeys;
        const baseIdx = savaneVitrineFormatRollBaseIdx(keys);
        const formatFrac = savaneVitrineClampFormatDragFrac(
          savaneVitrineVDragBias + -dy / SAVANE_VITRINE_FORMAT_LINE,
        );
        const { vy } = savaneVitrineVelAvg();
        const velFormats = savaneVitrineClamp(-vy * 0.17, -SAVANE_VITRINE_FORMAT_VEL_MAX, SAVANE_VITRINE_FORMAT_VEL_MAX);
        let total = formatFrac + velFormats;
        let steps = Math.round(total);
        if (steps === 0 && Math.abs(total) >= SAVANE_VITRINE_FORMAT_COMMIT) {
          steps = total > 0 ? 1 : -1;
        }
        if (steps === 0 && Math.abs(formatFrac) >= 0.2) {
          steps = formatFrac > 0 ? 1 : -1;
        }
        if (steps === 0 && Math.abs(dy) >= 12) {
          steps = dy < 0 ? 1 : -1;
        }
        steps = savaneVitrineClamp(steps, -SAVANE_VITRINE_FORMAT_MAX_STEPS, SAVANE_VITRINE_FORMAT_MAX_STEPS);
        steps = savaneVitrineClamp(steps, -baseIdx, Math.max(0, keys.length - 1 - baseIdx));
        const startIdx = baseIdx + formatFrac;
        const target = baseIdx + steps;
        if (steps === 0) {
          savaneVitrineSetFormatRollUi(true);
          stage?.classList.remove('is-format-limit-top', 'is-format-limit-bottom');
          savaneVitrineCancelFormatRollSnap(true);
          const settleMs = SAVANE_VITRINE_FORMAT_SETTLE_MS;
          const inner = savaneVitrineCenterPlateInner();
          const breeze = inner?.querySelector('.savane-vitrine-plate-breeze');
          const settleBack = () => {
            savaneVitrineClearPlateSnapEndListener();
            savaneVitrineCancelFormatRollSnap(true);
            savaneVitrineVDragBias = 0;
            savaneVitrineTeardownPlateBreeze(inner);
            savaneVitrineSetFormatRollUi(false);
          };
          if (breeze) {
            const dir = Number(breeze.dataset.dir) || 1;
            const shift = SAVANE_VITRINE_FORMAT_BREEZE_SHIFT;
            inner.style.setProperty('--savane-vitrine-breeze-ms', settleMs + 'ms');
            breeze.classList.remove('is-breeze-blur');
            breeze.classList.add('is-snapping');
            const out = breeze.querySelector('.is-outgoing');
            const inc = breeze.querySelector('.is-incoming');
            if (dir > 0) {
              if (out) out.style.transform = 'translate3d(0,0,0)';
              if (inc) inc.style.transform = 'translate3d(0,' + shift + 'px,0)';
            } else {
              if (out) out.style.transform = 'translate3d(0,' + -shift + 'px,0)';
              if (inc) inc.style.transform = 'translate3d(0,0,0)';
            }
            const el = out || inc;
            if (el) {
              const onRollEnd = (ev) => {
                if (ev.propertyName !== 'transform') return;
                settleBack();
              };
              savaneVitrinePlateSnapEndBound = { el, fn: onRollEnd };
              el.addEventListener('transitionend', onRollEnd);
            }
            savaneVitrineRollSnapTimer = setTimeout(settleBack, settleMs + 48);
          } else {
            settleBack();
          }
        } else {
          savaneVitrineSnapPlateFormatFrom(startIdx, target, vy);
        }
      }
      savaneVitrineDrag.mode = '';
      savaneVitrineDrag.dx = 0;
      savaneVitrineDrag.dy = 0;
      savaneVitrineDrag.velSamples = [];
      savaneVitrineDrag.startedOnStage = false;
      savaneVitrineDrag.startedOnPiece = false;
      savaneVitrineDrag.formatOnly = false;
    }

    function savaneVitrineGestureArmPointerDown() {
      if (savaneVitrineFormatApplyTimer) {
        savaneVitrineCancelFormatApplyHold();
        savaneVitrineSetFormatRollUi(true);
      }
      if (savaneVitrineFormatRollAnim || savaneVitrineRollSnapTimer) {
        savaneVitrineVDragBias = savaneVitrineInterruptFormatRoll();
      } else {
        savaneVitrineCancelFormatRollSnap(true);
        savaneVitrineVDragBias = 0;
      }
      if (savaneVitrineHSnapAnim || savaneVitrineHSnapTimer) {
        savaneVitrineHDragBias = savaneVitrineInterruptHSnap();
      } else {
        savaneVitrineCancelHSnap(true);
        savaneVitrineHDragBias = 0;
      }
    }

    function savaneVitrineGestureSurfaceActive() {
      if (typeof SAVANE_VITRINE_LAYOUT === 'undefined' || !SAVANE_VITRINE_LAYOUT) return false;
      if (savaneVitrineUiMode === 'classic' || savaneVitrineUiMode === 'grid') return false;
      if (typeof savaneVitrineKeyboardOverlaysOpen === 'function' && savaneVitrineKeyboardOverlaysOpen()) {
        return false;
      }
      return true;
    }

    function savaneVitrineGestureIgnoreTarget(el) {
      if (!el || !el.closest) return true;
      const shell = document.getElementById('app-shell');
      if (!shell || !shell.contains(el)) return true;
      if (
        el.closest(
          '.toolbar, #fab-stack, .savane-filter-drawer, .savane-filter-sheet, .regime-panel, #catalog-confirm, #pedido-drawer, #lightbox',
        )
      ) {
        return true;
      }
      if (
        el.closest(
          'input, textarea, select, button, a, label, [contenteditable="true"], .savane-vitrine-format-sheet, .savane-vitrine-pack-sheet, #savane-vitrine-expand',
        )
      ) {
        return true;
      }
      return false;
    }

    function savaneVitrineGestureOnCeramicPiece(el) {
      if (!el?.closest) return false;
      return !!el.closest(
        '.savane-vitrine-slide.is-center .savane-vitrine-prism-face, .savane-vitrine-slide.is-center .savane-vitrine-slide-inner, .savane-vitrine-slide.is-center img.savane-vitrine-piece-face, .savane-vitrine-slide.is-center img.savane-vitrine-piece-trim',
      );
    }

    function savaneVitrineBindStageGestures() {
      const shell = document.getElementById('app-shell');
      const stage = document.getElementById('savane-vitrine-stage');
      if (!shell || !stage || stage.dataset.gesturesBound) return;
      stage.dataset.gesturesBound = '1';
      const stageLike = document.getElementById('savane-vitrine-stage-like');
      if (stageLike && !stageLike.dataset.bound) {
        stageLike.dataset.bound = '1';
        stageLike.addEventListener('pointerdown', (e) => e.stopPropagation());
        stageLike.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (typeof toggleLike !== 'function') return;
          const cod = stageLike.dataset.cod || savaneVitrineDockActiveCod();
          if (!cod) return;
          toggleLike(cod);
          savaneVitrineSyncLikeBtn(stageLike, cod);
        });
      }
      const stageDown = (e) => {
        if (!savaneVitrineGestureSurfaceActive()) return;
        if (e.target.closest('.savane-vitrine-nav')) return;
        if (e.target.closest('.savane-like-btn--stage-float')) return;
        savaneVitrineGestureArmPointerDown();
        savaneVitrineDrag.active = true;
        savaneVitrineDrag.formatOnly = false;
        savaneVitrineDrag.mode = '';
        savaneVitrineDrag.x0 = e.clientX;
        savaneVitrineDrag.y0 = e.clientY;
        savaneVitrineDrag.dx = 0;
        savaneVitrineDrag.dy = 0;
        savaneVitrineDrag.pointerId = e.pointerId;
        savaneVitrineDrag.velSamples = [{ t: Date.now(), x: e.clientX, y: e.clientY }];
        savaneVitrineDrag.tapTarget = e.target;
        savaneVitrineDrag.startedOnStage = true;
        savaneVitrineDrag.startedOnPiece = savaneVitrineGestureOnCeramicPiece(e.target);
      };
      const stageMove = (e) => {
        if (!savaneVitrineDrag.active || savaneVitrineDrag.formatOnly) return;
        if (savaneVitrineDrag.pointerId != null && e.pointerId !== savaneVitrineDrag.pointerId) return;
        savaneVitrineVelPush(e.clientX, e.clientY);
        const dx = e.clientX - savaneVitrineDrag.x0;
        const dy = e.clientY - savaneVitrineDrag.y0;
        if (!savaneVitrineDrag.mode) {
          if (Math.abs(dx) < SAVANE_VITRINE_GESTURE_LOCK && Math.abs(dy) < SAVANE_VITRINE_GESTURE_LOCK) return;
          const desk = savaneVitrineIsDesktopVitrine();
          const ax = Math.abs(dx) * (desk ? 1.65 : 1.12);
          const ay = Math.abs(dy) * (desk ? 0.95 : 1.28);
          const wantVertical = ax <= ay && savaneVitrineFormatVerticalEnabled();
          savaneVitrineDrag.mode = wantVertical ? 'v' : 'h';
          try {
            stage.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        savaneVitrineDrag.dx = dx;
        savaneVitrineDrag.dy = dy;
        savaneVitrineApplyDragVisuals();
      };
      const stageUp = (e) => {
        if (!savaneVitrineDrag.active || savaneVitrineDrag.formatOnly) return;
        if (savaneVitrineDrag.pointerId != null && e.pointerId !== savaneVitrineDrag.pointerId) return;
        savaneVitrineDrag.dx = e.clientX - savaneVitrineDrag.x0;
        savaneVitrineDrag.dy = e.clientY - savaneVitrineDrag.y0;
        try {
          stage.releasePointerCapture(e.pointerId);
        } catch (_) {}
        savaneVitrineEndDrag(e.target);
      };
      stage.addEventListener('pointerdown', stageDown, { capture: true });
      stage.addEventListener('pointermove', stageMove);
      stage.addEventListener('pointerup', stageUp);
      stage.addEventListener('pointercancel', stageUp);

      if (!shell.dataset.vitrineFormatGesturesBound) {
        shell.dataset.vitrineFormatGesturesBound = '1';
        const formatDown = (e) => {
          if (!savaneVitrineGestureSurfaceActive()) return;
          if (e.target.closest('#savane-vitrine-stage')) return;
          if (savaneVitrineGestureIgnoreTarget(e.target)) return;
          if (!savaneVitrineFormatVerticalEnabled()) return;
          savaneVitrineGestureArmPointerDown();
          savaneVitrineDrag.active = true;
          savaneVitrineDrag.formatOnly = true;
          savaneVitrineDrag.mode = '';
          savaneVitrineDrag.x0 = e.clientX;
          savaneVitrineDrag.y0 = e.clientY;
          savaneVitrineDrag.dx = 0;
          savaneVitrineDrag.dy = 0;
          savaneVitrineDrag.pointerId = e.pointerId;
          savaneVitrineDrag.velSamples = [{ t: Date.now(), x: e.clientX, y: e.clientY }];
          savaneVitrineDrag.tapTarget = e.target;
          savaneVitrineDrag.startedOnStage = false;
          savaneVitrineDrag.startedOnPiece = false;
        };
        const formatMove = (e) => {
          if (!savaneVitrineDrag.active || !savaneVitrineDrag.formatOnly) return;
          if (savaneVitrineDrag.pointerId != null && e.pointerId !== savaneVitrineDrag.pointerId) return;
          savaneVitrineVelPush(e.clientX, e.clientY);
          const dx = e.clientX - savaneVitrineDrag.x0;
          const dy = e.clientY - savaneVitrineDrag.y0;
          if (!savaneVitrineDrag.mode) {
            if (Math.abs(dx) < SAVANE_VITRINE_GESTURE_LOCK && Math.abs(dy) < SAVANE_VITRINE_GESTURE_LOCK) return;
            if (Math.abs(dy) < Math.abs(dx) * 0.55) {
              savaneVitrineDrag.active = false;
              savaneVitrineDrag.formatOnly = false;
              return;
            }
            savaneVitrineDrag.mode = 'v';
            try {
              shell.setPointerCapture(e.pointerId);
            } catch (_) {}
          }
          savaneVitrineDrag.dx = dx;
          savaneVitrineDrag.dy = dy;
          savaneVitrineApplyDragVisuals();
        };
        const formatUp = (e) => {
          if (!savaneVitrineDrag.active || !savaneVitrineDrag.formatOnly) return;
          if (savaneVitrineDrag.pointerId != null && e.pointerId !== savaneVitrineDrag.pointerId) return;
          savaneVitrineDrag.dx = e.clientX - savaneVitrineDrag.x0;
          savaneVitrineDrag.dy = e.clientY - savaneVitrineDrag.y0;
          try {
            shell.releasePointerCapture(e.pointerId);
          } catch (_) {}
          savaneVitrineEndDrag(e.target);
        };
        shell.addEventListener('pointerdown', formatDown, { capture: true });
        shell.addEventListener('pointermove', formatMove);
        shell.addEventListener('pointerup', formatUp);
        shell.addEventListener('pointercancel', formatUp);
      }

      shell.addEventListener(
        'wheel',
        (e) => {
          if (!savaneVitrineGestureSurfaceActive()) return;
          if (savaneVitrineGestureIgnoreTarget(e.target)) return;
          if (document.getElementById('savane-vitrine-stage')?.classList.contains('is-format-plate-drag')) return;
          if (Math.abs(e.deltaX) < 2 && Math.abs(e.deltaY) < 2) return;
          const inModelBand = !!e.target.closest('#savane-vitrine-stage');
          let step = 0;
          if (savaneVitrineIsDesktopVitrine()) {
            const dx = e.deltaX;
            const dy = e.deltaY;
            if (Math.abs(dx) > Math.abs(dy) * 0.55) {
              if (!inModelBand) return;
              if (dx > 5) step = 1;
              else if (dx < -5) step = -1;
            } else if (Math.abs(dy) >= 8) {
              e.preventDefault();
              savaneVitrineStepFormato(dy > 0 ? 1 : -1);
              return;
            }
          } else {
            const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.05;
            if (horiz) {
              if (!inModelBand) return;
              if (e.deltaX > 8) step = 1;
              else if (e.deltaX < -8) step = -1;
            } else if (Math.abs(e.deltaY) >= 8) {
              e.preventDefault();
              savaneVitrineStepFormato(e.deltaY > 0 ? 1 : -1);
              return;
            }
          }
          if (!step) return;
          e.preventDefault();
          savaneVitrineStep(step);
        },
        { passive: false },
      );
    }

    function savaneVitrineApplyFilters(termRaw) {
      savaneVitrineRebuildVisibleList(termRaw);
      savaneVitrineRenderAll();
      savaneVitrinePreloadAdjacentFormats(termRaw);
      if (typeof savaneFilterUpdateSidebarSummary === 'function') savaneFilterUpdateSidebarSummary();
    }

    function savaneVitrinePatchApplySearch() {
      if (savaneVitrineApplySearchOrig || typeof applySearch !== 'function') return;
      savaneVitrineApplySearchOrig = applySearch;
      applySearch = function (termRaw, opts) {
        if (typeof SAVANE_VITRINE_LAYOUT !== 'undefined' && SAVANE_VITRINE_LAYOUT) {
          const term = String(termRaw || '').trim();
          if (savaneVitrineShouldUseSearchPicker()) {
            if (opts && opts.commitPick) {
              if (!savaneVitrineCommitSearchPick(termRaw)) savaneVitrineRenderSearchSuggest(termRaw);
              return;
            }
            if (!term) {
              savaneVitrineHideSearchSuggest();
              if (savaneVitrineUiMode === 'classic' && savaneVitrineApplySearchOrig) {
                savaneVitrineApplySearchOrig('');
                savaneVitrineRefreshFormatNavFromFilters();
              } else {
                savaneVitrineApplyFilters('');
                savaneVitrineRefreshFormatNavFromFilters();
              }
              return;
            }
            savaneVitrineRenderSearchSuggest(termRaw);
            return;
          }
          savaneVitrineHideSearchSuggest();
          if (savaneVitrineUiMode === 'classic' && savaneVitrineApplySearchOrig) {
            savaneVitrineApplySearchOrig(termRaw);
            savaneVitrineRefreshFormatNavFromFilters();
            return;
          }
          savaneVitrineApplyFilters(termRaw);
          savaneVitrineRefreshFormatNavFromFilters();
          return;
        }
        const origOut = savaneVitrineApplySearchOrig(termRaw);
        savaneVitrineRefreshFormatNavFromFilters();
        return origOut;
      };
      const q = document.getElementById('search');
      if (q && !q.dataset.savaneVitrineEnterPickBound) {
        q.dataset.savaneVitrineEnterPickBound = '1';
        q.addEventListener(
          'keydown',
          (e) => {
            if (e.key !== 'Enter' || !savaneVitrineShouldUseSearchPicker()) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            applySearch(q.value || '', { commitPick: true });
          },
          true,
        );
      }
    }

    let savaneVitrinePendingGridAfterFormat = false;
    let savaneVitrineBooted = false;
    let savaneVitrineInitialRevealStarted = false;
    let savaneVitrineInitialRevealDone = false;
    let savaneVitrineInitialRevealResolve = null;
    const savaneVitrineInitialRevealPromise = new Promise((resolve) => {
      savaneVitrineInitialRevealResolve = resolve;
    });

    function savaneVitrineResolveInitialReveal() {
      if (savaneVitrineInitialRevealDone) return;
      savaneVitrineInitialRevealDone = true;
      savaneVitrineInitialRevealResolve?.();
    }

    function savaneVitrineKickInitialReveal() {
      if (savaneVitrineInitialRevealStarted) return;
      savaneVitrineInitialRevealStarted = true;
      if (savaneVitrineUiMode === 'classic' || !savaneVitrineLastFormatoKeys.length) {
        savaneVitrineResolveInitialReveal();
        return;
      }
      const keys = savaneVitrineLastFormatoKeys;
      const idx = Math.max(0, keys.indexOf(savaneVitrineFormatoFilter));
      savaneVitrineSetVoilaPending(true);
      savaneVitrineFormatCurtainEngage();
      savaneVitrineFormatCurtainCommitIdx = idx;
      void savaneVitrineRunFormatCurtainPipeline().catch(() => {
        savaneVitrineFormatCurtainDisengage();
        savaneVitrineSetVoilaPending(false);
        savaneVitrineResolveInitialReveal();
      });
    }

    window.savaneVitrineWhenBootFrameReady = function savaneVitrineWhenBootFrameReady() {
      if (savaneVitrineInitialRevealDone) return Promise.resolve();
      savaneVitrineKickInitialReveal();
      return savaneVitrineInitialRevealPromise;
    };
    let savaneVitrineKeyboardBound = false;
    let savaneVitrineQtyTypeBuffer = '';
    let savaneVitrineQtyTypeTimer = null;

    function savaneVitrineKeyboardQtyUnitOn() {
      return typeof QTY_UNIT !== 'undefined' && QTY_UNIT === 'palete';
    }

    function savaneVitrineResetQtyTypeBuffer() {
      savaneVitrineQtyTypeBuffer = '';
      if (savaneVitrineQtyTypeTimer) {
        clearTimeout(savaneVitrineQtyTypeTimer);
        savaneVitrineQtyTypeTimer = null;
      }
    }

    function savaneVitrineCommitQtyTypeBuffer() {
      if (!savaneVitrineQtyTypeBuffer) return;
      const n = savaneVitrineClampPaleteQty(parseInt(savaneVitrineQtyTypeBuffer, 10) || 0);
      savaneVitrineResetQtyTypeBuffer();
      savaneVitrineApplyDockQtyAbsolute(n);
    }

    function savaneVitrineScheduleQtyTypeCommit() {
      if (savaneVitrineQtyTypeTimer) clearTimeout(savaneVitrineQtyTypeTimer);
      savaneVitrineQtyTypeTimer = setTimeout(() => savaneVitrineCommitQtyTypeBuffer(), 720);
    }

    function savaneVitrineKeyboardOverlaysOpen() {
      const expand = document.getElementById('savane-vitrine-expand');
      if (expand && !expand.hidden) return true;
      const formatSheet = document.getElementById('savane-vitrine-format-sheet');
      if (formatSheet && !formatSheet.hidden) return true;
      const packSheet = document.getElementById('savane-vitrine-pack-sheet');
      if (packSheet && !packSheet.hidden) return true;
      if (savaneVitrineViewModeMenuOpen) return true;
      if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) return true;
      const lb = document.getElementById('lightbox');
      if (lb?.classList.contains('open')) return true;
      const pedido = document.getElementById('pedido-overlay');
      if (pedido?.classList?.contains('open')) return true;
      return false;
    }

    function savaneVitrineKeyboardNavBlocked() {
      const t = document.activeElement;
      const tag = t?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t?.isContentEditable) return true;
      if (savaneVitrineKeyboardOverlaysOpen()) return true;
      if (savaneVitrineUiMode === 'classic') return true;
      const mount = document.getElementById('savane-vitrine-mount');
      if (!mount || mount.hidden) return true;
      if (mount.classList.contains('is-grid-view')) return true;
      return false;
    }

    function savaneVitrineKeyboardSpaceBlocked() {
      const t = document.activeElement;
      const tag = t?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t?.isContentEditable) return true;
      if (savaneVitrineViewModeMenuOpen) return true;
      if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) return true;
      const lb = document.getElementById('lightbox');
      if (lb?.classList.contains('open')) return true;
      const pedido = document.getElementById('pedido-overlay');
      if (pedido?.classList?.contains('open')) return true;
      const formatSheet = document.getElementById('savane-vitrine-format-sheet');
      if (formatSheet && !formatSheet.hidden) return true;
      const packSheet = document.getElementById('savane-vitrine-pack-sheet');
      if (packSheet && !packSheet.hidden) return true;
      if (savaneVitrineUiMode === 'classic') return true;
      const mount = document.getElementById('savane-vitrine-mount');
      if (!mount || mount.hidden) return true;
      if (mount.classList.contains('is-grid-view')) return true;
      return false;
    }

    function savaneVitrineKeyboardQtyBlocked() {
      const t = document.activeElement;
      const tag = t?.tagName?.toLowerCase();
      if (tag === 'textarea' || tag === 'select' || t?.isContentEditable) return true;
      if (tag === 'input') {
        if (t.id === 'search') return true;
        if (t.classList.contains('savane-vitrine-mobile-search-input')) return true;
        if (t.closest('.qty-input') || t.classList.contains('qty-input')) return true;
        return true;
      }
      if (savaneVitrineViewModeMenuOpen) return true;
      if (document.documentElement.classList.contains('savane-vitrine-mobile-search-open')) return true;
      const lb = document.getElementById('lightbox');
      if (lb?.classList.contains('open')) return true;
      const pedido = document.getElementById('pedido-overlay');
      if (pedido?.classList?.contains('open')) return true;
      const formatSheet = document.getElementById('savane-vitrine-format-sheet');
      if (formatSheet && !formatSheet.hidden) return true;
      const packSheet = document.getElementById('savane-vitrine-pack-sheet');
      if (packSheet && !packSheet.hidden) return true;
      if (savaneVitrineUiMode === 'classic') return true;
      const mount = document.getElementById('savane-vitrine-mount');
      if (!mount || mount.hidden) return true;
      if (mount.classList.contains('is-grid-view')) return true;
      return false;
    }

    function savaneVitrineBindKeyboardOnce() {
      if (savaneVitrineKeyboardBound) return;
      savaneVitrineKeyboardBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (document.documentElement.getAttribute('data-savane-layout') !== 'vitrine') return;

        if (e.key === ' ' || e.code === 'Space') {
          if (!savaneVitrineKeyboardSpaceBlocked()) {
            e.preventDefault();
            savaneVitrineResetQtyTypeBuffer();
            const expand = document.getElementById('savane-vitrine-expand');
            if (expand && !expand.hidden) {
              savaneVitrineCloseExpand();
            } else {
              savaneVitrineToggleMoodboardFromKeyboard();
            }
          }
          return;
        }

        const arrowKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
        if (arrowKeys.includes(e.key) && !savaneVitrineKeyboardNavBlocked()) {
          savaneVitrineResetQtyTypeBuffer();
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            savaneVitrineStep(-1);
            return;
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            savaneVitrineStep(1);
            return;
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            savaneVitrineStepFormato(-1);
            return;
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            savaneVitrineStepFormato(1);
            return;
          }
        }

        if (!savaneVitrineKeyboardQtyUnitOn() || savaneVitrineKeyboardQtyBlocked()) return;

        const isPlus =
          e.key === '+' ||
          e.key === '=' ||
          e.code === 'NumpadAdd' ||
          (e.code === 'Equal' && e.shiftKey);
        const isMinus = e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract' || e.code === 'Minus';

        if (isPlus) {
          e.preventDefault();
          savaneVitrineResetQtyTypeBuffer();
          savaneVitrineApplyDockQtyDelta(1);
          return;
        }
        if (isMinus) {
          e.preventDefault();
          savaneVitrineResetQtyTypeBuffer();
          savaneVitrineApplyDockQtyDelta(-1);
          return;
        }

        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          savaneVitrineQtyTypeBuffer = (savaneVitrineQtyTypeBuffer + e.key).slice(0, 2);
          const pending = parseInt(savaneVitrineQtyTypeBuffer, 10);
          if (Number.isFinite(pending) && pending > SAVANE_VITRINE_PALETE_MAX) {
            savaneVitrineQtyTypeBuffer = String(SAVANE_VITRINE_PALETE_MAX);
          }
          if (savaneVitrineQtyTypeBuffer.length >= 2) savaneVitrineCommitQtyTypeBuffer();
          else savaneVitrineScheduleQtyTypeCommit();
          return;
        }

        if (savaneVitrineQtyTypeBuffer && (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab')) {
          if (e.key === 'Enter') e.preventDefault();
          savaneVitrineCommitQtyTypeBuffer();
        }
      });
    }

    function savaneVitrineSyncLightboxImg(item, imgEntry) {
      const lb = document.getElementById('lightbox');
      const img = document.getElementById('lightbox-img');
      const stage = lb?.querySelector('.lightbox-stage');
      if (!lb || !img || !stage) return;
      const tipo = String(imgEntry?.tipo || '').toLowerCase();
      const srcAmb =
        tipo === 'ambiente' ||
        savaneVitrineUrlIsAmbiente(imgEntry?.url || img.currentSrc || img.src);
      lb.classList.toggle('lb-vitrine-ambiente', srcAmb);
      lb.classList.toggle('lb-piece-savane-exhibit', !srcAmb);
      if (srcAmb) lb.classList.remove('lb-piece-square', 'lb-piece-formato');
      const apply = () => {
        if (!img.naturalWidth || !img.naturalHeight) return;
        if (srcAmb) {
          img.classList.remove('is-ruler-landscape-turn', 'is-exhibit-fitted', 'catalog-thumb-turn');
          img.style.transform = '';
          img.style.transformOrigin = 'center center';
          img.style.objectFit = 'contain';
          img.style.objectPosition = 'center center';
          img.style.width = 'auto';
          img.style.height = 'auto';
          img.style.maxWidth = '100%';
          img.style.maxHeight = '100%';
          return;
        }
        const fmtKey = item?.filter_fmt || item?.formato || savaneVitrineFormatoFilter || '';
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        const turn = savaneVitrineLandscapeTurnForExhibit(fmtKey, nw, nh);
        savaneVitrineApplyExhibitFit(img, stage, { forceTurn: turn, preferLandscape: true });
      };
      if (img.complete) apply();
      else img.addEventListener('load', apply, { once: true });
    }

    function savaneVitrinePatchCloseLightbox() {
      if (savaneVitrineCloseLightboxOrig || typeof closeLightbox !== 'function') return;
      savaneVitrineCloseLightboxOrig = closeLightbox;
      closeLightbox = function savaneVitrineCloseLightboxPatched() {
        savaneVitrineClearLightboxZoom();
        return savaneVitrineCloseLightboxOrig();
      };
    }
    let savaneVitrineCloseLightboxOrig = null;

    function savaneVitrineCollectCatalogWarmUrls(maxUrls) {
      const cap = maxUrls > 0 ? maxUrls : SAVANE_VITRINE_WARM_MAX_URLS;
      const seen = new Set();
      const out = [];
      const push = (u) => {
        const s = String(u || '').trim();
        if (!s || seen.has(s)) return;
        seen.add(s);
        out.push(s);
      };
      const items =
        typeof CATALOGO !== 'undefined' && CATALOGO && Array.isArray(CATALOGO.itens) ? CATALOGO.itens : [];
      for (let i = 0; i < items.length && out.length < cap; i++) {
        const item = items[i];
        if (typeof getGaleria === 'function') {
          getGaleria(item).forEach((im) => push(im && im.url));
        }
        for (const im of item.imagens || []) push(im && im.url);
        push(item.imagem_url);
        if (typeof savaneVitrineStageImageForItem === 'function') push(savaneVitrineStageImageForItem(item));
      }
      return out.slice(0, cap);
    }

    function savaneVitrineRegisterServiceWorker() {
      if (!('serviceWorker' in navigator)) return Promise.resolve(null);
      return navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => null);
    }

    async function savaneVitrinePostWarmToServiceWorker(urls) {
      if (!('serviceWorker' in navigator) || !urls.length) return;
      try {
        const reg = await navigator.serviceWorker.ready;
        reg.active?.postMessage({ type: 'WARM_URLS', urls: urls.slice(0, SAVANE_VITRINE_WARM_MAX_URLS) });
      } catch {
        /* ignore */
      }
    }

    async function savaneVitrineCacheWarmUrls(urls) {
      const list = (urls || []).slice(0, SAVANE_VITRINE_WARM_MAX_URLS);
      if (!list.length) return;
      savaneVitrinePostWarmToServiceWorker(list);
      if (!('caches' in window)) return;
      try {
        const cache = await caches.open(SAVANE_VITRINE_SW_CACHE);
        const chunk = 8;
        for (let i = 0; i < list.length; i += chunk) {
          await Promise.all(
            list.slice(i, i + chunk).map(async (u) => {
              try {
                const req = new Request(u, { credentials: 'omit' });
                if (await cache.match(req)) return;
                const res = await fetch(req);
                if (res && res.ok) await cache.put(req, res.clone());
              } catch {
                /* ignore cross-origin */
              }
            }),
          );
        }
      } catch {
        /* ignore */
      }
    }

    function savaneVitrineInit() {
      document.getElementById('savane-vitrine-mount')?.classList.add('is-lookbook-dock');
      if (!savaneVitrineBooted) {
        savaneVitrinePatchCloseLightbox();
        savaneVitrinePatchApplySearch();
        savaneVitrineBindStageGestures();
        savaneVitrineBindExpandOnce();
        savaneVitrineBindViewUiOnce();
        savaneVitrineBindKeyboardOnce();
        document.getElementById('savane-vitrine-prev')?.addEventListener('click', () => savaneVitrineStep(-1));
        document.getElementById('savane-vitrine-next')?.addEventListener('click', () => savaneVitrineStep(1));
        window.addEventListener(
          'resize',
          () => {
            savaneVitrineSyncDesktopUiClass();
            savaneVitrineRenderFormatRail();
            requestAnimationFrame(() => savaneVitrineRefreshExhibitImgs());
            if (savaneVitrineUiMode === 'grid') {
              savaneVitrineRenderGrid({ reset: true, keepCount: true });
            }
          },
          { passive: true },
        );
        savaneVitrineBindFormatRailOnce();
        document.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-savane-view-mode]');
          if (!btn) return;
          const mode = btn.getAttribute('data-savane-view-mode');
          if (mode) savaneVitrineSelectViewMode(mode);
        });
        savaneVitrineBooted = true;
      }
      savaneVitrineSyncDesktopUiClass();
      savaneVitrineBootstrapMobileSearch();
      savaneVitrineApplyFilters(document.getElementById('search')?.value || '');
      savaneVitrineKickInitialReveal();
      if (!window.__savaneVitrineSwRegistered) {
        window.__savaneVitrineSwRegistered = true;
        savaneVitrineRegisterServiceWorker();
      }
    }
  `;
}