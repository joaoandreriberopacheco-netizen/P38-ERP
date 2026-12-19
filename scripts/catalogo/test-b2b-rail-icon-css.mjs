#!/usr/bin/env node
/**
 * Garante que o CSS dos ícones do rail aplica ao skin do ficheiro (seletor composto correto).
 */
import fs from 'node:fs';
import path from 'node:path';

const DEPLOYS = [
  'catalogo-formigres',
  'catalogo-savane',
  'catalogo-gabriella',
  'catalogo-rocha',
  'catalogo-cejatel',
  'catalogo-carmelo-fior',
];

const BROKEN_SUFFIX =
  'html[data-skin="savane"],\n    html[data-skin="rocha"],\n    html[data-skin="formigres"],\n    html[data-skin="arielle"],\n    html[data-skin="cejatel"],\n    html[data-skin="gabriela"] .savane-filter-rail-ico-img';

function htmlFiles(dir) {
  const root = path.join(process.cwd(), 'deploy', dir);
  if (!fs.existsSync(root)) return [];
  const out = [];
  const walk = (d) => {
    for (const name of fs.readdirSync(d)) {
      const p = path.join(d, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (/\.html?$/i.test(name)) out.push(p);
    }
  };
  walk(root);
  return out;
}

function skinFromHtml(html) {
  const m = html.match(/<html[^>]*\sdata-skin="([a-z0-9-]+)"/i);
  return m?.[1] || '';
}

function checkFile(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  if (!html.includes('savane-filter-rail-ico-img')) {
    return { filePath, skipped: true };
  }
  const skin = skinFromHtml(html);
  const checks = {
    hasSkin: Boolean(skin),
    cssForSkin: skin ? html.includes(`html[data-skin="${skin}"] .savane-filter-rail-ico-img`) : false,
    flexBtn: skin ? html.includes(`html[data-skin="${skin}"] .savane-filter-rail-btn`) && html.includes('display: flex') : false,
    noBrokenGabrielaOnly: !html.includes(BROKEN_SUFFIX),
    hasIcoFilter: html.includes('filter: brightness(0) invert(1)'),
    hasRailImgInMarkup: html.includes('class="savane-filter-rail-ico-img"'),
  };
  const ok = Object.values(checks).every(Boolean);
  return { filePath, skin, ok, checks, skipped: false };
}

const results = [];
for (const dir of DEPLOYS) {
  for (const file of htmlFiles(dir)) {
    results.push(checkFile(file));
  }
}
const tested = results.filter((r) => !r.skipped);
const ok = tested.length > 0 && tested.every((r) => r.ok);
console.log(JSON.stringify({ ok, tested: tested.length, results }, null, 2));
process.exit(ok ? 0 : 1);