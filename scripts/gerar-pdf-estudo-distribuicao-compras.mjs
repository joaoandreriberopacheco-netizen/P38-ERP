#!/usr/bin/env node
/**
 * Gera PDF do estudo de distribuição de compras (one-off / relatório).
 * Uso: node scripts/gerar-pdf-estudo-distribuicao-compras.mjs
 *       node scripts/gerar-pdf-estudo-distribuicao-compras.mjs --lotes-pdf
 * Padrão: só PDF de distribuição (compra R$ por grupo no teto de R$ 160k).
 * Opcional: --lotes-pdf · --escalonamento-pdf (legado — compras manuais, sem escalonar).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { requireP38SupabaseAdmin } from './p38-supabase-admin.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs/exports');
/** Carimbo do estudo (compras do mês seguinte ao fim do período de vendas). */
const ESTUDO_STAMP = '2026-12-01';
const OUT_PDF = path.join(OUT_DIR, `P38-estudo-distribuicao-compras-${ESTUDO_STAMP}.pdf`);
const OUT_PDF_LOTES = path.join(OUT_DIR, `P38-estudo-lotes-compras-${ESTUDO_STAMP}.pdf`);
const OUT_PDF_ESCALONAMENTO = path.join(OUT_DIR, `P38-estudo-escalonamento-compras-${ESTUDO_STAMP}.pdf`);

/** Vendas out–nov/2026 → plano de compra dezembro/2026. */
const MES_COMPRA_LABEL = 'Dezembro/2026';
const DATA_INICIO = '2026-10-01';
const DATA_FIM = '2026-11-30';
/** Teto de mercadoria (lotes/escalonamento); frete e avaria à parte — ver notas no PDF. */
const TETO_COMPRA_RS = 160000;
const CONSERVADOR = TETO_COMPRA_RS;
const AGRESSIVO = TETO_COMPRA_RS;
const CENARIO_UNICO = CONSERVADOR === AGRESSIVO;
/** Referência operacional P38 (embarque Tintão / pedidos típicos). */
const VARIACAO_ESTIMADA_PCT = 2;
let TOTAL_VENDAS = 0;
let PEDIDOS = 0;
const LOTE_CIMENTO_RS = 13800;
const LOTE_CIMENTO_SACOS = 320;
const LOTE_PADRAO_RS = 5000;
/** Diferença máxima aceitável antes de ajustar o último lote ao teto do cenário. */
const TOLERANCIA_LOTE_RS = 1;
/** Forro PVC — pedido único (não escala em rodadas extra). */
const LOTE_FORRO_PVC_RS = 10000;
const GRUPO_PISO = 'Piso e porcelanato';
const GRUPO_FORRO_PVC = 'Forro PVC';
const LABEL_ITENS_PEQUENOS = 'Itens menores';
/** Grupo fora da alocação de compra (partilha redistribuída nos demais). */
const GRUPO_EXCLUIDO_ALOC = 'Bloco de concreto';
/** Grupos com linha própria na secção de itens menores (&lt; 2% vendas ou lista fixa). */
const LIMITE_ITENS_PEQUENOS_PCT = 2;
const GRUPOS_ITENS_PEQUENOS = new Set([
  'Diversos (cadastro / SKU avulso)',
  'Elétrica e iluminação',
  'Ferramentas',
  'Fitas e vedantes',
  'Hidráulica — conexões e acessórios',
]);

/** Destaque fim de ano — categoria h1 TINTA (período do estudo). */
const TINTA_DESTAQUE = {
  categoria: 'TINTA',
  valorVendas: 4844.64,
  pct: 1.42,
};

function brl(n) {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pctStr(p) {
  return `${p.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

/** Paleta alinhada a `generateRelatorioEstoqueGlobalPdf.js` (zinc). */
const PDF_INK = 'rgb(24, 24, 27)';
const PDF_MUTED = 'rgb(113, 113, 122)';
const PDF_LINE = 'rgb(220, 220, 224)';
/** Grade das tabelas de estudo (hairline, subordinada ao texto). */
const PDF_TABLE_LINE = 'rgb(235, 235, 238)';
const PDF_TABLE_BORDER_WIDTH = '0.35px';
const PDF_ACCENT = 'rgb(39, 39, 42)';

function pdfBarlowFontLink() {
  return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,600;0,700;0,800;1,400&amp;display=swap" />`;
}

function pdfBarlowStack() {
  return "'Barlow', 'Liberation Sans', 'DejaVu Sans', Arial, Helvetica, sans-serif";
}

function pdfStudyStyles() {
  return `
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #000000;
      font-family: 'Liberation Sans', 'DejaVu Sans', Arial, Helvetica, sans-serif;
      font-size: 9pt;
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      text-rendering: geometricPrecision;
    }
    h1 { font-size: 13pt; margin: 0 0 6px; font-weight: 700; color: #000; }
    .meta { margin: 0 0 8px; font-size: 8.5pt; color: #222; }
    .note { font-size: 8pt; color: #333; margin: 0 0 6px; }
    table.study-table {
      width: 100%;
      table-layout: fixed;
    }
    table.study-table td.num { text-align: right; }
    .callout {
      border: 1px solid #3b5ccc;
      background-color: #f5f8ff;
      padding: 6px 8px;
      margin: 0 0 8px;
      font-size: 7.5pt;
      line-height: 1.35;
      color: #000;
    }
    .foot {
      margin-top: 8px;
      font-size: 7.5pt;
      color: #444;
      border-top: 1px solid #999;
      padding-top: 6px;
    }
    code { font-family: 'Liberation Mono', 'DejaVu Sans Mono', monospace; font-size: 0.95em; }
  `;
}

function saleDate(pv) {
  const d = pv.dados || {};
  for (const k of ['data_venda', 'data_emissao', 'data_fechamento']) {
    const v = d[k];
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  }
  return pv.created_at
    ? new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Rio_Branco',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(pv.created_at))
    : null;
}

function st(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .trim();
}

function elegivel(pv) {
  if (st(pv.status ?? pv.dados?.status) === 'CANCELADO') return false;
  const tp = st(pv.tipo ?? pv.dados?.tipo);
  if (tp === 'ORCAMENTO' || tp === 'ORÇAMENTO') return false;
  return !!saleDate(pv);
}

function normalizarSiglaUnidade(sigla) {
  const s = String(sigla || '').trim().toUpperCase();
  if (!s) return 'UN';
  if (s === 'CAIXA' || s === 'CXS') return 'CX';
  if (s === 'SACO' || s === 'SACOS') return 'SC';
  if (s === 'METRO' || s === 'M²' || s === 'M2') return 'M2';
  return s;
}

function labelUnidadeHumana(sigla) {
  const s = normalizarSiglaUnidade(sigla);
  const map = {
    CX: 'caixas',
    SC: 'sacos',
    UN: 'un.',
    M2: 'm²',
    PC: 'pç.',
    FD: 'fardos',
    RL: 'rolos',
    GL: 'galões',
    LT: 'L',
    KG: 'kg',
  };
  return map[s] || s;
}

async function loadDadosVendas() {
  const supabase = requireP38SupabaseAdmin();
  const pedidoIds = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('pedido_venda')
      .select('id, status, tipo, dados, created_at')
      .range(from, from + 999);
    if (error) throw error;
    if (!data?.length) break;
    for (const pv of data) {
      if (!elegivel(pv)) continue;
      const sd = saleDate(pv);
      if (sd >= DATA_INICIO && sd <= DATA_FIM) pedidoIds.push(pv.id);
    }
    if (data.length < 1000) break;
  }

  const itemRows = [];
  for (let i = 0; i < pedidoIds.length; i += 80) {
    const batch = pedidoIds.slice(i, i + 80);
    for (let off = 0; ; off += 1000) {
      const { data, error } = await supabase
        .from('pedido_venda_item')
        .select('produto_id, total, quantidade_comercial, unidade_sigla, dados')
        .in('pedido_venda_id', batch)
        .range(off, off + 999);
      if (error) throw error;
      if (!data?.length) break;
      itemRows.push(...data);
      if (data.length < 1000) break;
    }
  }

  const produtoIds = [...new Set(itemRows.map((r) => r.produto_id).filter(Boolean))];
  const produtoH1 = new Map();
  const produtoVitrine = new Map();
  for (let i = 0; i < produtoIds.length; i += 200) {
    const { data, error } = await supabase
      .from('produto')
      .select('id, campo_hierarquico_1, unidade_vitrine, unidade_principal, dados')
      .in('id', produtoIds.slice(i, i + 200));
    if (error) throw error;
    for (const p of data || []) {
      produtoH1.set(p.id, (p.campo_hierarquico_1 || p.dados?.campo_hierarquico_1 || '').trim());
      const uv =
        p.unidade_vitrine ||
        p.dados?.unidade_vitrine ||
        p.unidade_principal ||
        p.dados?.unidade_principal ||
        'UN';
      produtoVitrine.set(p.id, normalizarSiglaUnidade(uv));
    }
  }

  const byH1 = {};
  /** @type {Map<string, Map<string, { qtd: number, valor: number }>>} */
  const porGrupoUnidade = new Map();

  for (const row of itemRows) {
    const val = Number(row.total) || Number(row.dados?.total) || 0;
    if (!val) continue;
    const h1 = produtoH1.get(row.produto_id) || '(sem campo_hierarquico_1)';
    const grupo = linhaConsolidadaFinal(h1);
    byH1[h1] = (byH1[h1] || 0) + val;

    const qtd =
      Number(row.quantidade_comercial) ||
      Number(row.dados?.quantidade) ||
      Number(row.dados?.quantidade_comercial) ||
      0;
    if (qtd <= 0) continue;

    const siglaLinha = normalizarSiglaUnidade(row.unidade_sigla || row.dados?.unidade_medida);
    const siglaVitrine = produtoVitrine.get(row.produto_id) || 'UN';
    const sigla = siglaLinha && siglaLinha !== 'UN' ? siglaLinha : siglaVitrine;

    if (!porGrupoUnidade.has(grupo)) porGrupoUnidade.set(grupo, new Map());
    const bucket = porGrupoUnidade.get(grupo);
    const cur = bucket.get(sigla) || { qtd: 0, valor: 0 };
    cur.qtd += qtd;
    cur.valor += val;
    bucket.set(sigla, cur);
  }

  const totalVendas = Object.values(byH1).reduce((s, v) => s + v, 0);
  TOTAL_VENDAS = Math.round(totalVendas * 100) / 100;
  PEDIDOS = pedidoIds.length;

  const sorted = Object.entries(byH1)
    .sort((a, b) => b[1] - a[1])
    .map(([categoria, valor]) => ({
      categoria,
      valor: Math.round(valor * 100) / 100,
      pct: totalVendas > 0 ? Math.round((100 * valor) / totalVendas * 100) / 100 : 0,
    }));

  const statsPorGrupo = new Map();
  for (const [grupo, unidades] of porGrupoUnidade) {
    let melhor = null;
    for (const [sigla, stt] of unidades) {
      if (!melhor || stt.valor > melhor.valor) melhor = { sigla, ...stt };
    }
    if (!melhor || melhor.qtd <= 0) {
      statsPorGrupo.set(grupo, null);
      continue;
    }
    const precoMedio = Math.round((melhor.valor / melhor.qtd) * 100) / 100;
    statsPorGrupo.set(grupo, {
      unidade: melhor.sigla,
      precoMedio,
      qtdVendida: Math.round(melhor.qtd * 100) / 100,
      valorVendido: Math.round(melhor.valor * 100) / 100,
    });
  }

  return { categorias: sorted, statsPorGrupo };
}

/** Compat: só a lista de categorias h1. */
async function loadCategorias() {
  const { categorias } = await loadDadosVendas();
  return categorias;
}

/** Agrupa categorias &lt; 0,5% em blocos temáticos para leitura do PDF. */
function grupoDemaisCategoria(categoria) {
  const n = st(categoria);

  if (
    n.includes('LINHA DE PEDREIRO') ||
    n.includes('ESPATULA') ||
    n.includes('DESEMPENADEIRA') ||
    n.includes('SERRA MANUAL') ||
    n.includes('DISCO DE CORTE') ||
    n.includes('LAPIS DE CARPINTEIRO') ||
    n === 'LIXA'
  ) {
    return 'FERRAMENTAS';
  }

  if (
    n.includes('LAMPADA') ||
    n.includes('DISJUNTOR') ||
    n.includes('INTERRUPTOR') ||
    n.includes('SPOT LED') ||
    n.includes('PLAFON') ||
    n.includes('FIO PARALELO')
  ) {
    return 'Elétrica e iluminação';
  }

  if (
    n.includes('FITA CREPE') ||
    n.includes('FITA ISOLANTE') ||
    n.includes('FITA VEDA') ||
    n.includes('FITA AUTOADERENTE')
  ) {
    return 'Fitas e vedantes';
  }

  if (
    n === 'JOELHO' ||
    n === 'TE' ||
    n.startsWith('TE ESGOTO') ||
    n === 'LUVA' ||
    n === 'UNIAO' ||
    n === 'CAP' ||
    n === 'BOCAL' ||
    n.includes('JUNCAO') ||
    n.includes('JUNÇÃO') ||
    n.includes('VALVULA') ||
    n === 'VÁLVULA' ||
    n.includes('SIFAO') ||
    n.includes('ENGATE FLEX') ||
    n.startsWith('REGISTRO') ||
    n.startsWith('NIPEL') ||
    n.startsWith('ADAPTADOR') ||
    n.startsWith('BUCHA') ||
    n.includes('RALO') ||
    n.includes('ADESIVO PLASTICO P/ TUBOS') ||
    n.includes('ADESIVO PLÁSTICO P/ TUBOS') ||
    n.includes('CONDUITE')
  ) {
    return 'Hidráulica — conexões e acessórios';
  }

  if (
    n.includes('VASO SANITARIO') ||
    n.includes('TORNEIRA') ||
    n.includes('CHUVEIRO') ||
    n.includes('PIA BANHEIRO') ||
    n.includes('CUBA DE APOIO') ||
    n === 'FECHADURA' ||
    n.includes('MECANISMO UNIVERSAL') ||
    n.includes('CAIXA DE DESCARGA') ||
    n.includes('CAIXA SIFONADA') ||
    n.includes('BOIA P/ CX') ||
    n.includes("ADAPTADOR P/ CX")
  ) {
    return 'Louças, metais e banheiro';
  }

  if (
    n === 'SEIXO' ||
    n === 'AREIA' ||
    n.includes('CAL SUPERCAL') ||
    n === 'REVESTIMENTO' ||
    n.includes('JUNTA PISO') ||
    n === 'REJUNTE' ||
    n === 'COMPENSADO' ||
    n.includes('CIMENTO BRANCO') ||
    n.includes('TELHA') ||
    n === 'PREGO' ||
    n.includes('PREGO TELHEIRO') ||
    n.includes('ARAME RECOZIDO') ||
    n.includes('XADREZ')
  ) {
    return 'Material de obra e agregados';
  }

  if (
    n.includes('THINNER') ||
    n.includes('MASSA CORRIDA') ||
    n.includes('MASSA ACRILICA') ||
    n.includes('TINTA ESMALTE') ||
    n.includes('TINTA SPRAY') ||
    n.includes('TINTA ANTICORROSIVA') ||
    n === 'VERNIZ' ||
    n.includes('CORANTE') ||
    n.startsWith('PINCEL') ||
    n.includes('ROLO DE') ||
    n.includes('BANDEJA P/PINTURA') ||
    n.includes('GARFO P/ ROLO')
  ) {
    return 'Pintura — complementos';
  }

  if (n.includes('PERFIL DE PVC')) {
    return 'Perfis PVC';
  }

  if (n === 'FRETE') {
    return 'Transporte';
  }

  return 'Diversos (cadastro / SKU avulso)';
}

/** Mapeia cada h1 do Supabase para uma das ~19 linhas do PDF (ordem alfabética). */
function linhaConsolidadaFinal(categoria) {
  const n = st(categoria);

  if (n === 'PISO' || n === 'PORCELANATO' || n === 'REVESTIMENTO' || n.includes('JUNTA PISO')) {
    return 'Piso e porcelanato';
  }
  if (n === 'CIMENTO PORTLAND') return 'Cimento Portland';
  if (n === 'ARGAMASSA') return 'Argamassa';
  if (n === 'FORRO PVC') return 'Forro PVC';
  if (n === 'VERGALHAO DE FERRO' || n === 'ESTRIBO') return 'Ferro — vergalhão e estribos';
  if (n === 'BLOCO DE CONCRETO') return 'Bloco de concreto';
  if (n === "CAIXA D'AGUA" || n === 'CAIXA D AGUA') return "Caixa d'água";
  if (n === 'TINTA') return 'Tinta';
  if (n === 'TUBO') return 'Tubo';

  const g = grupoDemaisCategoria(categoria);
  if (g === 'FERRAMENTAS') return 'Ferramentas';
  return g;
}

function consolidarParaTabela(categorias) {
  const map = new Map();
  for (const row of categorias) {
    const nome = linhaConsolidadaFinal(row.categoria);
    if (!map.has(nome)) map.set(nome, { nome, valor: 0, pct: 0 });
    const b = map.get(nome);
    b.valor += row.valor;
    b.pct += row.pct;
  }

  let rows = [...map.values()].map((b) => ({
    nome: b.nome,
    valor: Math.round(b.valor * 100) / 100,
    pct: Math.round(b.pct * 100) / 100,
  }));

  rows.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));

  return rows;
}

function isGrupoItensPequenos(row) {
  return GRUPOS_ITENS_PEQUENOS.has(row.nome) || row.pctVendas < LIMITE_ITENS_PEQUENOS_PCT;
}

/**
 * Remove Bloco de concreto da alocação, redistribui o % proporcionalmente
 * e separa grupos principais vs itens menores.
 */
function prepararLinhasAlocacao(rows) {
  const bloco = rows.find((r) => r.nome === GRUPO_EXCLUIDO_ALOC);
  const blocoPct = bloco?.pct ?? 0;
  const semBloco = rows.filter((r) => r.nome !== GRUPO_EXCLUIDO_ALOC);
  const somaSemBloco = semBloco.reduce((s, r) => s + r.pct, 0);

  const enriquecidas = semBloco.map((r) => {
    const pctVendas = r.pct;
    const pctAloc =
      somaSemBloco > 0
        ? Math.round((pctVendas + blocoPct * (pctVendas / somaSemBloco)) * 1000) / 1000
        : 0;
    const base = { nome: r.nome, valor: r.valor, pctVendas, pctAloc, pct: pctAloc };
    const section = isGrupoItensPequenos({ nome: r.nome, pctVendas }) ? 'small' : 'main';
    return { ...base, section };
  });

  const sortNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
  const main = enriquecidas.filter((r) => r.section === 'main').sort(sortNome);
  const small = enriquecidas.filter((r) => r.section === 'small').sort(sortNome);

  return { main, small, ordered: [...main, ...small], blocoPct, blocoValor: bloco?.valor ?? 0 };
}

function alocacaoPar(row) {
  const c = Math.round((row.pctAloc / 100) * CONSERVADOR * 100) / 100;
  const a = Math.round((row.pctAloc / 100) * AGRESSIVO * 100) / 100;
  return { c, a };
}

function fecharTetoAlocacaoRows(rows, getterCompra) {
  const valores = rows.map((r) => ({ row: r, compra: getterCompra(r) }));
  let soma = roundMoney(valores.reduce((s, x) => s + x.compra, 0));
  const diff = roundMoney(TETO_COMPRA_RS - soma);
  if (Math.abs(diff) > 0.004) {
    for (let i = valores.length - 1; i >= 0; i -= 1) {
      if (valores[i].compra > 0) {
        valores[i].compra = roundMoney(valores[i].compra + diff);
        break;
      }
    }
    soma = roundMoney(valores.reduce((s, x) => s + x.compra, 0));
  }
  return { valores, somaCompra: soma };
}

function buildHtml(categorias, statsPorGrupo = new Map()) {
  const { main, small, ordered, blocoPct } = prepararLinhasAlocacao(consolidarParaTabela(categorias));
  const { valores, somaCompra } = fecharTetoAlocacaoRows(ordered, (row) => alocacaoPar(row).c);

  const linhasTabela = [];
  let somaPctAloc = 0;

  const pushDataRow = (row, compra) => {
    somaPctAloc += row.pctAloc;
    const trClass = row.nome === 'Tinta' ? ' class="row-emphasis"' : '';
    const est = formatarEstimativaQuantidade(row.nome, compra, statsPorGrupo.get(row.nome));
    linhasTabela.push(
      `<tr${trClass}><td>${esc(row.nome)}</td><td class="num">${pctStr(row.pctAloc)}</td><td class="num val-rs"><strong>${brl(compra)}</strong></td><td class="num qty-est">${esc(est.texto)}</td></tr>`,
    );
  };

  const secMap = new Map(valores.map((v) => [v.row.nome, v]));
  for (const row of main) pushDataRow(row, secMap.get(row.nome).compra);
  if (small.length) {
    linhasTabela.push(
      `<tr class="section-small-header"><td colspan="4">Itens menores (&lt; ${LIMITE_ITENS_PEQUENOS_PCT}% vendas)</td></tr>`,
    );
    for (const row of small) pushDataRow(row, secMap.get(row.nome).compra);
  }

  linhasTabela.push(
    `<tr class="total"><td><strong>TOTAL</strong></td><td class="num"><strong>${pctStr(Math.round(somaPctAloc * 10) / 10)}</strong></td><td class="num val-rs"><strong>${brl(somaCompra)}</strong></td><td class="num">—</td></tr>`,
  );

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Distribuição de compras — ${esc(MES_COMPRA_LABEL)}</title>
  ${pdfBarlowFontLink()}
  <style>
    ${pdfStudyStyles()}
    ${pdfDistribExtrasStyles()}
  </style>
</head>
<body class="distrib-doc">
  <h1>Distribuição de compras — ${esc(MES_COMPRA_LABEL)}</h1>
  <p class="meta">
    Quanto comprar em cada grupo para fechar <strong>R$ ${brl(TETO_COMPRA_RS)}</strong> em mercadoria.
    Proporção: vendas ${formatDateBr(DATA_INICIO)}–${formatDateBr(DATA_FIM)} (R$ ${brl(TOTAL_VENDAS)} · ${PEDIDOS.toLocaleString('pt-BR')} pedidos).
    ${esc(GRUPO_EXCLUIDO_ALOC)} fora (${pctStr(blocoPct)} redistribuído nos demais).
  </p>
  <table class="study-table distrib-table">
    <colgroup>
      <col class="col-grupo" /><col class="col-pct" /><col class="col-compra" /><col class="col-qty" />
    </colgroup>
    <thead><tr><th>Grupo</th><th>% da compra</th><th>Comprar (R$)</th><th>Qtd. estimada</th></tr></thead>
    <tbody>${linhasTabela.join('\n')}</tbody>
  </table>
  <p class="foot">
    Qtd. estimada ≈ valor ÷ preço médio de venda no período, na unidade de vitrine mais vendida do grupo (ex.: CX, SC, un.).
    Só mercadoria — frete e avaria (~${VARIACAO_ESTIMADA_PCT}% se embarque) à parte. Fonte: Supabase.
    ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Rio_Branco' })}.
  </p>
</body>
</html>`;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function notaFreteVariacaoHtml() {
  const reservaVaria = roundMoney((TETO_COMPRA_RS * VARIACAO_ESTIMADA_PCT) / 100);
  return `<div class="callout">
    <strong>${esc(MES_COMPRA_LABEL)} — envelope de compra:</strong> R$ ${brl(TETO_COMPRA_RS)} <em>só mercadoria</em>
    (alocação e lotes). <strong>Frete:</strong> cotar e pagar à parte por pedido (não entra nos R$ ${brl(TETO_COMPRA_RS)}).
    <strong>Variação / avaria estimada:</strong> reserva de referência ~${VARIACAO_ESTIMADA_PCT}% (≈ R$ ${brl(reservaVaria)}) nas compras com embarque, se aplicável.
  </div>`;
}

function formatDateBr(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Grade completa estilo Resumo global de estoque (distrib + lotes). */
function pdfResumoGlobalTableCss(tableSelector, density = 'compact') {
  const font = pdfBarlowStack();
  const spacious = density === 'spacious';
  const bodyPt = spacious ? 11.5 : 9;
  const headPt = spacious ? 12.5 : 9;
  const padCell = spacious ? '8px 8px' : '4px 6px';
  const padHead = spacious ? '9px 8px' : '5px 6px';
  const lineHeight = spacious ? 1.45 : 1.25;
  return `
    ${tableSelector} {
      border-collapse: collapse;
      margin: ${spacious ? '10px 0 16px' : '8px 0 12px'};
      font-family: ${font};
    }
    ${tableSelector} th,
    ${tableSelector} td {
      border: ${PDF_TABLE_BORDER_WIDTH} solid ${PDF_TABLE_LINE};
      padding: ${padCell};
      font-size: ${bodyPt}pt;
      vertical-align: middle;
      background-color: #ffffff;
      color: ${PDF_INK};
      word-wrap: break-word;
      line-height: ${lineHeight};
    }
    ${tableSelector} thead th {
      font-size: ${headPt}pt;
      font-weight: 700;
      color: ${PDF_MUTED};
      text-transform: uppercase;
      letter-spacing: 0.02em;
      padding: ${padHead};
    }
    ${tableSelector} td.val-rs {
      color: ${PDF_ACCENT};
      font-weight: 700;
      text-align: right;
    }
    ${tableSelector} tr.row-emphasis td:first-child {
      font-weight: 700;
    }
    ${tableSelector} tr.total td {
      font-weight: 700;
      color: ${PDF_INK};
    }
    ${tableSelector} tr.total td.val-rs {
      color: ${PDF_ACCENT};
    }
    ${tableSelector} tr.section-small-header td {
      font-weight: 700;
      color: ${PDF_MUTED};
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      background-color: #ffffff;
      border: ${PDF_TABLE_BORDER_WIDTH} solid ${PDF_TABLE_LINE};
      border-top: 0.5px solid ${PDF_LINE};
      padding: 6px 6px 4px;
    }
  `;
}

function pdfDistribExtrasStyles() {
  return `
    body.distrib-doc { font-size: 10pt; line-height: 1.4; }
    body.distrib-doc .meta { font-size: 9pt; margin-bottom: 10px; }
    body.distrib-doc .note { font-size: 8.5pt; margin-bottom: 10px; }
    body.distrib-doc .tinta-callout {
      padding: 8px 10px;
      font-size: 8.5pt;
      margin-bottom: 10px;
      line-height: 1.4;
    }
    body.distrib-doc .foot { font-size: 8pt; margin-top: 10px; padding-top: 8px; }
    ${pdfResumoGlobalTableCss('table.distrib-table')}
    col.col-grupo { width: 34%; }
    col.col-pct { width: 14%; }
    col.col-compra { width: 20%; }
    col.col-qty { width: 32%; }
    td.qty-est { font-size: 8.5pt; color: ${PDF_MUTED}; }
  `;
}

function pdfLotesExtrasStyles() {
  return `
    body.lotes-doc {
      font-family: ${pdfBarlowStack()};
      font-size: 11.5pt;
      line-height: 1.5;
      color: ${PDF_INK};
    }
    body.lotes-doc h1 { font-size: 14pt; margin: 0 0 10px; font-weight: 700; color: ${PDF_INK}; }
    body.lotes-doc .meta { font-size: 10.5pt; margin-bottom: 12px; color: ${PDF_INK}; }
    body.lotes-doc .note { font-size: 10pt; margin-bottom: 12px; color: ${PDF_MUTED}; }
    body.lotes-doc .callout { padding: 10px 12px; font-size: 10pt; margin-bottom: 12px; line-height: 1.45; }
    body.lotes-doc .foot { font-size: 9.5pt; margin-top: 14px; padding-top: 10px; }
    ${pdfResumoGlobalTableCss('table.lotes-table', 'spacious')}
    table.lotes-table tr.group-row td {
      padding-top: 9px;
      padding-bottom: 10px;
    }
    table.lotes-table tr.group-row + tr.sub-lotes td {
      padding-top: 8px;
    }
    table.lotes-table tr.group-block-end td {
      border: ${PDF_TABLE_BORDER_WIDTH} solid ${PDF_TABLE_LINE};
      padding-bottom: 10px;
    }
    table.lotes-table .lot-hint {
      font-size: 9.5pt;
      color: ${PDF_MUTED};
      font-weight: 400;
    }
    table.lotes-table tr.sub-lotes td {
      font-size: 10.5pt;
      color: ${PDF_MUTED};
      padding-top: 4px;
      padding-bottom: 18px;
      line-height: 1.45;
      vertical-align: top;
      background-color: #ffffff;
    }
    table.lotes-table tr.sub-lotes td.sub-lot-col {
      padding-left: 10px;
      padding-right: 10px;
    }
    table.lotes-table .sub-lote-row {
      display: table;
      width: 100%;
      table-layout: fixed;
      margin: 0 0 6px;
    }
    table.lotes-table .sub-lote-row:last-child {
      margin-bottom: 0;
    }
    table.lotes-table .sub-lote-n,
    table.lotes-table .sub-lote-v {
      display: table-cell;
      vertical-align: baseline;
    }
    table.lotes-table .sub-lote-n {
      width: 42%;
      text-align: left;
      color: ${PDF_MUTED};
      font-weight: 600;
      padding-right: 14px;
    }
    table.lotes-table .sub-lote-v {
      width: 58%;
      text-align: right;
      color: ${PDF_ACCENT};
      font-weight: 700;
      padding-left: 8px;
    }
    table.lotes-table tr.section-small-header td {
      font-size: 10.5pt;
      padding-top: 10px;
      padding-bottom: 8px;
    }
    col.c-g { width: 34%; }
    col.c-p { width: 12%; }
    col.c-a { width: 27%; }
  `;
}

function pdfEscalonamentoExtrasStyles() {
  return `
    body.escala-doc {
      font-family: ${pdfBarlowStack()};
      font-size: 9pt;
      line-height: 1.25;
      color: ${PDF_INK};
    }
    body.escala-doc h1 { font-size: 11.5pt; margin: 0 0 4px; font-weight: 700; }
    body.escala-doc .meta { font-size: 8pt; margin-bottom: 5px; line-height: 1.3; }
    body.escala-doc .note { font-size: 7.5pt; margin-bottom: 6px; color: ${PDF_MUTED}; line-height: 1.3; }
    body.escala-doc .foot { font-size: 7pt; margin-top: 6px; padding-top: 5px; }
    body.escala-doc .escala-title {
      font-size: 12pt;
      margin: 16px 0 8px;
      color: ${PDF_INK};
      font-weight: 700;
    }
  body.escala-doc .escala-title:first-of-type { margin-top: 8px; }
    ${pdfResumoGlobalTableCss('table.escalonamento-table', 'compact')}
    table.escalonamento-table { margin: 4px 0 6px; }
    table.escalonamento-table tr.escala-row td {
      padding-top: 2px;
      padding-bottom: 2px;
    }
    table.escalonamento-table tr.escala-row td[rowspan] {
      vertical-align: top;
      padding-top: 3px;
    }
    table.escalonamento-table col.c-r { width: 8%; }
    table.escalonamento-table col.c-g { width: 34%; }
    table.escalonamento-table col.c-92 { width: 29%; }
    table.escalonamento-table col.c-120 { width: 29%; }
    table.escalonamento-table td.sub-lot-val {
      font-weight: 600;
      color: ${PDF_ACCENT};
    }
  `;
}

/** Sublinha: apenas rótulo "Lote N" + valor R$ (sem sacos, notas ou qualificadores). */
function itensSubLinhaDeValores(lotesRs) {
  if (!lotesRs?.length) return [];
  return lotesRs.map((v, i) => ({
    label: `Lote ${i + 1}`,
    valor: `R$ ${brl(v)}`,
  }));
}

function subLinhasLoteColunaHtml(itens) {
  if (!itens.length) return '—';
  return itens
    .map(
      (it) =>
        `<div class="sub-lote-row"><span class="sub-lote-n">${esc(it.label)}</span><span class="sub-lote-v val-rs">${esc(it.valor)}</span></div>`,
    )
    .join('');
}

function buildHtmlLotes(lotes, prep) {
  let somaAlocCons = 0;
  let somaAlocAgr = 0;
  const rows = [];
  let prevSection = 'main';
  for (const r of lotes) {
    const section = r.section ?? 'main';
    if (section === 'small' && prevSection !== 'small') {
      rows.push(
        `<tr class="section-small-header"><td colspan="4">Itens menores (&lt; ${LIMITE_ITENS_PEQUENOS_PCT}% vendas e satélites temáticos)</td></tr>`,
      );
    }
    prevSection = section;
    somaAlocCons += r.alocCons;
    somaAlocAgr += r.alocAgr;
    const isCimento = r.grupo === 'Cimento Portland';
    const isForroPvc = r.grupo === GRUPO_FORRO_PVC;
    let trClass = ' class="group-row"';
    if (isCimento || r.grupo === 'Tinta') trClass = ' class="group-row row-emphasis"';

    const grupoLabel = esc(r.grupo);

    rows.push(
      `<tr${trClass}><td>${grupoLabel}</td><td class="num">${pctStr(r.pct)}</td><td class="num val-rs">${brl(r.alocCons)}</td><td class="num val-rs">${brl(r.alocAgr)}</td></tr>`,
    );

    const consSub = subLinhasLoteColunaHtml(itensSubLinhaDeValores(r.lotesCons));
    const agrSub = subLinhasLoteColunaHtml(itensSubLinhaDeValores(r.lotesAgr));
    if ((r.lotesCons?.length ?? 0) > 0 || (r.lotesAgr?.length ?? 0) > 0) {
      rows.push(
        `<tr class="sub-lotes group-block-end"><td></td><td></td><td class="sub-lot-col">${consSub}</td><td class="sub-lot-col">${agrSub}</td></tr>`,
      );
    }
  }
  rows.push(
    `<tr class="total"><td><strong>TOTAL</strong></td><td class="num">—</td><td class="num val-rs"><strong>${brl(Math.round(somaAlocCons * 100) / 100)}</strong></td><td class="num val-rs"><strong>${brl(Math.round(somaAlocAgr * 100) / 100)}</strong></td></tr>`,
  );

  const cimento = lotes.find((r) => r.grupo === 'Cimento Portland');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Estudo — Lotes de Compra</title>
  ${pdfBarlowFontLink()}
  <style>
    ${pdfStudyStyles()}
    ${pdfLotesExtrasStyles()}
  </style>
</head>
<body class="lotes-doc">
  <h1>Estudo — Lotes e número de compras</h1>
  <p class="meta">
    <strong>Período de vendas:</strong> ${formatDateBr(DATA_INICIO)} a ${formatDateBr(DATA_FIM)} ·
    teto mercadoria <strong>R$ ${brl(TETO_COMPRA_RS)}</strong> (${esc(MES_COMPRA_LABEL)}). <strong>${esc(GRUPO_EXCLUIDO_ALOC)}</strong> fora da alocação (${pctStr(prep?.blocoPct ?? 0)} redistribuído).
  </p>
  ${notaFreteVariacaoHtml()}
  <div class="callout">
    <strong>Cimento Portland:</strong> lote fixo ${LOTE_CIMENTO_SACOS} sacos ≈ R$ ${brl(LOTE_CIMENTO_RS)}.
    Alocação R$ ${brl(cimento?.alocCons ?? 0)} → ${cimento?.comprasCons ?? 0} compra(s) = ${cimento?.sacosCons ?? 0} sacos (≈ R$ ${brl(cimento?.valorPedidoCons ?? 0)} em pedidos).
    Alocação R$ ${brl(cimento?.alocAgr ?? 0)} → ${cimento?.comprasAgr ?? 0} compra(s) = ${cimento?.sacosAgr ?? 0} sacos (≈ R$ ${brl(cimento?.valorPedidoAgr ?? 0)}).
  </div>
  <p class="note">Sublinhas: só <strong>Lote N</strong> e o valor em R$ (colunas 92k e 120k), com rótulo à esquerda e valor à direita. Itens menores: sublinha na 1ª linha da secção.</p>
  <table class="study-table lotes-table">
    <colgroup>
      <col class="c-g" /><col class="c-p" /><col class="c-a" /><col class="c-a" />
    </colgroup>
    <thead>
      <tr>
        <th>Grupo</th><th>% aloc.</th><th>Alocação R$ ${brl(TETO_COMPRA_RS)}</th><th>${CENARIO_UNICO ? '—' : `Alocação R$ ${brl(AGRESSIVO)}`}</th>
      </tr>
    </thead>
    <tbody>${rows.join('\n')}</tbody>
  </table>
  <p class="foot">Estudo apenas — não altera o sistema P38-ERP. Escalonamento por rodada: PDF <code>P38-estudo-escalonamento-compras-2026-10-11.pdf</code>. Gerado ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Rio_Branco' })}.</p>
</body>
</html>`;
}

function buildHtmlEscalonamento(lotes, prep) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Estudo — Escalonamento de Compras</title>
  ${pdfBarlowFontLink()}
  <style>
    ${pdfStudyStyles()}
    ${pdfEscalonamentoExtrasStyles()}
  </style>
</head>
<body class="escala-doc">
  <h1>Escalonamento por rodada</h1>
  <p class="meta">
    <strong>${esc(MES_COMPRA_LABEL)}</strong> · vendas base ${formatDateBr(DATA_INICIO)} a ${formatDateBr(DATA_FIM)} ·
    teto mercadoria <strong>R$ ${brl(TETO_COMPRA_RS)}</strong>. <strong>${esc(GRUPO_EXCLUIDO_ALOC)}</strong> fora da alocação (${pctStr(prep?.blocoPct ?? 0)} redistribuído).
  </p>
  ${notaFreteVariacaoHtml()}
  <p class="note">Rodada 1: um lote de cada grupo (A–Z). Rodadas seguintes: próximo lote dos grupos com saldo. <strong>${esc(GRUPO_PISO)}</strong> só no final. Valores na grelha são só o montante em R$ do lote naquela rodada (mercadoria).</p>
  ${htmlTabelaEscalonamentoUnificada(lotes)}
  <p class="foot">Estudo apenas — não altera o sistema P38-ERP. Gerado ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Rio_Branco' })}.</p>
</body>
</html>`;
}

async function renderPdfFromHtml(html, outPath, opts = {}) {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load', timeout: 30_000 });
    await page.emulateMedia({ media: 'print' });
    const spaciousFonts = Boolean(opts.spaciousFonts);
    await page.evaluate(async (spacious) => {
      const stack = 'Barlow, sans-serif';
      try {
        const pt = spacious ? 11.5 : 9;
        await document.fonts.load(`400 ${pt}pt ${stack}`);
        await document.fonts.load(`700 ${spacious ? 12.5 : 9}pt ${stack}`);
      } catch {
        /* fallback */
      }
      await (document.fonts?.ready ?? Promise.resolve());
    }, spaciousFonts);
    const compactOnePage = Boolean(opts.compactOnePage);
    const margin = compactOnePage
      ? { top: '5mm', bottom: '5mm', left: '5mm', right: '5mm' }
      : spaciousFonts
        ? { top: '10mm', bottom: '10mm', left: '8mm', right: '8mm' }
        : { top: '8mm', bottom: '8mm', left: '6mm', right: '6mm' };
  const scale = compactOnePage ? 0.88 : 1;
    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: false,
      scale,
      margin,
      tagged: false,
    });
  } finally {
    await browser.close();
  }
  return outPath;
}

function roundMoney(v) {
  return Math.round(v * 100) / 100;
}

/** Quantidade aproximada na unidade de vitrine dominante do grupo (vendas do período). */
function formatarEstimativaQuantidade(grupoNome, compraRs, stats) {
  if (!compraRs || compraRs <= 0) return { texto: '—' };
  let precoMedio = stats?.precoMedio;
  let unidade = stats?.unidade || 'UN';

  if (grupoNome === 'Cimento Portland') {
    precoMedio = roundMoney(LOTE_CIMENTO_RS / LOTE_CIMENTO_SACOS);
    unidade = 'SC';
  }

  if (!precoMedio || precoMedio <= 0) {
    return { texto: '—' };
  }

  let qtd = compraRs / precoMedio;
  const unidadesInteiras = new Set(['CX', 'SC', 'UN', 'PC', 'FD', 'RL']);
  if (unidadesInteiras.has(unidade)) {
    qtd = Math.ceil(qtd);
  } else {
    qtd = Math.round(qtd * 10) / 10;
  }

  const qtdStr = Number.isInteger(qtd)
    ? qtd.toLocaleString('pt-BR')
    : qtd.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const unLabel = labelUnidadeHumana(unidade);
  return { texto: `≈ ${qtdStr} ${unLabel}` };
}

function somaLotesRows(rows, field) {
  let s = 0;
  for (const r of rows) {
    for (const v of r[field] ?? []) s += v;
  }
  return roundMoney(s);
}

/**
 * Alocação &lt; tamanho do lote → um único lote com o valor total.
 * Acima disso → lotes de ~tamanho fixo + resto no último.
 */
function dividirLotesAlocacao(aloc, modo) {
  const alocR = roundMoney(aloc);
  if (alocR <= 0) return [];
  const tam =
    modo === 'cimento' ? LOTE_CIMENTO_RS : modo === 'forro' ? LOTE_PADRAO_RS : LOTE_PADRAO_RS;
  if (modo === 'forro' || alocR < tam - 1e-9) {
    return [alocR];
  }
  const nFull = Math.floor(alocR / tam);
  const rest = roundMoney(alocR - nFull * tam);
  const lotes = Array.from({ length: nFull }, () => tam);
  if (rest > 0.004) lotes.push(rest);
  return lotes.map(roundMoney);
}

function modoLoteGrupo(nomeGrupo) {
  if (nomeGrupo === 'Cimento Portland') return 'cimento';
  if (nomeGrupo === GRUPO_FORRO_PVC) return 'forro';
  return 'padrao';
}

/** Soma dos lotes deve bater o teto do cenário; ajusta o último lote do último grupo. */
function validarEFecharTotaisLotes(rows, field, alvoRs) {
  const soma = somaLotesRows(rows, field);
  const diff = roundMoney(alvoRs - soma);
  if (Math.abs(diff) <= 0.004) return { soma, alvo: alvoRs, ajuste: 0 };
  if (Math.abs(diff) > TOLERANCIA_LOTE_RS) {
    console.warn(
      `[lotes] ${field}: soma R$ ${brl(soma)} vs alvo R$ ${brl(alvoRs)} (dif R$ ${brl(diff)}); ajustando último lote.`,
    );
  }
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const arr = rows[i][field];
    if (arr?.length) {
      arr[arr.length - 1] = roundMoney(arr[arr.length - 1] + diff);
      break;
    }
  }
  const somaFinal = somaLotesRows(rows, field);
  return { soma: somaFinal, alvo: alvoRs, ajuste: diff };
}

function sincronizarMetaLotes(r) {
  r.comprasCons = r.lotesCons?.length ?? 0;
  r.comprasAgr = r.lotesAgr?.length ?? 0;
  r.valorPedidoCons = somaLotesRows([r], 'lotesCons');
  r.valorPedidoAgr = somaLotesRows([r], 'lotesAgr');
  const isCimento = r.grupo === 'Cimento Portland';
  r.sacosCons = isCimento ? r.comprasCons * LOTE_CIMENTO_SACOS : null;
  r.sacosAgr = isCimento ? r.comprasAgr * LOTE_CIMENTO_SACOS : null;
}

function comprasPorLote(linhas) {
  const rows = linhas.map((row) => {
    const pctAloc = row.pctAloc ?? row.pct;
    const cons = roundMoney((pctAloc / 100) * CONSERVADOR);
    const agr = roundMoney((pctAloc / 100) * AGRESSIVO);
    const isCimento = row.nome === 'Cimento Portland';
    const modo = modoLoteGrupo(row.nome);
    const loteLabel = isCimento
      ? `${LOTE_CIMENTO_SACOS} sacos / R$ ${brl(LOTE_CIMENTO_RS)}`
      : `R$ ${brl(LOTE_PADRAO_RS)} (lote único se alocação &lt; teto)`;

    const rec = {
      grupo: row.nome,
      pct: pctAloc,
      section: row.section ?? 'main',
      alocCons: cons,
      alocAgr: agr,
      lote: loteLabel,
      lotesCons: dividirLotesAlocacao(cons, modo),
      lotesAgr: dividirLotesAlocacao(agr, modo),
    };
    sincronizarMetaLotes(rec);
    return rec;
  });

  const chkCons = validarEFecharTotaisLotes(rows, 'lotesCons', CONSERVADOR);
  const chkAgr = validarEFecharTotaisLotes(rows, 'lotesAgr', AGRESSIVO);
  rows.forEach(sincronizarMetaLotes);
  if (Math.abs(chkCons.soma - CONSERVADOR) > 0.01 || Math.abs(chkAgr.soma - AGRESSIVO) > 0.01) {
    console.warn('[lotes] Totais após ajuste ainda divergentes do cenário.');
  }
  return rows;
}

function fmtComprasCell(n) {
  return n == null ? '—' : String(n);
}

/** Rodada 1 = 1 lote de cada grupo (A–Z); depois só quem ainda tem lote; piso por último. */
function montarEscalonamentoRodadas(lotes, cenario) {
  const field = cenario === 'cons' ? 'lotesCons' : 'lotesAgr';
  const fila = [];
  for (const r of lotes) {
    const valores = (r[field] ?? []).map((v) => `R$ ${brl(v)}`);
    if (!valores.length) continue;
    fila.push({
      label: r.grupo,
      isPiso: r.grupo === GRUPO_PISO,
      restantes: [...valores],
    });
  }

  const piso = fila.find((f) => f.isPiso);
  const outros = fila.filter((f) => !f.isPiso);
  const rodadas = [];
  let numRodada = 1;

  for (;;) {
    const ativos = outros
      .filter((g) => g.restantes.length > 0)
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base' }));
    if (ativos.length === 0) break;
    const entradas = ativos.map((g) => ({
      grupo: g.label,
      valor: g.restantes.shift(),
    })).filter((e) => e.valor);
    rodadas.push({ numRodada, entradas });
    numRodada += 1;
  }

  if (piso) {
    while (piso.restantes.length > 0) {
      rodadas.push({
        numRodada,
        entradas: [{ grupo: piso.label, valor: piso.restantes.shift() }],
      });
      numRodada += 1;
    }
  }

  return rodadas;
}

function mesclarRodadasCenarios(rodadasCons, rodadasAgr) {
  const maxRound = Math.max(
    rodadasCons.at(-1)?.numRodada ?? 0,
    rodadasAgr.at(-1)?.numRodada ?? 0,
  );
  const linhas = [];
  for (let r = 1; r <= maxRound; r += 1) {
    const entCons = rodadasCons.find((x) => x.numRodada === r)?.entradas ?? [];
    const entAgr = rodadasAgr.find((x) => x.numRodada === r)?.entradas ?? [];
    const grupos = [
      ...new Set([...entCons.map((e) => e.grupo), ...entAgr.map((e) => e.grupo)]),
    ].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
    const mapCons = Object.fromEntries(entCons.map((e) => [e.grupo, e.valor]));
    const mapAgr = Object.fromEntries(entAgr.map((e) => [e.grupo, e.valor]));
    grupos.forEach((grupo, idx) => {
      linhas.push({
        numRodada: r,
        rodadaRowspan: idx === 0 ? grupos.length : 0,
        grupo,
        valCons: mapCons[grupo] ?? null,
        valAgr: mapAgr[grupo] ?? null,
      });
    });
  }
  return linhas;
}

function celulaValorLote(v) {
  return v == null ? '—' : v;
}

function htmlTabelaEscalonamentoUnificada(lotes) {
  const rCons = montarEscalonamentoRodadas(lotes, 'cons');
  const rAgr = CENARIO_UNICO ? null : montarEscalonamentoRodadas(lotes, 'agr');
  const linhas = CENARIO_UNICO
    ? mesclarRodadasCenarios(rCons, rCons).map((row) => ({ ...row, valAgr: null }))
    : mesclarRodadasCenarios(rCons, rAgr);
  if (!linhas.length) {
    return '<p class="note">Sem compras previstas para escalonamento.</p>';
  }
  const body = linhas.map((row) => {
    const rodadaCell =
      row.rodadaRowspan > 0
        ? `<td class="num" rowspan="${row.rodadaRowspan}"><strong>${row.numRodada}</strong></td>`
        : '';
    const valCol = CENARIO_UNICO
      ? `<td class="num val-rs">${celulaValorLote(row.valCons)}</td>`
      : `<td class="num val-rs">${celulaValorLote(row.valCons)}</td><td class="num val-rs">${celulaValorLote(row.valAgr)}</td>`;
    return `<tr class="escala-row">${rodadaCell}<td>${esc(row.grupo)}</td>${valCol}</tr>`;
  });
  const headVal = CENARIO_UNICO
    ? `<th>Lote (R$ ${brl(TETO_COMPRA_RS)} mercadoria)</th>`
    : `<th>Cenário A (R$ ${brl(CONSERVADOR)})</th><th>Cenário B (R$ ${brl(AGRESSIVO)})</th>`;
  const cols = CENARIO_UNICO
    ? `<col class="c-r" /><col class="c-g" /><col class="c-92" />`
    : `<col class="c-r" /><col class="c-g" /><col class="c-92" /><col class="c-120" />`;
  return `
  <table class="study-table escalonamento-table">
    <colgroup>${cols}</colgroup>
    <thead><tr>
      <th>Rodada</th><th>Grupo</th>${headVal}
    </tr></thead>
    <tbody>${body.join('\n')}</tbody>
  </table>`;
}

function linhasParaEstudo(categorias) {
  return prepararLinhasAlocacao(consolidarParaTabela(categorias));
}

async function main() {
  if (process.argv.includes('--lotes-compras')) {
    const { categorias } = await loadDadosVendas();
    const prep = linhasParaEstudo(categorias);
    const out = comprasPorLote(prep.ordered);
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  const onlyLotes = process.argv.includes('--lotes-pdf');
  const onlyEscalonamento = process.argv.includes('--escalonamento-pdf');
  const onlyDistrib = process.argv.includes('--distrib-pdf');

  console.log('[pdf] Carregando vendas Supabase…');
  const { categorias, statsPorGrupo } = await loadDadosVendas();
  console.log(`[pdf] ${categorias.length} categorias`);

  const prep = linhasParaEstudo(categorias);
  const linhasCons = prep.ordered;
  const needLotes = onlyLotes || onlyEscalonamento;
  const lotes = needLotes ? comprasPorLote(linhasCons) : [];

  async function writeLotesPdf() {
    const htmlLotes = buildHtmlLotes(lotes, prep);
    writeFileSync(path.join(OUT_DIR, '_tmp-estudo-lotes-compras.html'), htmlLotes, 'utf8');
    await renderPdfFromHtml(htmlLotes, OUT_PDF_LOTES, { spaciousFonts: true });
    console.log(`[pdf] Lotes: ${OUT_PDF_LOTES} (${lotes.length} grupos)`);
  }

  async function writeEscalonamentoPdf() {
    const htmlEsc = buildHtmlEscalonamento(lotes, prep);
    writeFileSync(path.join(OUT_DIR, '_tmp-estudo-escalonamento-compras.html'), htmlEsc, 'utf8');
    await renderPdfFromHtml(htmlEsc, OUT_PDF_ESCALONAMENTO, { compactOnePage: true });
    console.log(`[pdf] Escalonamento: ${OUT_PDF_ESCALONAMENTO}`);
    try {
      const { execFileSync } = await import('node:child_process');
      const info = execFileSync('pdfinfo', [OUT_PDF_ESCALONAMENTO], { encoding: 'utf8' });
      const m = info.match(/Pages:\s+(\d+)/);
      if (m && Number(m[1]) > 1) {
        console.warn(`[pdf] AVISO: escalonamento tem ${m[1]} página(s); esperado 1.`);
      }
    } catch {
      /* pdfinfo opcional */
    }
  }

  if (onlyLotes) await writeLotesPdf();
  if (onlyEscalonamento) await writeEscalonamentoPdf();
  if (onlyLotes && !onlyEscalonamento && !onlyDistrib) return;
  if (onlyEscalonamento && !onlyLotes && !onlyDistrib) return;
  if (onlyLotes && onlyEscalonamento && !onlyDistrib) return;

  const runDistrib = onlyDistrib || (!onlyLotes && !onlyEscalonamento);
  if (runDistrib) {
    console.log(`[pdf] ${linhasCons.length} grupos + total = ${linhasCons.length + 1} linhas na tabela`);
    const html = buildHtml(categorias, statsPorGrupo);
    const htmlPath = path.join(OUT_DIR, '_tmp-estudo-distribuicao-compras.html');
    writeFileSync(htmlPath, html, 'utf8');
    await renderPdfFromHtml(html, OUT_PDF);
    console.log(`[pdf] Distribuição: ${OUT_PDF}`);
  }

  if (onlyDistrib) return;
  if (onlyLotes || onlyEscalonamento) return;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});