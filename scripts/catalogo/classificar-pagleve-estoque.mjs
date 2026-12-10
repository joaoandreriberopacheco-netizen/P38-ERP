#!/usr/bin/env node
/**
 * Classifica estoque PagLeve (CSV raio-x) → JSON no formato do catálogo Tintão.
 * npm run catalogo:classificar-pagleve
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pickRochaImagesFromHtml, resolveRochaTexturaCatalogo } from '../lib/rochaPortalPagina.mjs';
import { enrichRowFormigresSite } from '../lib/formigresSiteClassificacao.mjs';
import { classificarFormigres, resumirClassificacoes } from '../lib/formigresClassificar.mjs';
import {
  extrairClassificacaoPei,
  isClasseUsoPei,
  referenciaResistenciaCatalogo,
} from '../lib/paglevePeiResistencia.mjs';
import { modeloComercialCatalogo, raioXProdutoDescricao } from '../lib/raioXProdutoDescricao.mjs';
import { resolveFormatoPagLeve } from '../lib/pagleveFormatoOcr.mjs';
import { loadPrecosSiah, resolvePrecoSiah } from '../lib/paglevePrecosSiah.mjs';
import {
  loadEstoqueCasaIsrael,
  resolveEstoqueCasaIsraelPath,
} from '../lib/pagleveEstoqueCasaIsrael.mjs';
import { parseM2CaixaFromDescricao } from '../lib/pagleveM2Caixa.mjs';

const ROOT = process.cwd();
const IN_CSV =
  process.env.PAGLEVE_CSV ||
  (fs.existsSync(path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv'))
    ? path.join(ROOT, 'files', 'pagleve', 'pagleve-base-cruzada.csv')
    : path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv'));
const OUT_DIR = path.join(ROOT, 'files', 'pagleve', 'classificacao');
const RAIO_X_VERIFICADO_CSV = path.join(ROOT, 'files', 'pagleve', 'raio-x-pagleve-site-verificado.csv');

/** Base cruzada muitas vezes não replica imagens do portal Rocha — usa raio-x verificado. */
function loadRaioXImagemOverlay() {
  if (!fs.existsSync(RAIO_X_VERIFICADO_CSV)) return new Map();
  const byCodigo = new Map();
  for (const r of loadCsv(RAIO_X_VERIFICADO_CSV)) {
    const codigo = String(r.codigo || '').trim();
    if (!codigo) continue;
    byCodigo.set(codigo, {
      imagem_url: String(r.imagem_url || '').trim(),
      imagens_json: String(r.imagens_json || '').trim(),
      evidencia_url: String(r.evidencia_url || '').trim(),
    });
  }
  return byCodigo;
}

function normProdutoUrl(u) {
  return String(u || '').trim().replace(/\/$/, '').toLowerCase();
}

const rochaPortalHtmlCache = new Map();

function curlRochaPortal(url) {
  try {
    return execSync(`curl -sL --max-time 22 -A P38 ${JSON.stringify(url)}`, {
      encoding: 'utf8',
      maxBuffer: 6 * 1024 * 1024,
    });
  } catch {
    return '';
  }
}

function rochaPortalHtmlForRow(row) {
  const url = String(row.evidencia_url || '').trim().split('?')[0];
  if (!url.includes('portalgruporocha.com.br/produtos/')) return { html: '', slug: '', url: '' };
  const slug = url.match(/\/produtos\/([^/?#]+)/i)?.[1]?.toLowerCase() || '';
  if (!slug) return { html: '', slug: '', url };
  let html = rochaPortalHtmlCache.get(slug);
  if (html === undefined) {
    html = curlRochaPortal(row.evidencia_url || url);
    rochaPortalHtmlCache.set(slug, html);
  }
  return { html, slug, url };
}

/** Portal Rocha: imagens + textura (tipologia) alinhada ao formato/descrição ERP. */
function fillRochaPortalData(row, descricaoErp = '') {
  const { html, slug } = rochaPortalHtmlForRow(row);
  if (!html) return row;
  const next = { ...row };
  if (!String(next.imagem_url || '').trim()) {
    const picks = pickRochaImagesFromHtml(html, slug);
    if (picks.length) {
      next.imagem_url = picks[0];
      next.imagens_json = JSON.stringify(picks.slice(0, 8));
    }
  }
  const textura = resolveRochaTexturaCatalogo(html, {
    descricaoErp: descricaoErp || row.descricao_erp,
    formato: row.formato,
  });
  if (textura.label) {
    next.textura_site = textura.label;
    next.site_acabamento_label = textura.label;
    next.tipo_borda_site = 'retificada';
    if (textura.fonte) {
      next.observacao = [row.observacao, `textura_site:${textura.fonte}`].filter(Boolean).join('; ');
    }
  }
  return next;
}

function overlayImagensRaioX(row, imagemOverlay) {
  if (!imagemOverlay) return row;
  const next = { ...row };
  const baseUrl = normProdutoUrl(next.evidencia_url);
  const overlayUrl = normProdutoUrl(imagemOverlay.evidencia_url);
  if (baseUrl && overlayUrl && baseUrl !== overlayUrl) {
    return next;
  }
  const baseImg = String(next.imagem_url || '').trim();
  const overlayImg = String(imagemOverlay.imagem_url || '').trim();
  const baseGal = String(next.imagens_json || '').trim();
  const overlayGal = String(imagemOverlay.imagens_json || '').trim();
  const baseCount = parseImagensJson(baseGal, baseImg).length;
  const overlayCount = parseImagensJson(overlayGal, overlayImg).length;
  if (!baseImg && overlayImg) next.imagem_url = overlayImg;
  if (overlayCount > baseCount && overlayGal) next.imagens_json = overlayGal;
  else if (!baseGal && overlayGal) next.imagens_json = overlayGal;
  return next;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (c === ',' && !q) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function loadCsv(filePath) {
  const text = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const lines = text.trim().split('\n');
  const headers = parseCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = parseCsvLine(lines[i]);
    const o = {};
    headers.forEach((h, j) => {
      o[h] = cols[j] ?? '';
    });
    rows.push(o);
  }
  return rows;
}

function parseTipoAcabFromSite(descricaoNoSite) {
  const raw = String(descricaoNoSite || '');
  const upper = raw.toUpperCase();
  if (/\bMRE\b/.test(upper) || /MAIOR\s+RESIST/.test(upper) || /ESCORREGAMENTO/.test(upper)) {
    const partsEarly = raw.split('·').map((p) => p.trim()).filter(Boolean);
    const tipoPart = partsEarly.find((p) => /bold|retificad/i.test(p)) || '';
    let tipo = '';
    if (/bold/i.test(tipoPart)) tipo = 'BOLD';
    else if (/retificad/i.test(tipoPart)) tipo = 'RETIFICADO';
    return { tipo, acabamento: 'MRE' };
  }
  if (/RT\s*POLIDO|\bPOLIDO\b|\bPOLIDA\b/.test(upper)) {
    return { tipo: '', acabamento: 'POLIDO' };
  }
  const parts = raw.split('·').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return { tipo: '', acabamento: '' };
  for (const p of parts) {
    if (/RT\s*POLIDO|\bPOLIDO\b|\bPOLIDA\b/i.test(p)) {
      return { tipo: '', acabamento: 'POLIDO' };
    }
  }
  const tipoPart = parts.find((p) => /bold|retificad/i.test(p)) || '';
  let acabPart = parts[parts.length - 1] || '';
  if (/^\d{1,3}x\d{1,3}$/i.test(String(acabPart).replace(/×/g, 'x'))) {
    acabPart = parts.length > 2 ? parts[parts.length - 2] : '';
  }
  let tipo = '';
  if (/bold/i.test(tipoPart)) tipo = 'BOLD';
  else if (/retificad/i.test(tipoPart)) tipo = 'RETIFICADO';
  const acab = acabPart.toUpperCase().replace(/\s+/g, ' ').trim();
  if (!acab || /^\d{1,3}X\d{1,3}$/.test(acab)) return { tipo, acabamento: '' };
  if (isClasseUsoPei(acab)) return { tipo, acabamento: '' };
  return { tipo, acabamento: acab };
}

function inferAcabamentoFromDescricaoErp(descErp, classif) {
  const u = String(descErp || '').toUpperCase();
  if (/RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(u) && classif.linha === 'polida') return 'Polido';
  if (/\bMRE\b/.test(u)) return 'MRE';
  if (/GRANILHAD/.test(u)) return 'Granilhado';
  if (/GOTEJAD/.test(u)) return 'Gotejado';
  if (/ACETINAD/.test(u)) return 'Acetinado';
  if (/\bMATE\b/.test(u)) return 'Mate';
  if (/BRILH/.test(u)) return 'Brilhante';
  if (/ESMALT/.test(u)) return 'Esmaltado';
  if (classif.subtipo === 'antiderrapante') return 'Antiderrapante';
  if (classif.subtipo === 'semiderrapante') return 'Semiderrapante';
  if (classif.variante_lisa === 'mate') return 'Mate';
  if (classif.variante_lisa === 'brilhante') return 'Brilhante';
  return '';
}

function inferAcabamentoLabel(descErp, descSite, classif, row = {}) {
  const hasPeiUso = Boolean(extrairClassificacaoPei(descErp) || extrairClassificacaoPei(row.site_classificacao_pei || ''));
  const siteAcabExtra = String(row.site_acabamento_label || '').trim();
  if (siteAcabExtra && !/^(bold|ret|retificado)$/i.test(siteAcabExtra) && !isClasseUsoPei(siteAcabExtra)) {
    return siteAcabExtra;
  }

  const u = String(descErp || '').toUpperCase();
  const siteUpper = String(descSite || '').toUpperCase();
  if (/RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(u) && classif.linha === 'polida') return 'Polido';
  if (/\bMRE\b/.test(u) || (/\bMRE\b/.test(siteUpper) && !/BRILHANTE\s*$/i.test(String(descSite || '').trim()))) {
    return 'MRE';
  }
  if (/GRANILHAD/.test(u)) return 'Granilhado';
  if (/GOTEJAD/.test(u)) return 'Gotejado';
  if (/ACETINAD/.test(u)) return 'Acetinado';
  if (/\bMATE\b/.test(u)) return 'Mate';
  if (/BRILH/.test(u)) return 'Brilhante';
  if (/ESMALT/.test(u)) return 'Esmaltado';

  const { acabamento: siteAcab } = parseTipoAcabFromSite(descSite);
  if (hasPeiUso) return inferAcabamentoFromDescricaoErp(descErp, classif);
  if (siteAcab && !/CONHEÇA|MODELOS/i.test(siteAcab) && !/^(BOLD|RETIFICADO|RET)$/i.test(siteAcab)) {
    if (/ACETINAD/i.test(siteAcab)) return 'Acetinado';
    if (/^MATE$/i.test(siteAcab)) return 'Mate';
    if (/^MRE$/i.test(siteAcab)) return 'MRE';
    if (/BRILHANTE/i.test(siteAcab) && !/\bMRE\b/i.test(descSite)) return 'Brilhante';
    if (/GRANILHAD/i.test(siteAcab)) return 'Granilhado';
    if (/POLIDO/i.test(siteAcab)) return 'Polido';
    if (/GOTEJAD/i.test(siteAcab)) return 'Gotejado';
    if (isClasseUsoPei(siteAcab)) return inferAcabamentoFromDescricaoErp(descErp, classif);
    return siteAcab.charAt(0) + siteAcab.slice(1).toLowerCase();
  }
  if (/brilhante/i.test(descSite)) return 'Brilhante';
  if (classif.subtipo === 'antiderrapante') return 'Antiderrapante';
  if (classif.subtipo === 'semiderrapante') return 'Semiderrapante';
  if (classif.variante_lisa === 'mate') return 'Mate';
  if (classif.variante_lisa === 'brilhante') return 'Brilhante';
  return inferAcabamentoFromDescricaoErp(descErp, classif);
}

function parseImagensJson(raw, imagemUrl) {
  const out = [];
  const s = String(raw || '').trim();
  if (s) {
    try {
      const arr = JSON.parse(s);
      if (Array.isArray(arr)) {
        for (const url of arr) {
          if (url) out.push({ url: String(url), tipo: 'principal' });
        }
      }
    } catch {
      // Base cruzada (ex. Carmelo Fior): [https://…,https://…] sem aspas — não é JSON válido.
      const inner = s.replace(/^\[|\]$/g, '').trim();
      if (inner) {
        const urls = inner
          .split(/,(?=https?:\/\/)/i)
          .map((u) => u.trim().replace(/^["']|["']$/g, ''))
          .filter((u) => /^https?:\/\//i.test(u));
        for (const url of urls) out.push({ url, tipo: 'principal' });
      }
    }
  }
  if (!out.length && imagemUrl) out.push({ url: imagemUrl, tipo: 'principal' });
  return out;
}

function mapStatus(status, row = {}) {
  if (status === 'confirmado_site' || String(row.evidencia_url || '').trim()) return 'encontrado';
  if (status === 'indicacao_joao' || status === 'pendente') return 'indicacao';
  return 'sem_ficha';
}

function titleCaseModelo(str = '') {
  return String(str || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function nomeModeloPrincipal(row, descricao) {
  return modeloComercialCatalogo(row.codigo, descricao, row.modelo, row.descricao_no_site || '');
}

function linhaCatalogoLabel(classif, siteHints, descErp) {
  if (classif.linha === 'bold') return 'BOLD';
  if (classif.linha === 'retificada' || classif.linha === 'polida') return 'RET';
  const u = String(descErp || '').toUpperCase();
  if (/\bBOLD\b/.test(u)) return 'BOLD';
  if (/\bRT\b|\bRET\b|\bRETIFIC/.test(u)) return 'RET';
  if (siteHints.tipo === 'BOLD') return 'BOLD';
  if (siteHints.tipo === 'RETIFICADO') return 'RET';
  return '';
}

/** Subtítulo: modelo · formato · BOLD|RET · textura (Brilhante, Mate, …). */
function subtituloCatalogoPagLeve(row, descricao, classif, acabLabel, siteHints) {
  const parts = [];
  const nome = nomeModeloPrincipal(row, descricao);
  if (nome) parts.push(nome);
  const fmt = String(row.formato || '').replace(/×/g, 'x').toLowerCase();
  if (fmt) parts.push(fmt);
  const linha = linhaCatalogoLabel(classif, siteHints, descricao);
  if (linha) parts.push(linha);
  const tex = String(acabLabel || '').trim();
  if (tex && !isClasseUsoPei(tex) && tex.toUpperCase() !== linha) parts.push(tex);
  return parts.join(' · ');
}

/** Ajusta rótulo retificada quando a textura veio do portal/ERP (acetinado, granilhado…). */
function aplicarTexturaSiteNoRotulo(classifPl, acabLabel) {
  const tex = String(acabLabel || '').trim();
  if (!tex) return classifPl;
  const low = tex.toLowerCase();

  if (classifPl.linha === 'bold' && (classifPl.rotulo === 'Bold — ?' || classifPl.subtipo == null)) {
    if (/granilh/.test(low)) {
      return { ...classifPl, subtipo: 'antiderrapante', variante_lisa: null, rotulo: 'Bold — antiderrapante' };
    }
    if (/aderent|protetiv/.test(low)) {
      return { ...classifPl, subtipo: 'antiderrapante', variante_lisa: null, rotulo: 'Bold — antiderrapante' };
    }
    if (/\bmate\b/.test(low) || /acetinad/.test(low)) {
      return { ...classifPl, subtipo: 'lisa', variante_lisa: 'mate', rotulo: 'Bold — lisa' };
    }
    if (/brilh/.test(low)) {
      return { ...classifPl, subtipo: 'lisa', variante_lisa: 'brilhante', rotulo: 'Bold — lisa' };
    }
    if (classifPl.rotulo === 'Bold — ?') {
      return { ...classifPl, rotulo: `Bold — ${low}` };
    }
  }

  if (classifPl.linha !== 'retificada' || classifPl.subtipo === 'polida') return classifPl;
  if (/polid/.test(low)) {
    return { ...classifPl, subtipo: 'polida', variante_lisa: null, rotulo: 'Retificada — polido' };
  }
  if (/granilh/.test(low)) {
    return { ...classifPl, subtipo: 'antiderrapante', variante_lisa: null, rotulo: 'Retificada — antiderrapante' };
  }
  if (/\bmate\b/.test(low)) {
    return { ...classifPl, subtipo: 'lisa', variante_lisa: 'mate', rotulo: 'Retificada — lisa mate' };
  }
  if (/acetinad/.test(low)) {
    return { ...classifPl, subtipo: 'lisa', variante_lisa: 'mate', rotulo: 'Retificada — acetinado' };
  }
  if (/brilh/.test(low)) {
    return { ...classifPl, subtipo: 'lisa', variante_lisa: 'brilhante', rotulo: 'Retificada — lisa brilhante' };
  }
  if (classifPl.rotulo === 'Retificada — ?') {
    return { ...classifPl, rotulo: `Retificada — ${low}` };
  }
  return classifPl;
}

/** PagLeve: polida é textura (acabamento), não linha comercial à parte de Bold/Retificada. */
function normalizarLinhaPagLeve(classif, acabLabel) {
  if (classif.linha !== 'polida') return classif;
  const acab = String(acabLabel || '').trim();
  return {
    ...classif,
    linha: 'retificada',
    subtipo: 'polida',
    variante_lisa: null,
    rotulo: acab ? `Retificada — ${acab.toLowerCase()}` : 'Retificada — polido',
    motivo: classif.motivo ? `${classif.motivo}; polida→acabamento em retificada` : 'polida→acabamento em retificada',
  };
}

async function main() {
  if (!fs.existsSync(IN_CSV)) {
    console.error('CSV não encontrado:', IN_CSV);
    process.exit(1);
  }
  const estoqueCasaIsraelPath = resolveEstoqueCasaIsraelPath();
  const estoqueCasaIsrael = await loadEstoqueCasaIsrael(estoqueCasaIsraelPath);
  const rows = loadCsv(IN_CSV);
  const usarOverlayImagens = String(IN_CSV).includes('pagleve-base-cruzada');
  const imagemOverlayPorCodigo = usarOverlayImagens ? loadRaioXImagemOverlay() : new Map();
  const precosSiah = loadPrecosSiah();
  const items = [];
  for (const rowIn of rows) {
    const codigo = String(rowIn.codigo || '').trim();
    let row = overlayImagensRaioX(rowIn, imagemOverlayPorCodigo.get(codigo));
    const casaIsrael = estoqueCasaIsrael.get(codigo);
    const descricaoCsv = String(row.descricao_erp || '').trim();
    const descricaoExcel = String(casaIsrael?.descricao || '').trim();
    const descricao =
      (descricaoCsv.length >= descricaoExcel.length ? descricaoCsv : descricaoExcel)
      || descricaoCsv
      || row.modelo
      || row.codigo;
    if (/ROCHAPRIME|ROCHAMAXX|portalgruporocha/i.test(`${descricao} ${row.fabricante_grupo} ${row.evidencia_url}`)) {
      row = fillRochaPortalData(row, descricao);
    }
    if (
      row.fabricante_grupo === 'Grupo Formigres' ||
      String(row.evidencia_url || '').includes('formigres.com.br/produto/')
    ) {
      row = await enrichRowFormigresSite(row, descricao);
    }
    if (casaIsrael?.formato) {
      row.formato =
        resolveFormatoPagLeve(descricao, casaIsrael.formato.replace(/×/g, 'x')) || row.formato;
    }
    row.formato = resolveFormatoPagLeve(descricao, row.formato) || row.formato;
    const siteHints = parseTipoAcabFromSite(row.descricao_no_site);
    const erpRocha = /ROCHAPRIME|ROCHAMAXX|ROCHAFORTE/i.test(descricao);
    if (erpRocha) {
      siteHints.tipo = '';
      const acabMaybeFmt = String(siteHints.acabamento || '').replace(/×/g, 'x').toLowerCase();
      if (/^\d{1,3}x\d{1,3}$/.test(acabMaybeFmt)) siteHints.acabamento = '';
    }
    if (row.tipo_borda_site === 'retificada') siteHints.tipo = 'RETIFICADO';
    else if (row.tipo_borda_site === 'bold') siteHints.tipo = 'BOLD';
    if (row.site_acabamento_label) {
      siteHints.acabamento = String(row.site_acabamento_label).toUpperCase();
    }
    const classif = classificarFormigres({
      tipo: siteHints.tipo,
      acabamento: siteHints.acabamento,
      titulo: row.descricao_no_site || descricao,
      descricao,
    });
    let acabLabel = inferAcabamentoLabel(descricao, row.descricao_no_site, classif, row);
    const texSite = String(row.textura_site || row.site_acabamento_label || '').trim();
    if (texSite && (!acabLabel || /^\d{1,3}x\d{1,3}$/i.test(String(acabLabel).replace(/×/g, 'x')))) {
      acabLabel = texSite;
    }
    if (
      classif.linha === 'polida' &&
      (!acabLabel || /^\d{1,3}x\d{1,3}$/i.test(String(acabLabel).replace(/×/g, 'x')))
    ) {
      acabLabel = 'Polido';
    }
    let classifPl = normalizarLinhaPagLeve(classif, acabLabel);
    classifPl = aplicarTexturaSiteNoRotulo(classifPl, acabLabel);
    if (isClasseUsoPei(acabLabel)) {
      acabLabel = inferAcabamentoFromDescricaoErp(descricao, classifPl);
    }
    const imagens = parseImagensJson(row.imagens_json, row.imagem_url);
    const catalogoNomeModelo = nomeModeloPrincipal(row, descricao);
    const catalogoSubtitulo = subtituloCatalogoPagLeve(row, descricao, classifPl, acabLabel, siteHints);
    const peiUso = extrairClassificacaoPei(descricao) || extrairClassificacaoPei(row.site_classificacao_pei || '');
    const precoCsv = row.preco_varejo_m2
      ? Number(String(row.preco_varejo_m2).replace(',', '.'))
      : null;
    const precoHit = precosSiah
      ? resolvePrecoSiah(
          {
            codigo_tintao: row.codigo,
            modelo: catalogoNomeModelo || row.modelo,
            formato: (row.formato || '').replace(/×/g, 'x'),
            descricao,
          },
          precosSiah,
        )
      : { preco_m2: null };
    const precoFinal = precoCsv ?? precoHit.preco_m2 ?? null;
    const precoFonte = precoCsv != null ? 'pre_os_coluna' : precoHit.fonte || '';
    const descricaoErp = descricaoCsv || descricao;
    const nomeCurto = catalogoNomeModelo || row.modelo || row.codigo;
    const item = {
      codigo_tintao: row.codigo,
      modelo: catalogoNomeModelo || row.modelo || '',
      catalogo_nome_modelo: catalogoNomeModelo,
      descricao_erp: descricaoErp,
      descricao: nomeCurto,
      formato: (row.formato || '').replace(/×/g, 'x'),
      linha: classifPl.linha,
      subtipo: classifPl.subtipo,
      variante_lisa: classifPl.variante_lisa,
      rotulo: classifPl.rotulo,
      confianca: classifPl.confianca,
      motivo: classifPl.motivo,
      match_status: mapStatus(row.status, row),
      match_score: row.status === 'confirmado_site' ? 100 : 0,
      formigres_id: (String(row.evidencia_url || '').match(/formigres\.com\.br\/produto\/(\d+)/i) || [])[1] || '',
      formigres_titulo: catalogoSubtitulo,
      formigres_tipo: siteHints.tipo,
      formigres_acabamento:
        (siteHints.acabamento && !isClasseUsoPei(siteHints.acabamento) ? siteHints.acabamento : acabLabel.toUpperCase()),
      acabamento_label: acabLabel,
      marca_nome: row.marca_no_site || row.fabricante_grupo || '',
      fabricante_grupo: row.fabricante_grupo || '',
      pei_uso: peiUso,
      referencia: referenciaResistenciaCatalogo(descricao, row.site_classificacao_pei) || row.codigo,
      produto_url: row.evidencia_url || '',
      imagem_url: row.imagem_url || imagens[0]?.url || '',
      imagens,
      preco_m2: precoFinal,
      preco_fonte: precoFonte,
      codigo_siah: precoHit.codigo_siah || '',
      m2_por_caixa:
        parseM2CaixaFromDescricao(descricaoCsv)
        ?? parseM2CaixaFromDescricao(String(row.modelo || ''))
        ?? parseM2CaixaFromDescricao(descricaoExcel)
        ?? parseM2CaixaFromDescricao(descricao),
      unidade: '',
      status_site: row.status,
      observacao: row.observacao || '',
      local_uso_erp: row.local_uso_erp || '',
      local_uso_nbr: row.local_uso_nbr || '',
      local_uso_fonte: row.local_uso_fonte || '',
      textura_erp: row.textura_erp || '',
      textura_site: row.textura_site || '',
      tipo_borda_erp: row.tipo_borda_erp || '',
      tipo_borda_site: row.tipo_borda_site || '',
      ficha_varredura_ok: row.ficha_varredura_ok || '',
    };
    items.push(item);
  }

  const resumo = resumirClassificacoes(items);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `pagleve-estoque-${stamp}.json`);
  const payload = {
    geradoEm: new Date().toISOString(),
    fonte: IN_CSV,
    ...(estoqueCasaIsraelPath
      ? { fonte_descricao_estoque: path.basename(estoqueCasaIsraelPath) }
      : {}),
    resumo,
    itens: items,
  };
  fs.writeFileSync(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(JSON.stringify({
    ok: true,
    itens: items.length,
  ...(estoqueCasaIsraelPath ? { estoqueCasaIsrael: path.basename(estoqueCasaIsraelPath) } : {}),
    resumo: resumo.porRotulo,
    json: jsonPath,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
