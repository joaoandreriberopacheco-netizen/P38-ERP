#!/usr/bin/env node
/**
 * Atualiza deploy/catalogo-gabriella-vitrine/index.html com regras Gabriella (Cejatel/Savane)
 * quando não é possível correr catalogo:html-gabriela-vitrine (import local ausente).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildGabriellaImagensFromUrls,
  gabriellaPrincipalAndAmbienteFromImagens,
  gabriellaFixImageUrl,
} from '../lib/gabriellaVitrineImagens.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HTML_PATH = path.join(ROOT, 'deploy', 'catalogo-gabriella-vitrine', 'index.html');

const GABRIELLA_VITRINE_FN = `
    function savaneVitrineGabriellaUrlLooksStudioFace(url) {
      const base = String(url || '').split('/').pop()?.toLowerCase() || '';
      if (!base) return false;
      if (/ambiente/.test(base)) return false;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\./.test(base)) return false;
      return true;
    }

    /** Gabriella: cenas WP (UUID, etc.) vêm como tipo face — vão para o slot ambiente, não aos thumbs. */
    function savaneVitrineGabriellaSceneFaceMarkedAsAmbiente(item, imOrUrl) {
      if (typeof CATALOG_SKIN === 'undefined' || CATALOG_SKIN !== 'gabriela' || !item) return false;
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u || im.tipo === 'ambiente' || savaneVitrineUrlIsAmbiente(u)) return false;
      if (im.tipo === 'principal' && savaneVitrineGabriellaUrlLooksStudioFace(u)) return false;
      if (im.tipo === 'face' && !savaneVitrineGabriellaUrlLooksStudioFace(u)) return true;
      if (im.tipo === 'face' || im.tipo === 'principal') return !savaneVitrineGabriellaUrlLooksStudioFace(u);
      return false;
    }
`;

const CATALOG_GABRIELLA_FN = `
    function catalogGabriellaUrlLooksStudioFace(url) {
      const base = String(url || '').split('/').pop()?.toLowerCase() || '';
      if (!base) return false;
      if (/ambiente/.test(base)) return false;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\./.test(base)) return false;
      return true;
    }
    function catalogGabriellaSceneFaceMarkedAsAmbiente(item, imOrUrl) {
      if (CATALOG_SKIN !== 'gabriela' || !item) return false;
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u || im.tipo === 'ambiente' || catalogUrlLooksAmbiente(u)) return false;
      if (im.tipo === 'principal' && catalogGabriellaUrlLooksStudioFace(u)) return false;
      if (im.tipo === 'face' && !catalogGabriellaUrlLooksStudioFace(u)) return true;
      return false;
    }
`;

function patchVitrineJs(html) {
  if (!html.includes('function savaneVitrineGabriellaSceneFaceMarkedAsAmbiente')) {
    const cejatelEnd = `    function savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, imOrUrl) {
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

`;
    if (!html.includes(cejatelEnd)) throw new Error('Anchor Cejatel não encontrado no HTML');
    html = html.replace(cejatelEnd, cejatelEnd + GABRIELLA_VITRINE_FN + '\n');
  }

  const oldAmb = `    function savaneVitrineImageIsAmbienteForItem(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || savaneVitrineUrlIsAmbiente(u)) return true;
      return savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, im);
    }`;
  const newAmb = `    function savaneVitrineImageIsAmbienteForItem(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || savaneVitrineUrlIsAmbiente(u)) return true;
      if (savaneVitrineGabriellaSceneFaceMarkedAsAmbiente(item, im)) return true;
      return savaneVitrineCejatelSceneFaceMarkedAsAmbiente(item, im);
    }`;
  if (html.includes(oldAmb)) html = html.replace(oldAmb, newAmb);

  const oldScore = `      if (u.includes('-f1-') || u.includes('f1-')) score += 85;
      if (u.includes('-baixa-')) score += 25;
      if (savaneVitrineUrlIsAmbiente(u)) score -= 500;
      else if (u.includes('/ambients/')) score -= 80;
      if (u.includes('thumb-trim/')) score -= 120;`;
  const newScore = `      if (u.includes('-f1-') || u.includes('f1-') || /imgf\\d+/i.test(u)) score += 40;
      if (u.includes('-baixa-')) score += 25;
      if (u.includes('gabcer.com.br')) {
        if (/-\\d+x\\d+\\.(jpe?g|png|webp|gif)$/.test(u)) score -= 220;
        else score += 35;
      }
      if (savaneVitrineUrlIsAmbiente(u)) score -= 500;
      else if (u.includes('/ambients/')) score -= 80;
      if (u.includes('thumb-trim/')) score += 180;
      if (u.includes('imgprincipal')) score += 30;`;
  if (html.includes(oldScore)) html = html.replace(oldScore, newScore);

  return html;
}

function patchCatalogJs(html) {
  if (!html.includes('function catalogGabriellaSceneFaceMarkedAsAmbiente')) {
    const marker = '    function catalogUrlLooksAmbiente(url) {';
    if (!html.includes(marker)) throw new Error('catalogUrlLooksAmbiente não encontrado');
    html = html.replace(marker, CATALOG_GABRIELLA_FN + '\n' + marker);
  }

  const oldImgAmb = `    function catalogImageLooksAmbiente(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || catalogUrlLooksAmbiente(u)) return true;
      return catalogCejatelSceneFaceMarkedAsAmbiente(item, im);
    }`;
  const newImgAmb = `    function catalogImageLooksAmbiente(item, imOrUrl) {
      const im =
        imOrUrl && typeof imOrUrl === 'object'
          ? imOrUrl
          : { url: imOrUrl, tipo: '' };
      const u = String(im?.url || '').trim();
      if (!u) return false;
      if (im.tipo === 'ambiente' || catalogUrlLooksAmbiente(u)) return true;
      if (catalogGabriellaSceneFaceMarkedAsAmbiente(item, im)) return true;
      return catalogCejatelSceneFaceMarkedAsAmbiente(item, im);
    }`;
  if (html.includes(oldImgAmb)) html = html.replace(oldImgAmb, newImgAmb);

  const oldExhibitScore = `        if (x.includes('_original')) return 5;
        if (x.startsWith('data:image/')) return -80;
        return 20;`;
  const newExhibitScore = `        if (x.includes('_original')) return 5;
        if (x.startsWith('data:image/')) return -80;
        if (CATALOG_SKIN === 'gabriela') {
          if (/-\\d+x\\d+\\.(jpe?g|png|webp|gif)$/.test(x)) return -50;
          if (x.includes('gabcer.com.br')) return 45;
        }
        return 20;`;
  if (html.includes(oldExhibitScore)) html = html.replace(oldExhibitScore, newExhibitScore);

  return html;
}

function patchCatalogoData(html) {
  const re = /<script id="catalogo-data" type="application\/json">([\s\S]*?)<\/script>/;
  const m = html.match(re);
  if (!m) throw new Error('catalogo-data não encontrado');
  const data = JSON.parse(m[1]);
  let changedItems = 0;
  for (const item of data.itens || []) {
    if (!Array.isArray(item.imagens) || !item.imagens.length) continue;
    const urls = item.imagens.map((im) => im.url);
    const rebuilt = buildGabriellaImagensFromUrls(urls);
    const before = JSON.stringify(item.imagens);
    const after = JSON.stringify(rebuilt);
    if (before !== after) {
      item.imagens = rebuilt;
      changedItems++;
    }
    const picked = gabriellaPrincipalAndAmbienteFromImagens(item.imagens);
    if (picked.imagem_url) item.imagem_url = gabriellaFixImageUrl(picked.imagem_url);
    if (picked.imagem_amb_url) item.imagem_amb_url = gabriellaFixImageUrl(picked.imagem_amb_url);
    else if (item.imagem_amb_url && catalogWouldBeAmbiente(rebuilt, item.imagem_amb_url)) {
      item.imagem_amb_url = gabriellaFixImageUrl(item.imagem_amb_url);
    }
  }
  const json = JSON.stringify(data);
  return {
    html: html.replace(m[0], `<script id="catalogo-data" type="application/json">${json}</script>`),
    changedItems,
    itemCount: (data.itens || []).length,
  };
}

function catalogWouldBeAmbiente(imagens, url) {
  const u = String(url || '').trim();
  const hit = imagens.find((im) => im.url === u || gabriellaFixImageUrl(im.url) === u);
  return hit?.tipo === 'ambiente';
}

function main() {
  if (!fs.existsSync(HTML_PATH)) {
    console.error('Ficheiro não encontrado:', HTML_PATH);
    process.exit(1);
  }
  let html = fs.readFileSync(HTML_PATH, 'utf8');
  html = patchVitrineJs(html);
  html = patchCatalogJs(html);
  const { html: out, changedItems, itemCount } = patchCatalogoData(html);
  fs.writeFileSync(HTML_PATH, out);
  console.log(
    `OK ${path.relative(ROOT, HTML_PATH)} — ${itemCount} itens, ${changedItems} com imagens reclassificadas.`,
  );
}

main();