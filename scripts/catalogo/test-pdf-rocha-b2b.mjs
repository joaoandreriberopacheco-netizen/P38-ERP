#!/usr/bin/env node
/**
 * PDF B2B Grupo Rocha: layout A4 (spec flat + peso por linha).
 * Uso: node scripts/catalogo/test-pdf-rocha-b2b.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML = path.resolve(__dirname, '../../deploy/catalogo-rocha/index.html');
const OUT_PDF = '/opt/cursor/artifacts/rocha-pedido-test.pdf';

async function main() {
  if (!fs.existsSync(HTML)) {
    console.error('HTML não encontrado. Rode: npm run catalogo:publicar-rocha');
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(OUT_PDF), { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(pathToFileURL(HTML).href, { waitUntil: 'domcontentloaded' });

  const codes = await page.evaluate(() =>
    CATALOGO.itens.slice(0, 4).map((i) => i.codigo_tintao).filter(Boolean),
  );

  await page.evaluate((list) => {
    const qty = {};
    for (const code of list) qty[String(code)] = 1;
    localStorage.setItem('rocha-catalog-qty-v1', JSON.stringify(qty));
  }, codes);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);

  await page.click('#cart-fab');
  await page.waitForSelector('#pedido-overlay.open');
  await page.click('#pdf-pedido-panel');
  await page.waitForSelector('#pedido-pdf-sheet.open', { timeout: 120000 });

  const sourceProbe = await page.evaluate(() => {
    const src = [...document.scripts].map((s) => s.textContent || '').join('\n');
    return {
      pdfSpecGrid: src.includes('renderPedidoPdfSpecGrid'),
      pesoInB2bCard: src.includes("label: 'Peso'") && src.includes('catalog-card-spec-peso'),
      pdfSpecCss: src.includes('.print-cards .pedido-pdf-spec'),
      badgeRowPrintCss: src.includes('.print-cards .catalog-card-print .catalog-card-badge-row'),
    };
  });

  const printHtmlProbe = await page.evaluate(() => {
    if (typeof buildPedidoPrintHtml !== 'function') return { error: 'buildPedidoPrintHtml not global' };
    const html = buildPedidoPrintHtml({});
    return {
      hasStacked: html.includes('pedido-card-spec-stacked'),
      hasPdfSpecGrid: html.includes('pedido-pdf-spec'),
      hasPesoCol: html.includes('>Peso<'),
      cardCount: (html.match(/catalog-card-print/g) || []).length,
      htmlLen: html.length,
    };
  });

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 20000 }),
    page.click('#pedido-pdf-download'),
  ]);
  await download.saveAs(OUT_PDF);

  const pdfBuf = fs.readFileSync(OUT_PDF);
  const pdfText = pdfBuf.toString('latin1');
  const pdfMentionsPeso = pdfText.includes('Peso') || pdfText.includes('peso') || pdfText.includes('kg');

  const htmlOk =
    !printHtmlProbe.error &&
    printHtmlProbe.htmlLen > 500 &&
    printHtmlProbe.hasPdfSpecGrid &&
    printHtmlProbe.hasPesoCol &&
    !printHtmlProbe.hasStacked &&
    printHtmlProbe.cardCount >= 1;

  const ok =
    sourceProbe.pdfSpecGrid &&
    sourceProbe.pesoInB2bCard &&
    sourceProbe.pdfSpecCss &&
    htmlOk &&
    pdfBuf.length > 15000 &&
    pdfMentionsPeso;

  console.log(
    JSON.stringify(
      {
        ok,
        pdf: OUT_PDF,
        pdfBytes: pdfBuf.length,
        pdfMentionsPeso,
        codesTestados: codes,
        sourceProbe,
        printHtmlProbe,
      },
      null,
      2,
    ),
  );

  await browser.close();
  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});