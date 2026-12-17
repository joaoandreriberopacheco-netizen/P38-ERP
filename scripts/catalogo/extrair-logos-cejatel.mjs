#!/usr/bin/env node
/**
 * PDFs oficiais → scripts/catalogo/assets/*-logo.webp
 * Fontes: docs/imports-local/cejatel/logos-fonte/
 *
 * npm run catalogo:extrair-logos-cejatel
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PDF_DIR = path.join(ROOT, 'docs', 'imports-local', 'cejatel', 'logos-fonte');
const OUT_DIR = path.join(ROOT, 'scripts', 'catalogo', 'assets');
const TMP = path.join(ROOT, 'docs', 'imports-local', 'cejatel', '.logo-png-tmp');

/** @type {{ pdf: string, webp: string, fallbackUrl?: string }[]} */
const MAP = [
  {
    pdf: 'Logomarca Cejatel 50 anos fundo branco.pdf',
    webp: 'cejatel-grupo-logo.webp',
    fallbackUrl: 'https://www.cejatel.com.br/wp-content/uploads/2023/07/Cejatel50.png',
  },
  {
    pdf: 'Logo Cejatel Simples.pdf',
    webp: 'cejatel-logo.webp',
    fallbackUrl: 'https://www.cejatel.com.br/wp-content/uploads/2023/07/Cejatel50.png',
  },
  {
    pdf: 'Logo Raffinato - cor.pdf',
    webp: 'raffinato-hd-logo.webp',
  },
  {
    pdf: 'Logomarca Raffinato Prime - Final.pdf',
    webp: 'raffinato-prime-logo.webp',
  },
  {
    pdf: 'Logomarca Premier-1.pdf',
    webp: 'premier-logo.webp',
  },
];

async function pdfFirstPageToPng(pdfPath, pngPath) {
  fs.mkdirSync(TMP, { recursive: true });
  const outFolder = TMP;
  const r = spawnSync(
    'npx',
    ['--yes', 'pdf-to-png-converter', pdfPath, '--output-folder', outFolder, '--viewport-scale', '2'],
    { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' },
  );
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || `pdf-to-png falhou (${r.status})`);
  }
  const pngs = fs.readdirSync(outFolder).filter((f) => f.endsWith('.png')).sort();
  if (!pngs.length) throw new Error('Nenhum PNG gerado do PDF');
  const src = path.join(outFolder, pngs[0]);
  fs.copyFileSync(src, pngPath);
  for (const f of pngs) {
    try {
      fs.unlinkSync(path.join(outFolder, f));
    } catch {
      /* ignore */
    }
  }
}

async function urlToPng(url, pngPath) {
  const res = await fetch(url, { headers: { 'User-Agent': 'P38-ERP-catalogo/1.0' } });
  if (!res.ok) throw new Error(`Download ${res.status}: ${url}`);
  fs.writeFileSync(pngPath, Buffer.from(await res.arrayBuffer()));
}

async function pngToWebp(pngPath, webpPath, maxWidth = 420) {
  await sharp(pngPath)
    .trim({ threshold: 12 })
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality: 92, alphaQuality: 100 })
    .toFile(webpPath);
  const meta = await sharp(webpPath).metadata();
  return {
    webpKb: Math.round(fs.statSync(webpPath).size / 1024),
    width: meta.width,
    height: meta.height,
  };
}

async function processOne(entry) {
  const pdfPath = path.join(PDF_DIR, entry.pdf);
  const webpPath = path.join(OUT_DIR, entry.webp);
  const pngPath = path.join(TMP, entry.webp.replace(/\.webp$/, '.png'));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });

  let source = 'pdf';
  if (fs.existsSync(pdfPath)) {
    await pdfFirstPageToPng(pdfPath, pngPath);
  } else if (entry.fallbackUrl) {
    source = 'url-fallback';
    await urlToPng(entry.fallbackUrl, pngPath);
  } else {
    return { webp: entry.webp, skipped: true, reason: `PDF em falta: ${pdfPath}` };
  }
  const meta = await pngToWebp(pngPath, webpPath);
  return { webp: entry.webp, ok: true, source, ...meta };
}

async function main() {
  const results = [];
  for (const entry of MAP) {
    try {
      results.push(await processOne(entry));
    } catch (err) {
      results.push({ webp: entry.webp, ok: false, error: String(err.message || err) });
    }
  }
  const hardFail = results.filter((r) => r.ok === false);
  const skipped = results.filter((r) => r.skipped);
  console.log(JSON.stringify({ ok: hardFail.length === 0, pdfDir: PDF_DIR, results }, null, 2));
  if (hardFail.length) process.exit(1);
  if (skipped.length) {
    console.error(
      `\nAviso: ${skipped.length} logo(s) em falta — coloque os PDFs em ${PDF_DIR} (ver README).`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});