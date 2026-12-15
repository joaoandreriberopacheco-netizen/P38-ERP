#!/usr/bin/env node
/**
 * UF/polo por marca + amostra de incentivo Suframa (origem correta no HTML).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  CARMELO_FIOR_MARCAS,
  buildCarmeloRegimeOrigemText,
} from '../lib/carmeloFiorMarcas.mjs';
import { calcRegimeIncentivoFromState } from '../lib/catalogoSuframa.mjs';
import { CARMELO_FIOR_DEPLOY_DIR } from '../lib/catalogoCarmeloFiorDeploy.mjs';

const ROOT = process.cwd();

const deployRoot = path.join(CARMELO_FIOR_DEPLOY_DIR, 'marcas');

const expectedUf = {
  arielle: 'SE',
  cecafi: 'SP',
  fiorano: 'SP',
  idealle: 'SP',
  pisoforte: 'SC',
  realle: 'RN',
  'carmelofior-porcelanato': 'SP',
};

const checks = CARMELO_FIOR_MARCAS.map((marca) => {
  const htmlPath = path.join(deployRoot, marca.slug, 'index.html');
  const hasHtml = fs.existsSync(htmlPath);
  const html = hasHtml ? fs.readFileSync(htmlPath, 'utf8') : '';
  const ufOk = marca.fabricanteUf === expectedUf[marca.slug];
  const jsUfOk = hasHtml && html.includes(`const FABRICANTE_UF = "${marca.fabricanteUf}"`);
  const tourOk = hasHtml && html.includes(marca.poloLabel);
  const incentivoSp = calcRegimeIncentivoFromState({
    fabricanteUf: 'SP',
    compradorUf: 'AM',
    destino: 'zfm',
    tributario: 'lucro_presumido',
  }).incentivo;
  const incentivoMarca = calcRegimeIncentivoFromState({
    fabricanteUf: marca.fabricanteUf,
    compradorUf: 'AM',
    destino: 'zfm',
    tributario: 'lucro_presumido',
  }).incentivo;
  const incentivoDiffersFromSpWhenNotSp = marca.fabricanteUf === 'SP' || incentivoMarca !== incentivoSp;
  const logoAsset = marca.logoFile
    ? fs.existsSync(path.join(ROOT, 'scripts', 'catalogo', 'assets', marca.logoFile))
    : true;
  return {
    slug: marca.slug,
    ufOk,
    jsUfOk,
    tourOk,
    incentivoMarcaAmZfm: incentivoMarca,
    incentivoDiffersFromSpWhenNotSp,
    logoAsset,
    polo: marca.poloLabel,
  };
});

const ok = checks.every((c) => c.ufOk && c.logoAsset && (!fs.existsSync(path.join(deployRoot, c.slug, 'index.html')) || (c.jsUfOk && c.tourOk)));

console.log(JSON.stringify({ ok, checks }, null, 2));
if (!ok) process.exit(1);