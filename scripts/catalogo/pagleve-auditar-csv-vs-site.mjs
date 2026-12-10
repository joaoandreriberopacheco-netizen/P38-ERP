#!/usr/bin/env node
/**
 * Audita CSV PagLeve vs site oficial (Formigres API) e opcionalmente corrige CSV.
 *
 * npm run catalogo:auditar-pagleve-csv-site
 * PAGLEVE_APLICAR=1 npm run catalogo:auditar-pagleve-csv-site
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  extractImagensFromDetalhe,
  findBestMatch,
  parseDesc,
  stripAccents,
  FORMIGRES_BASE,
} from '../lib/formigresCatalog.mjs';
import {
  formigresIdFromUrl,
  formigresSiteHintsFromDetalhe,
  loadFormigresDetalhe,
} from '../lib/formigresSiteClassificacao.mjs';
import { imagensJsonFromUrls, parseCsvFile, writeCsvFile } from '../lib/pagleveCsvIO.mjs';

const ROOT = process.cwd();
const CSV_PATH =
  process.env.PAGLEVE_CSV || path.join(ROOT, 'files', 'pagleve', 'pagleve-catalogo-ativo.csv');
const APPLY = process.env.PAGLEVE_APLICAR === '1' || process.argv.includes('--apply');
const OUT_DIR = path.join(ROOT, 'files', 'pagleve');
const STAMP = new Date().toISOString().slice(0, 10);

const MIRROR_CSVS = [
  CSV_PATH,
  path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv'),
  path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv'),
].filter((p, i, a) => a.indexOf(p) === i);

function normImg(u = '') {
  return String(u || '').replace(/^https?:\/\/[^/]+/i, '').toLowerCase().replace(/^\//, '');
}

function buildDescricaoNoSite(prod, formato) {
  const hints = formigresSiteHintsFromDetalhe(prod);
  if (!hints) return '';
  const fmt = String(formato || '').toLowerCase();
  const linha = hints.tipo === 'RETIFICADO' ? 'RETIFICADO' : hints.tipo === 'BOLD' ? 'BOLD' : '';
  return [hints.titulo_site, fmt, linha, hints.textura_site].filter(Boolean).join(' · ');
}

function tituloOverlap(erpDesc, tituloApi) {
  const erp = stripAccents(erpDesc).toUpperCase().replace(/[^A-Z0-9]+/g, ' ');
  const tit = stripAccents(tituloApi).toUpperCase().replace(/[^A-Z0-9]+/g, ' ');
  const words = erp.split(' ').filter((w) => w.length >= 4 && !/^(PISO|PEI|JUNTA|FORMIGRES)$/.test(w));
  if (!words.length) return 1;
  let hits = 0;
  for (const w of words.slice(0, 4)) {
    if (tit.includes(w)) hits++;
  }
  return hits / Math.min(words.length, 4);
}

function isFormatoToken(s = '') {
  return /^\d{1,3}\s*[xX]\s*\d{1,3}/.test(String(s).trim());
}

function isAcabamentoToken(s = '') {
  const u = String(s).toUpperCase();
  if (!u || isFormatoToken(s)) return false;
  return /MATE|POLID|BRILH|GRANILH|ACETINAD|ADERENT|GOTEJAD|VIVENCE|SEMIDERRAP|SAFE/i.test(u);
}

function parseTipoAcabFromSubtitle(descricaoNoSite = '') {
  const parts = String(descricaoNoSite).split('·').map((p) => p.trim());
  const upper = String(descricaoNoSite).toUpperCase();
  let tipo = '';
  if (/\bRETIFICAD/.test(upper)) tipo = 'RETIFICADO';
  else if (/\bBOLD/.test(upper)) tipo = 'BOLD';
  const acabPart =
    [...parts].reverse().find((p) => isAcabamentoToken(p))
    || (parts.length ? parts[parts.length - 1] : '');
  return { tipo, acabamento: String(acabPart).toUpperCase() };
}

async function auditarRow(row) {
  const codigo = String(row.codigo || '').trim();
  const descricaoErp = row.descricao_erp || row.modelo || '';
  const grupo = row.fabricante_grupo || '';
  const url = row.evidencia_url || '';
  const issues = [];

  if (grupo !== 'Grupo Formigres' && !url.includes('formigres.com.br/produto/')) {
    return { codigo, skip: 'fora_formigres', issues };
  }

  if (/grupo rocha/i.test(grupo) && url.includes('formigres.com.br/produto/')) {
    issues.push({ tipo: 'rocha_com_url_formigres', url });
    return { codigo, descricaoErp, issues, fix: null };
  }

  const idCsv = formigresIdFromUrl(url);
  if (!idCsv) {
    issues.push({ tipo: 'sem_url_produto', detalhe: url || 'vazio' });
    const best = await findBestMatch(descricaoErp, { minScore: 75 });
    if (best.match) {
      issues.push({
        tipo: 'match_sugerido_sem_url',
        id: best.match.id,
        titulo: best.match.titulo,
        score: best.score,
      });
    }
    let fix = null;
    if (APPLY && best.match) {
      const prod = await loadFormigresDetalhe(best.match.id);
      const imgs = extractImagensFromDetalhe(prod).map((i) => i.url).filter(Boolean);
      fix = {
        evidencia_url: `${FORMIGRES_BASE}/produto/${best.match.id}`,
        descricao_no_site: buildDescricaoNoSite(prod, row.formato),
        imagem_url: imgs[0] || '',
        imagens_json: imagensJsonFromUrls(imgs),
        marca_no_site: prod?.marca_nome || row.marca_no_site,
        status: 'confirmado_site',
        match_metodo: `auditoria_novo:${best.match.id}`,
        match_score: String(Math.round(best.score)),
        observacao: [row.observacao, `auditoria_site:${STAMP}`].filter(Boolean).join('; '),
      };
    }
    return { codigo, descricaoErp, issues, fix };
  }

  const prodCsv = await loadFormigresDetalhe(idCsv);
  const hintsCsv = formigresSiteHintsFromDetalhe(prodCsv);
  const best = await findBestMatch(descricaoErp, { minScore: 0 });
  const overlapTitulo = tituloOverlap(descricaoErp, prodCsv?.titulo || '');
  const scoreCsv = Number(row.match_score || 0) || overlapTitulo * 100;

  if (prodCsv && overlapTitulo < 0.34) {
    issues.push({
      tipo: 'titulo_nao_casa_erp',
      titulo_api: prodCsv.titulo,
      overlap: overlapTitulo,
    });
  }

  const parsedErp = parseDesc(descricaoErp);
  if (
    hintsCsv?.acabamento
    && parsedErp.acab_excel
    && parsedErp.acab_excel === 'polido'
    && /MATE/.test(hintsCsv.acabamento)
    && best.match
    && String(best.match.id) !== String(idCsv)
  ) {
    issues.push({
      tipo: 'acabamento_erp_polido_site_mate',
      id_sugerido: best.match.id,
      titulo_sugerido: best.match.titulo,
    });
  }

  if (best.match && String(best.match.id) !== String(idCsv)) {
    const overlapCsv = tituloOverlap(descricaoErp, prodCsv?.titulo || '');
    const overlapBest = tituloOverlap(descricaoErp, best.match.titulo || '');
    if (best.score >= scoreCsv + 12 || (overlapBest - overlapCsv >= 0.35 && best.score >= 70)) {
      issues.push({
        tipo: 'produto_id_divergente',
        id_csv: idCsv,
        titulo_csv: prodCsv?.titulo,
        id_sugerido: best.match.id,
        titulo_sugerido: best.match.titulo,
        score_sugerido: best.score,
        score_csv: scoreCsv,
      });
    }
  }

  const esperadoSub = buildDescricaoNoSite(prodCsv, row.formato);
  const subCsv = String(row.descricao_no_site || '').trim();
  if (esperadoSub && subCsv && stripAccents(esperadoSub).toUpperCase() !== stripAccents(subCsv).toUpperCase()) {
    const subParse = parseTipoAcabFromSubtitle(subCsv);
    if (hintsCsv) {
      if (hintsCsv.tipo && subParse.tipo && hintsCsv.tipo !== subParse.tipo) {
        issues.push({ tipo: 'linha_subtitulo', csv: subParse.tipo, site: hintsCsv.tipo });
      }
      if (
        hintsCsv.acabamento
        && isAcabamentoToken(subParse.acabamento)
        && !subParse.acabamento.includes(hintsCsv.acabamento.slice(0, 4))
      ) {
        issues.push({ tipo: 'textura_subtitulo', csv: subParse.acabamento, site: hintsCsv.acabamento });
      } else if (hintsCsv.acabamento && !isAcabamentoToken(subParse.acabamento)) {
        issues.push({ tipo: 'subtitulo_sem_textura', csv: subCsv, esperado: esperadoSub });
      }
    }
    if (tituloOverlap(descricaoErp, subCsv.split('·')[0]) < 0.25 && tituloOverlap(descricaoErp, prodCsv?.titulo) >= 0.5) {
      issues.push({ tipo: 'subtitulo_desatualizado', csv: subCsv, esperado: esperadoSub });
    }
  }

  const imagensApi = extractImagensFromDetalhe(prodCsv).map((i) => i.url).filter(Boolean);
  const principalApi = imagensApi[0] || (prodCsv?.imagem_url ? `${FORMIGRES_BASE}${prodCsv.imagem_url}` : '');
  const imgCsv = row.imagem_url || '';
  if (principalApi && imgCsv && normImg(principalApi) !== normImg(imgCsv)) {
    issues.push({ tipo: 'imagem_divergente', csv: imgCsv, site: principalApi });
  }

  let fix = null;
  if (APPLY && issues.length) {
    const idDiv = issues.find((i) =>
      i.tipo === 'produto_id_divergente' || i.tipo === 'acabamento_erp_polido_site_mate',
    );
    const bestOverlap = tituloOverlap(descricaoErp, best.match?.titulo || '');
    let useId = idCsv;
    if (idDiv?.id_sugerido) useId = String(idDiv.id_sugerido);
    else if (idDiv?.tipo === 'acabamento_erp_polido_site_mate' && idDiv.id_sugerido) {
      useId = String(idDiv.id_sugerido);
    }
    else if (
      issues.some((i) => i.tipo === 'titulo_nao_casa_erp')
      && best.match
      && bestOverlap >= 0.45
      && bestOverlap > overlapTitulo + 0.15
      && best.score >= 70
    ) {
      useId = String(best.match.id);
    }
    if (
      issues.some((i) => i.tipo === 'titulo_nao_casa_erp')
      && overlapTitulo < 0.2
      && !best.match
    ) {
      fix = {
        evidencia_url: '',
        imagem_url: '',
        imagens_json: '',
        status: 'pendente_site',
        match_metodo: 'auditoria_url_invalida',
        observacao: [row.observacao, `auditoria_site:url_removida:${STAMP}`].filter(Boolean).join('; '),
      };
    }
    if (!fix) {
    const prod = useId === idCsv ? prodCsv : await loadFormigresDetalhe(useId);
    const imgs = extractImagensFromDetalhe(prod).map((i) => i.url).filter(Boolean);
    fix = {
      evidencia_url: `${FORMIGRES_BASE}/produto/${useId}`,
      descricao_no_site: buildDescricaoNoSite(prod, row.formato),
      imagem_url: imgs[0] || row.imagem_url,
      imagens_json: imagensJsonFromUrls(imgs),
      marca_no_site: prod?.marca_nome || row.marca_no_site,
      match_metodo: useId !== idCsv ? `auditoria_match:${useId}` : 'auditoria_sync_site',
      match_score: String(Math.round(best.score || scoreCsv)),
      observacao: [row.observacao, `auditoria_site:${STAMP}`].filter(Boolean).join('; '),
    };
    }
  } else if (APPLY && esperadoSub && subCsv !== esperadoSub) {
    fix = {
      descricao_no_site: esperadoSub,
      observacao: [row.observacao, `auditoria_subtitulo:${STAMP}`].filter(Boolean).join('; '),
    };
  }

  return {
    codigo,
    descricaoErp,
    id_csv: idCsv,
    titulo_api: prodCsv?.titulo,
    issues,
    fix,
  };
}

function applyFixesToCsv(filePath, fixByCodigo) {
  if (!fs.existsSync(filePath)) return 0;
  const { headers, rows } = parseCsvFile(filePath);
  let n = 0;
  for (const row of rows) {
    const fix = fixByCodigo.get(String(row.codigo || '').trim());
    if (!fix) continue;
    Object.assign(row, fix);
    n++;
  }
  if (n) writeCsvFile(filePath, headers, rows);
  return n;
}

async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error('CSV não encontrado:', CSV_PATH);
    process.exit(1);
  }
  const { rows } = parseCsvFile(CSV_PATH);
  const resultados = [];
  for (const row of rows) {
    resultados.push(await auditarRow(row));
    await new Promise((r) => setTimeout(r, 80));
  }

  const comIssues = resultados.filter((r) => r.issues?.length);
  const fixByCodigo = new Map();
  for (const r of resultados) {
    if (r.fix) fixByCodigo.set(r.codigo, r.fix);
  }

  let applied = 0;
  if (APPLY && fixByCodigo.size) {
    for (const p of MIRROR_CSVS) {
      applied += applyFixesToCsv(p, fixByCodigo);
    }
  }

  const outPath = path.join(OUT_DIR, `pagleve-auditoria-csv-site-${STAMP}.json`);
  const payload = {
    geradoEm: new Date().toISOString(),
    csv: CSV_PATH,
    aplicar: APPLY,
    total: resultados.length,
    comProblemas: comIssues.length,
    correcoesPreparadas: fixByCodigo.size,
    linhasAplicadasCsv: applied,
    resumo: {
      porTipo: comIssues.reduce((acc, r) => {
        for (const i of r.issues) {
          acc[i.tipo] = (acc[i.tipo] || 0) + 1;
        }
        return acc;
      }, {}),
    },
    itens: comIssues,
  };
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);

  console.log(
    JSON.stringify(
      {
        ok: true,
        comProblemas: comIssues.length,
        correcoes: fixByCodigo.size,
        aplicar: APPLY,
        aplicadasLinhas: applied,
        json: outPath,
        amostra: comIssues.slice(0, 8).map((r) => ({
          codigo: r.codigo,
          issues: r.issues.map((i) => i.tipo),
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});