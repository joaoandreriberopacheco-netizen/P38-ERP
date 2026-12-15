#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-savane', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const mastheadLogos =
  (html.match(/<img class="savane-masthead-lockup/g) || []).length;

const checks = {
  savaneSkin: /data-skin="savane"/.test(html),
  savaneSplash: /data-savane-splash="1"/.test(html),
  siteStyleMasthead: /class="savane-masthead"/.test(html),
  noExploreHero: !/class="savane-explore-hero"/.test(html),
  savanePageHeadTitle: html.includes('Savane Cerâmica · Pisos e Revestimentos'),
  lockupInMasthead: /<img class="savane-masthead-lockup savane-masthead-lockup-white"/.test(html),
  singleMastheadLogo: mastheadLogos === 1,
  whiteMastheadLogo: html.includes('savane-masthead-lockup-white'),
  mastheadBeforePageHead:
    html.indexOf('savane-masthead') > -1 &&
    html.indexOf('class="page-head"') > -1 &&
    html.indexOf('savane-masthead') < html.indexOf('class="page-head"'),
  tourInSidebar: html.includes('id="savane-filter-rail-tour"'),
  noLonelyGirafa: !/<img class="site-girafa-mark"/.test(html) && !/<img class="load-girafa-mark"/.test(html),
  faviconSavaneCeramica: /sizes="64x64"/.test(html) && /sizes="32x32"/.test(html),
  noRoundAppleGirafa: !/rel="apple-touch-icon"/.test(html),
  noHelpTourFab: !/id="help-tour-fab"/.test(html),
  filterSidebarFullHeight: html.includes('savane-filter-sidebar'),
  mobileCards: /html\[data-skin="savane"\] \.catalog-table-wrap[\s\S]*display: none/.test(html),
  siteOchre: html.includes('#8b5a2b') || html.includes('139,90,43'),
  brandBlack: html.includes('#1d1d1b') || html.includes('#373435'),
  terracotta: html.includes('#b05b20') || html.includes('176,91,32'),
  montserratFont: html.includes('Montserrat'),
  noArielleCopy: !/paridade Arielle|especificação Arielle/i.test(html),
  noDemoBanner: !/<p class="demo-banner"/.test(html),
  pdfSavaneFilename: /PDF_FILENAME_PREFIX = "pedido-savane-ceramica"/.test(html),
  pdfSavaneTitle: html.includes('Savane Cerâmica — Pedido'),
  pdfSavaneLogo: html.includes('print-brand-logo') && html.includes('PDF_BRAND_LOGO'),
  catalogCardB2b: html.includes('catalog-card-b2b'),
  carmeloCardLayout:
    html.includes('catalog-card-carmelo') &&
    html.includes('catalog-card-emb-hint') &&
    html.includes(':not(.catalog-card-carmelo) .pedido-card-spec'),
};

const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, checks, mastheadLogos }, null, 2));
process.exit(ok ? 0 : 1);