#!/usr/bin/env node
/**
 * Atualiza CSS/JS da vitrine nos HTML já gerados em deploy/ (sem JSON de classificação).
 * npm run catalogo:refresh-vitrine-deploy
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildSavaneVitrineClientJs, buildSavaneVitrineCss } from '../lib/savaneVitrineLayout.mjs';

const ROOT = process.cwd();
const DEPLOY = path.join(ROOT, 'deploy');

function walkHtml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(p, out);
    else if (ent.isFile() && (ent.name === 'index.html' || ent.name === 'catalogo.html')) out.push(p);
  }
  return out;
}

function indentClientJs(body) {
  return body
    .trim()
    .split('\n')
    .map((line) => (line.length ? `    ${line}` : ''))
    .join('\n');
}

const cssBlock = buildSavaneVitrineCss().trim();
const jsBlock = indentClientJs(buildSavaneVitrineClientJs());

const cssRe =
  /html\[data-savane-layout="vitrine"\] \{[\s\S]*?@media \(prefers-reduced-motion: reduce\) \{\s*html\[data-savane-layout="vitrine"\] \.savane-vitrine-slide,[\s\S]*?\}\s*\n/;

const jsRe =
  /\n    let savaneVitrineVisible = \[\];[\s\S]*?\n    \}\n\s*(?=\n    let precoCatalogBounds)/;

let touched = 0;
for (const file of walkHtml(DEPLOY)) {
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.includes('data-savane-layout="vitrine"')) continue;
  let next = raw;
  if (!cssRe.test(next)) {
    console.warn('skip css (no block):', path.relative(ROOT, file));
  } else {
    next = next.replace(cssRe, `${cssBlock}\n`);
  }
  if (!jsRe.test(next)) {
    console.warn('skip js (no block):', path.relative(ROOT, file));
    continue;
  }
  next = next.replace(jsRe, `\n${jsBlock}\n  `);
  if (next !== raw) {
    fs.writeFileSync(file, next);
    touched += 1;
    console.log('updated', path.relative(ROOT, file));
  }
}
console.log(JSON.stringify({ touched, cssReOk: !!cssBlock, jsReOk: !!jsBlock }));