#!/usr/bin/env node
/**
 * Baixa logotipos oficiais das marcas Carmelo Fior → scripts/catalogo/assets/{slug}-logo.webp
 *
 * Fonte: https://www.carmelofior.com.br/download-logos
 * npm run catalogo:fetch-carmelo-fior-logos
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CARMELO_FIOR_MARCAS } from '../lib/carmeloFiorMarcas.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'scripts', 'catalogo', 'assets');
const LOGO_BASE = 'https://www.carmelofior.com.br/public/images/logo';

async function downloadWebp(slug, logoPng) {
  const url = `${LOGO_BASE}/${encodeURIComponent(logoPng)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'P38-ERP-catalogo/1.0' } });
  if (!res.ok) throw new Error(`Download falhou (${res.status}): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const pngPath = path.join(OUT_DIR, `${slug}-logo-oficial.png`);
  const webpPath = path.join(OUT_DIR, `${slug}-logo.webp`);
  fs.writeFileSync(pngPath, buf);
  await sharp(pngPath).trim().webp({ quality: 92, alphaQuality: 100 }).toFile(webpPath);
  const meta = await sharp(webpPath).metadata();
  return { webpPath, width: meta.width, height: meta.height, webpKb: Math.round(fs.statSync(webpPath).size / 1024) };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const results = [];
  for (const marca of CARMELO_FIOR_MARCAS) {
    if (!marca.logoPng) {
      results.push({ slug: marca.slug, skipped: true, reason: 'sem logoPng' });
      continue;
    }
    try {
      const out = await downloadWebp(marca.slug, marca.logoPng);
      results.push({ slug: marca.slug, ok: true, ...out });
    } catch (err) {
      results.push({ slug: marca.slug, ok: false, error: String(err.message || err) });
    }
  }
  const failed = results.filter((r) => r.ok === false);
  console.log(JSON.stringify({ ok: failed.length === 0, results }, null, 2));
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});