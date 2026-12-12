import { format, parseISO, getDaysInMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function brl(n) {
  return Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * @param {Record<string, number>} salesByDay — chave = dia do mês (1..31)
 * @param {string} monthKey — yyyy-MM
 * @param {{ refDateKey?: string, fullMonthAxis?: boolean, title: string, subtitle?: string, color?: string }} opts
 */
export function monthDailyBarChartSvg(salesByDay, monthKey, opts) {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = getDaysInMonth(new Date(y, m - 1, 1));
  const refDateKey = opts.refDateKey;
  const fullMonthAxis = Boolean(opts.fullMonthAxis);
  const mesParcial = Boolean(refDateKey && refDateKey.startsWith(monthKey));
  const lastDataDay = mesParcial ? Number(refDateKey.slice(8, 10)) : daysInMonth;
  const plotThrough = fullMonthAxis ? daysInMonth : lastDataDay;

  const series = [];
  for (let d = 1; d <= plotThrough; d += 1) {
    const beyondCutoff = mesParcial && d > lastDataDay;
    const val = beyondCutoff ? 0 : Number(salesByDay[String(d)] ?? salesByDay[d] ?? 0) || 0;
    series.push({ day: d, val, beyondCutoff });
  }

  const valoresPositivos = series.filter((r) => !r.beyondCutoff && r.val > 0).map((r) => r.val);
  const media =
    valoresPositivos.length > 0
      ? valoresPositivos.reduce((s, x) => s + x, 0) / valoresPositivos.length
      : 0;
  const maxVal = Math.max(media, ...series.map((r) => r.val), 1);

  const w = 520;
  const h = 180;
  const padL = 42;
  const padR = 8;
  const padT = 12;
  const padB = 28;
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;
  const barGap = 1;
  const barW = Math.max(2, (chartW - barGap * (series.length - 1)) / Math.max(series.length, 1));
  const color = opts.color || '#2563eb';

  const yScale = (v) => padT + chartH - (v / maxVal) * chartH;
  const mediaY = yScale(media);

  const bars = series
    .map((r, i) => {
      if (r.beyondCutoff) return '';
      const x = padL + i * (barW + barGap);
      const bh = r.val > 0 ? chartH - (yScale(r.val) - padT) : 0;
      const y = padT + chartH - bh;
      const opacity = r.val > 0 ? 1 : 0.12;
      const title = r.val > 0 ? `Dia ${r.day}: R$ ${brl(r.val)}` : `Dia ${r.day}: sem venda`;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" fill="${color}" opacity="${opacity}" rx="0.5"><title>${title}</title></rect>`;
    })
    .join('');

  const yTicks = [0, maxVal * 0.5, maxVal].map((v) => {
    const yy = yScale(v);
    return `<line x1="${padL}" y1="${yy}" x2="${w - padR}" y2="${yy}" stroke="#e4e4e7" stroke-width="0.5"/>
      <text x="${padL - 4}" y="${yy + 3}" text-anchor="end" font-size="7" fill="#71717a">${brl(v)}</text>`;
  });

  const xEvery = series.length > 20 ? 5 : series.length > 12 ? 3 : 2;
  const xLabels = series
    .filter((r) => r.day === 1 || r.day % xEvery === 0 || r.day === daysInMonth)
    .map((r) => {
      const i = r.day - 1;
      const x = padL + i * (barW + barGap) + barW / 2;
      return `<text x="${x.toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="6.5" fill="#71717a">${r.day}</text>`;
    })
    .join('');

  const total = series.filter((r) => !r.beyondCutoff).reduce((s, r) => s + r.val, 0);

  return `<div class="chart-card">
    <div class="chart-head">
      <div class="chart-title">${esc(opts.title)}</div>
      ${opts.subtitle ? `<div class="chart-sub">${esc(opts.subtitle)}</div>` : ''}
    </div>
    <svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="${esc(opts.title)}">
      ${yTicks.join('')}
      <line x1="${padL}" y1="${mediaY}" x2="${w - padR}" y2="${mediaY}" stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text x="${w - padR}" y="${mediaY - 3}" text-anchor="end" font-size="7" fill="#b45309">média R$ ${brl(media)}</text>
      ${bars}
      ${xLabels}
    </svg>
    <div class="chart-foot">
      <span>Total período: <strong>R$ ${brl(total)}</strong></span>
      <span>${valoresPositivos.length} dias com venda</span>
      ${mesParcial ? '<span class="parcial">mês em aberto</span>' : ''}
    </div>
  </div>`;
}

export function monthLabelPt(monthKey) {
  try {
    return format(parseISO(`${monthKey}-01`), 'MMMM yyyy', { locale: ptBR });
  } catch {
    return monthKey;
  }
}

export function buildComparativoFaturamentoHtml(report) {
  const gerado = new Date().toLocaleString('pt-BR', { timeZone: 'America/Rio_Branco' });
  const rows = report.months
    .map((block) => {
      const label = monthLabelPt(block.monthKey);
      return `<section class="month-block">
        <h2>${esc(label)}</h2>
        <div class="pair">
          ${block.issis}
          ${block.p38}
        </div>
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    * { box-sizing: border-box; }
    body { font-family: Barlow, sans-serif; font-size: 9pt; color: #18181b; margin: 0; line-height: 1.35; }
    h1 { font-size: 15pt; margin: 0 0 6px; font-weight: 700; }
    h2 { font-size: 11pt; margin: 0 0 8px; font-weight: 700; text-transform: capitalize; color: #27272a; }
    .meta { color: #71717a; margin: 0 0 14px; font-size: 8.5pt; }
    .legend { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 14px; font-size: 8pt; color: #52525b; }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
    .dash { width: 18px; height: 0; border-top: 2px dashed #f59e0b; display: inline-block; }
    .month-block { page-break-inside: avoid; margin-bottom: 18px; }
    .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .chart-card { border: 0.5px solid #e4e4e7; border-radius: 8px; padding: 8px 10px 6px; background: #fafafa; }
    .chart-head { margin-bottom: 4px; }
    .chart-title { font-weight: 700; font-size: 9pt; }
    .chart-sub { font-size: 7.5pt; color: #71717a; }
    .chart-svg { width: 100%; height: auto; display: block; }
    .chart-foot { display: flex; gap: 12px; flex-wrap: wrap; font-size: 7.5pt; color: #52525b; margin-top: 4px; }
    .chart-foot .parcial { color: #b45309; font-weight: 600; }
    .section-2026 { margin-top: 20px; padding-top: 12px; border-top: 2px solid #e4e4e7; }
    .section-2026 h2 { font-size: 12pt; margin-bottom: 12px; }
    .grid-2026 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .foot { font-size: 7.5pt; color: #a1a1aa; margin-top: 16px; }
  </style>
</head>
<body>
  <h1>Faturamento diário — ISSIs (2025) × P38 (2026)</h1>
  <p class="meta">Fonte externa: ${esc(report.issisFonte)} · P38: vendas líquidas (dashboard KPI / pedidos) · Corte ${esc(report.dataCorte)}</p>
  <div class="legend">
    <span><i class="dot" style="background:#7c3aed"></i>ISSIs — Total Venta</span>
    <span><i class="dot" style="background:#2563eb"></i>P38 — faturamento líquido</span>
    <span><i class="dash"></i>Média dos dias com venda</span>
  </div>
  <p class="meta"><strong>Linha superior:</strong> mesmo mês, 2025 (esquerda) e 2026 (direita).</p>
  ${rows}
  ${
    report.extraP38Months?.length
      ? `<div class="section-2026">
    <h2>P38 — demais meses de 2026</h2>
    <div class="grid-2026">${report.extraP38Months.join('')}</div>
  </div>`
      : ''
  }
  <p class="foot">P38 · Gerado ${esc(gerado)} (Tabatinga)</p>
</body>
</html>`;
}