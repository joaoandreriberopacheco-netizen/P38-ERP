#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-savane', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const checks = {
  savaneSkin: /data-skin="savane"/.test(html),
  savaneSplash: /data-savane-splash="1"/.test(html),
  lockupLogo: /savane-logo-lockup|load-logo-savane/.test(html),
  girafaSplash: /load-girafa-mark/.test(html),
  girafaSiteBar: /site-girafa-mark/.test(html),
  girafaFavicon: /rel="icon"/.test(html) && /apple-touch-icon/.test(html),
  mobileCards: /html\[data-skin="savane"\] \.catalog-table-wrap[\s\S]*display: none/.test(html),
  brandBlack: html.includes('#373435') || html.includes('55,52,53'),
  terracotta: html.includes('#b05b20') || html.includes('176,91,32'),
  montserratFont: html.includes('Montserrat'),
  noArielleCopy: !/paridade Arielle|especificação Arielle/i.test(html),
  noDemoBanner: !/<p class="demo-banner"/.test(html),
  singleBarGirafa:
    (html.match(/<img class="site-girafa-mark"/g) || []).length === 1 &&
    !html.includes('class="page-head-girafa"'),
  catalogCardB2b: html.includes('catalog-card-b2b'),
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, checks }, null, 2));
process.exit(ok ? 0 : 1);