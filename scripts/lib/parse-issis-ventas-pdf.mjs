/**
 * Extrai VENTAS x DIA do relatório ISSIs Empresarial (texto do PDF).
 * Usa coluna "Total Venta" (líquido após desconto).
 */

const LINE_RE =
  /^(\d{2})\/(\d{2})\/(\d{4})\s+([\d,]+\.\d{2})\s+(-?[\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s+[\d,]+\.\d{2}/;

function parseMoney(raw) {
  return Number(String(raw).replace(/,/g, '')) || 0;
}

/**
 * @param {string} text — conteúdo textual do PDF (pdftotext ou extração)
 * @returns {{ byMonth: Record<string, Record<string, number>>, monthKeys: string[], periodo?: { desde?: string, hasta?: string } }}
 */
export function parseIssisVentasPdfText(text) {
  const byMonth = {};
  const monthKeysSet = new Set();
  let desde;
  let hasta;

  const periodoMatch = text.match(/Desde\s*:?(\d{2}\/\d{2}\/\d{4}).*?Hasta\s*:?(\d{2}\/\d{2}\/\d{4})/is);
  if (periodoMatch) {
    desde = periodoMatch[1];
    hasta = periodoMatch[2];
  }

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('---') || trimmed.includes('CONSOLIDADO')) continue;
    if (/^Fecha\s/i.test(trimmed) || /^Periodo\s/i.test(trimmed)) continue;
    if (/Página\s+\d+/i.test(trimmed) && !LINE_RE.test(trimmed)) continue;
    if (/ISSIs Empresarial/i.test(trimmed) && !LINE_RE.test(trimmed)) continue;

    const m = trimmed.match(LINE_RE);
    if (!m) continue;

    const day = String(Number(m[1]));
    const month = m[2];
    const year = m[3];
    const totalVenta = parseMoney(m[6]);
    if (totalVenta <= 0) continue;

    const monthKey = `${year}-${month}`;
    if (!byMonth[monthKey]) byMonth[monthKey] = {};
    byMonth[monthKey][day] = Math.round(((byMonth[monthKey][day] || 0) + totalVenta) * 100) / 100;
    monthKeysSet.add(monthKey);
  }

  const monthKeys = [...monthKeysSet].sort();
  return { byMonth, monthKeys, periodo: { desde, hasta } };
}