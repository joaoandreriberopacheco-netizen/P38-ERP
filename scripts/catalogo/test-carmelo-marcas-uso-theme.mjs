#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { CARMELO_FIOR_MARCAS } from '../lib/carmeloFiorMarcas.mjs';
import { CARMELO_FIOR_DEPLOY_DIR } from '../lib/catalogoCarmeloFiorDeploy.mjs';

const checks = {};
for (const marca of CARMELO_FIOR_MARCAS) {
  const htmlPath = path.join(CARMELO_FIOR_DEPLOY_DIR, 'marcas', marca.slug, 'index.html');
  const html = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : '';
  checks[marca.slug] = {
    exists: !!html,
    usoBadge: html.includes('pedido-meta-uso-sq') && html.includes('renderUsoCodeSquare'),
    themeToggle: html.includes('id="theme-toggle"'),
    darkCss: html.includes('b2b-dark') || html.includes('data-theme="dark"'),
    withUsoInJson: (html.match(/"local_uso":"L[A-E]"/g) || []).length,
    formatoGuide: marca.formatoGuideFile
      ? html.includes('id="b2b-formato-guide"') && html.includes('B2B_FORMATO_GUIDE_SRC')
      : true,
  };
}
const ok = Object.values(checks).every((c) => c.exists && c.usoBadge && c.themeToggle && c.darkCss);
console.log(JSON.stringify({ ok, checks }, null, 2));
process.exit(ok ? 0 : 1);