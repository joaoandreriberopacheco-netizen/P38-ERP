#!/usr/bin/env node
/**
 * Snapshot → classificar → um único HTML (consolidado) → deploy/catalogo-cejatel/catalogo.html
 * npm run catalogo:publicar-cejatel
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { CEJATEL_DEPLOY_DIR } from '../lib/catalogoCejatelDeploy.mjs';

const ROOT = process.cwd();

function runNode(relScript, extraArgs = []) {
  const script = path.join(ROOT, relScript);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...extraArgs], {
      cwd: ROOT,
      stdio: 'inherit',
      env: process.env,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${relScript} exit ${code}`));
    });
  });
}

function removeLegacyCejatelDeployArtifacts() {
  const marcasDir = path.join(CEJATEL_DEPLOY_DIR, 'marcas');
  if (fs.existsSync(marcasDir)) {
    fs.rmSync(marcasDir, { recursive: true, force: true });
    console.error('Removido legado:', marcasDir);
  }
  const hubIndex = path.join(CEJATEL_DEPLOY_DIR, 'index.html');
  if (fs.existsSync(hubIndex)) {
    fs.unlinkSync(hubIndex);
    console.error('Removido hub legado:', hubIndex);
  }
}

async function main() {
  await runNode('scripts/catalogo/snapshot-cejatel.mjs');
  await runNode('scripts/catalogo/classificar-cejatel-completo.mjs');
  console.error('\n— HTML catálogo único Cejatel —');
  await runNode('scripts/catalogo/gerar-html-cejatel-catalogo.mjs');
  removeLegacyCejatelDeployArtifacts();
  const catalogo = path.join(CEJATEL_DEPLOY_DIR, 'catalogo.html');
  if (!fs.existsSync(catalogo)) {
    console.error('Em falta:', catalogo);
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, deployHtml: catalogo }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});