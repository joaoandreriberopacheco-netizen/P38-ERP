#!/usr/bin/env node
/**
 * Página inicial — escolha da marca (banners quadrados).
 * npm run catalogo:hub-carmelo-fior
 */
import fs from 'node:fs';
import path from 'node:path';
import { readJson } from '../lib/catalogoPaths.mjs';
import {
  CARMELO_FIOR_MARCAS,
  countItensForMarca,
  copyCarmeloLogosToDeploy,
} from '../lib/carmeloFiorMarcas.mjs';
import { CARMELO_FIOR_DEPLOY_DIR } from '../lib/catalogoCarmeloFiorDeploy.mjs';

const ROOT = process.cwd();
const OUT = path.join(CARMELO_FIOR_DEPLOY_DIR, 'index.html');
const ASSETS_DEPLOY = path.join(CARMELO_FIOR_DEPLOY_DIR, 'assets');

function findLatestClassifJson() {
  const dir = path.join(ROOT, 'docs', 'imports-local', 'arielle', 'classificacao');
  const files = fs.readdirSync(dir)
    .filter((f) => /^arielle-completo-\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .reverse();
  return files[0] ? path.join(dir, files[0]) : null;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function main() {
  const jsonPath = findLatestClassifJson();
  const itens = jsonPath ? (readJson(jsonPath).itens || []) : [];
  copyCarmeloLogosToDeploy(ASSETS_DEPLOY);

  const cards = CARMELO_FIOR_MARCAS.map((marca) => {
    const n = countItensForMarca(itens, marca);
    const title = marca.shortLabel || marca.label;
    const initials = title.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const logoRel = marca.logoFile && fs.existsSync(path.join(ASSETS_DEPLOY, marca.logoFile))
      ? `./assets/${marca.logoFile}`
      : marca.logoFile && fs.existsSync(path.join(ROOT, 'scripts', 'catalogo', 'assets', marca.logoFile))
        ? `./assets/${marca.logoFile}`
        : '';
    const logo = logoRel
      ? `<img class="hub-card-logo" src="${esc(logoRel)}" alt="" width="120" height="120" loading="lazy" />`
      : `<span class="hub-card-initial" aria-hidden="true">${esc(initials)}</span>`;
    return `<a class="hub-card" href="./marcas/${esc(marca.slug)}/" style="--hub-accent:${marca.accent};--hub-bg:${marca.demoBg}">
      <div class="hub-card-square">${logo}</div>
      <h2 class="hub-card-title">${esc(marca.label)}</h2>
      <p class="hub-card-polo">${esc(marca.poloLabel)} · ${esc(marca.fabricanteUf)}</p>
      <p class="hub-card-count">${n} modelo${n === 1 ? '' : 's'}</p>
    </a>`;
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
    .hub-wrap { max-width: 920px; margin: 0 auto; padding: 28px 20px 48px; }
    .hub-hero { text-align: center; margin-bottom: 28px; }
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
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 16px;
    }
  @media (min-width: 520px) {
    .hub-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 18px; }
  }
    .hub-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-decoration: none;
      color: inherit;
      padding: 14px 12px 16px;
      border-radius: 14px;
      background: #fff;
      border: 1px solid rgba(0,0,0,.06);
      box-shadow: 0 2px 12px rgba(0,0,0,.06);
      transition: transform .15s ease, box-shadow .15s ease, border-color .15s;
    }
    .hub-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0,0,0,.1);
      border-color: var(--hub-accent, #23674c);
    }
    .hub-card-square {
      width: 100%;
      aspect-ratio: 1;
      max-width: 148px;
      border-radius: 12px;
      background: var(--hub-bg, #f0f0f0);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 12px;
      border: 2px solid color-mix(in srgb, var(--hub-accent) 25%, transparent);
    }
    .hub-card-logo { width: 72%; height: auto; object-fit: contain; display: block; }
    .hub-card-initial {
      font-family: Montserrat, sans-serif;
      font-size: 2rem;
      font-weight: 700;
      color: var(--hub-accent, #23674c);
      line-height: 1;
    }
    .hub-card-title {
      font-family: Montserrat, sans-serif;
      font-size: .82rem;
      font-weight: 700;
      text-align: center;
      margin: 0 0 4px;
      line-height: 1.2;
    }
    .hub-card-polo {
      margin: 0 0 4px;
      font-size: .66rem;
      line-height: 1.25;
      color: #52525b;
      text-align: center;
    }
    .hub-card-count { margin: 0; font-size: .72rem; color: #71717a; font-variant-numeric: tabular-nums; }
    .hub-foot { margin-top: 32px; text-align: center; font-size: .78rem; color: #71717a; }
    .hub-foot a { color: #23674c; }
  </style>
</head>
<body>
  <div class="hub-wrap">
    <header class="hub-hero">
      <h1>Grupo Carmelo Fior</h1>
      <p>Escolha a marca para abrir o catálogo B2B (paletes, preços, regime Suframa e PDF do pedido).</p>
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