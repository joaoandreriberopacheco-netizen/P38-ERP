#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-gabriella', 'index.html');
if (!fs.existsSync(htmlPath)) {
  console.error('HTML em falta — rode npm run catalogo:html-gabriela');
  process.exit(1);
}
const html = fs.readFileSync(htmlPath, 'utf8');
const checks = {
  formatoGuide: html.includes('id="b2b-formato-guide"'),
  formatoGuideZoom: html.includes('openB2bFormatoGuideZoom') && html.includes('b2b-formato-guide-lb'),
  guideEmbedded: html.includes('Referência de tamanhos') && html.includes('B2B_FORMATO_GUIDE_SRC'),
};
const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, htmlPath, checks }, null, 2));
process.exit(ok ? 0 : 1);