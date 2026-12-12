#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-savane', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const checks = {
  savaneSkin: /data-skin="savane"/.test(html),
  savaneSplash: /data-savane-splash="1"/.test(html),
  loadGirafa: /load-girafa/.test(html),
  mobileCards: /html\[data-skin="savane"\] \.catalog-table-wrap[\s\S]*display: none/.test(html),
  primaryColor: html.includes('#0a938b') || html.includes('10,147,139'),
  cormorantFont: html.includes('Cormorant+Garamond'),
  catalogCardB2b: html.includes('catalog-card-b2b'),
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, checks }, null, 2));
process.exit(ok ? 0 : 1);