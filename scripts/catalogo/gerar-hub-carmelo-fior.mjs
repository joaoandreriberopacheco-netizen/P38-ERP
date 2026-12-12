#!/usr/bin/env node
/**
 * Página inicial — tiles quadrados por marca (logo branco sobre cor da marca).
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

const ROOT = process.cwd();
const OUT = path.join(CARMELO_FIOR_DEPLOY_DIR, 'index.html');
const ASSETS_DEPLOY = path.join(CARMELO_FIOR_DEPLOY_DIR, 'assets');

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
    return `<a class="hub-tile" href="./marcas/${esc(marca.slug)}/" style="--tile-bg:${marca.accentBright}" aria-label="${esc(marca.label)} — catálogo B2B">${inner}<span class="hub-tile-sr">${esc(marca.label)}</span></a>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="description" content="Catálogos B2B do grupo Carmelo Fior — escolha a marca." />
  <title>Carmelo Fior — Catálogos B2B</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Montserrat:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: Inter, system-ui, sans-serif;
      background: linear-gradient(165deg, #f4f6f5 0%, #e8ecea 100%);
      color: #1a1a1a;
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
    .hub-hero p { margin: 0; color: #52525b; font-size: .95rem; line-height: 1.45; max-width: 36rem; margin-inline: auto; }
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
      background: var(--tile-bg, #23674c);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14%;
      text-decoration: none;
      box-shadow: 0 4px 14px rgba(0,0,0,.12);
      transition: transform .15s ease, box-shadow .15s ease, filter .15s;
      position: relative;
      overflow: hidden;
    }
    .hub-tile:hover {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 10px 28px rgba(0,0,0,.18);
      filter: brightness(1.06);
    }
    .hub-tile:focus-visible {
      outline: 3px solid #fff;
      outline-offset: 3px;
    }
    .hub-tile-logo {
      width: 100%;
      max-height: 42%;
      height: auto;
      object-fit: contain;
      display: block;
      filter: brightness(0) invert(1);
      pointer-events: none;
    }
    .hub-tile-fallback {
      font-family: Montserrat, sans-serif;
      font-size: clamp(1.25rem, 5vw, 1.65rem);
      font-weight: 800;
      color: #fff;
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
    .hub-foot { margin-top: 28px; text-align: center; font-size: .78rem; color: #71717a; }
    .hub-foot a { color: #23674c; }
  </style>
</head>
<body>
  <div class="hub-wrap">
    <header class="hub-hero">
      <h1>Grupo Carmelo Fior</h1>
      <p>Toque na marca para abrir o catálogo B2B.</p>
    </header>
    <nav class="hub-grid" aria-label="Marcas do grupo">${cards}</nav>
    <p class="hub-foot">Portal oficial: <a href="https://www.carmelofior.com.br/produtos" target="_blank" rel="noopener noreferrer">carmelofior.com.br</a></p>
  </div>
</body>
</html>`;

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log(JSON.stringify({ ok: true, out: OUT, marcas: CARMELO_FIOR_MARCAS.length }, null, 2));
}

main();