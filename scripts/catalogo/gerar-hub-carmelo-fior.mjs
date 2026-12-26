#!/usr/bin/env node
/**
 * Página inicial — quadrado branco gelo + logo da marca nas cores originais.
 * npm run catalogo:hub-carmelo-fior
 */
import fs from 'node:fs';
import path from 'node:path';
import { readJson } from '../lib/catalogoPaths.mjs';
import {
  CARMELO_FIOR_MARCAS,
  copyCarmeloLogosToDeploy,
} from '../lib/carmeloFiorMarcas.mjs';
import { CARMELO_FIOR_DEPLOY_DIR } from '../lib/catalogoCarmeloFiorDeploy.mjs';
import { CARMELO_FIOR_VITRINE_DEPLOY_DIR } from '../lib/catalogoVitrineBuild.mjs';

const ROOT = process.cwd();
const VITRINE_HUB = process.argv.includes('--vitrine');
const DEPLOY_DIR = VITRINE_HUB ? CARMELO_FIOR_VITRINE_DEPLOY_DIR : CARMELO_FIOR_DEPLOY_DIR;
const OUT = path.join(DEPLOY_DIR, 'index.html');
const ASSETS_DEPLOY = path.join(DEPLOY_DIR, 'assets');

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function logoRelForMarca(marca) {
  if (!marca.logoFile) return '';
  if (fs.existsSync(path.join(ASSETS_DEPLOY, marca.logoFile))) return `./assets/${marca.logoFile}`;
  const src = path.join(ROOT, 'scripts', 'catalogo', 'assets', marca.logoFile);
  return fs.existsSync(src) ? `./assets/${marca.logoFile}` : '';
}

function main() {
  copyCarmeloLogosToDeploy(ASSETS_DEPLOY);

  const cards = CARMELO_FIOR_MARCAS.map((marca) => {
    const title = marca.shortLabel || marca.label;
    const initials = title.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const logoRel = logoRelForMarca(marca);
    const inner = logoRel
      ? `<img class="hub-tile-logo" src="${esc(logoRel)}" alt="" width="160" height="80" loading="lazy" />`
      : `<span class="hub-tile-fallback">${esc(initials)}</span>`;
    return `<a class="hub-tile" href="./marcas/${esc(marca.slug)}/" aria-label="${esc(marca.label)} — catálogo B2B">${inner}<span class="hub-tile-sr">${esc(marca.label)}</span></a>`;
  }).join('\n');

  const THEME_KEY = 'carmelo-fior-hub-theme-v1';
  const html = `<!DOCTYPE html>
<html lang="pt-BR" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="description" content="Catálogos B2B do grupo Carmelo Fior — escolha a marca." />
  <title>Carmelo Fior — Catálogos B2B${VITRINE_HUB ? ' · Vitrine' : ''}</title>
  <script>(function(){try{var t=localStorage.getItem('${THEME_KEY}');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){}})();</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html[data-theme="light"] {
      --hub-bg: linear-gradient(165deg, #f4f6f5 0%, #e8ecea 100%);
      --hub-text: #1a1a1a;
      --hub-muted: #52525b;
      --hub-foot: #71717a;
      --hub-link: #23674c;
      --hub-tile-bg: linear-gradient(165deg, #fcfdfe 0%, #f0f4f7 55%, #e8eef2 100%);
      --hub-tile-border: rgba(148, 163, 184, 0.22);
      --hub-tile-shadow: 0 2px 14px rgba(15, 23, 42, 0.07);
      --hub-fab-bg: #fff;
      --hub-fab-border: #d4d4d8;
    }
    html[data-theme="dark"] {
      --hub-bg: linear-gradient(165deg, #121416 0%, #1a1d22 100%);
      --hub-text: #ececf0;
      --hub-muted: #a1a1aa;
      --hub-foot: #71717a;
      --hub-link: #6ee7b7;
      --hub-tile-bg: linear-gradient(165deg, #24282e 0%, #1c2026 55%, #181b20 100%);
      --hub-tile-border: rgba(255, 255, 255, 0.1);
      --hub-tile-shadow: 0 2px 14px rgba(0, 0, 0, 0.45);
      --hub-fab-bg: #27272a;
      --hub-fab-border: #3f3f46;
    }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: Inter, system-ui, sans-serif;
      background: var(--hub-bg);
      color: var(--hub-text);
    }
    .hub-wrap { max-width: 720px; margin: 0 auto; padding: 28px 20px 48px; }
    .hub-hero { text-align: center; margin-bottom: 24px; }
    .hub-hero h1 {
      font-family: Montserrat, Inter, sans-serif;
      font-size: clamp(1.35rem, 4vw, 1.75rem);
      font-weight: 700;
      margin: 0 0 8px;
      letter-spacing: -0.02em;
    }
    .hub-hero p { margin: 0; color: var(--hub-muted); font-size: .95rem; line-height: 1.45; max-width: 36rem; margin-inline: auto; }
    .hub-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (min-width: 520px) {
      .hub-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    }
    @media (min-width: 640px) {
      .hub-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    .hub-tile {
      aspect-ratio: 1;
      border-radius: 16px;
      background: var(--hub-tile-bg);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16%;
      text-decoration: none;
      box-shadow: var(--hub-tile-shadow);
      border: 1px solid var(--hub-tile-border);
      transition: transform .15s ease, box-shadow .15s ease;
      position: relative;
      overflow: hidden;
    }
    .hub-tile:hover {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 10px 26px rgba(15, 23, 42, .11);
    }
    .hub-tile:focus-visible {
      outline: 3px solid #23674c;
      outline-offset: 3px;
    }
    .hub-tile-logo {
      width: 100%;
      max-height: 46%;
      height: auto;
      object-fit: contain;
      display: block;
      pointer-events: none;
    }
    .hub-tile-fallback {
      font-family: Montserrat, sans-serif;
      font-size: clamp(1.25rem, 5vw, 1.65rem);
      font-weight: 800;
      color: var(--hub-text);
      letter-spacing: .04em;
      line-height: 1;
    }
    .hub-tile-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .hub-foot { margin-top: 28px; text-align: center; font-size: .78rem; color: var(--hub-foot); }
    .hub-foot a { color: var(--hub-link); }
  </style>
</head>
<body>
  <div class="hub-wrap">
    <header class="hub-hero">
      <h1>Grupo Carmelo Fior</h1>
      <p>${VITRINE_HUB ? 'Modo vitrine — toque na marca para o carrossel de modelos e formatos.' : 'Toque na marca para abrir o catálogo B2B.'}</p>
    </header>
    <nav class="hub-grid" aria-label="Marcas do grupo">${cards}</nav>
    <p class="hub-foot">Portal oficial: <a href="https://www.carmelofior.com.br/produtos" target="_blank" rel="noopener noreferrer">carmelofior.com.br</a></p>
  </div>
  <script>
    (function () {
      var KEY = '${THEME_KEY}';
      try {
        if (localStorage.getItem(KEY) === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      } catch (e) {}
    })();
  </script>
</body>
</html>`;

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log(JSON.stringify({ ok: true, out: OUT, marcas: CARMELO_FIOR_MARCAS.length }, null, 2));
}

main();