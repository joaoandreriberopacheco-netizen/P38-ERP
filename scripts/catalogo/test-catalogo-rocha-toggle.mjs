#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.join(process.cwd(), 'deploy', 'catalogo-rocha', 'index.html');
if (!fs.existsSync(htmlPath)) {
  console.error('HTML em falta — rode npm run catalogo:html-rocha');
  process.exit(1);
}
const html = fs.readFileSync(htmlPath, 'utf8');
const checks = {
  skinRocha: html.includes('data-skin="rocha"'),
  materialToggle: html.includes('id="rocha-material-toggle"'),
  toggleCeramica: html.includes('data-rocha-material="ceramica"'),
  togglePorcelanato: html.includes('data-rocha-material="porcelanato"'),
  toggleJs: html.includes('initRochaMaterialToggle'),
  linhaCeramica: html.includes('linha-ceramica'),
  linhaPorcelanato: html.includes('linha-porcelanato'),
};
const ok = Object.values(checks).every(Boolean);
console.log(JSON.stringify({ ok, htmlPath, checks }, null, 2));
process.exit(ok ? 0 : 1);