#!/usr/bin/env node
/**
 * Extrai itens das tabelas PDF Home Center Coroado (CAT. PISO INTERIOR).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const HEADER_END = 'HOME INTERIOR';

function extractPdfText(pdfPath) {
  const py = `
import sys
from pathlib import Path
try:
    from pypdf import PdfReader
except ImportError:
    from PyPDF2 import PdfReader
pdf = Path(sys.argv[1])
print("\\n".join((p.extract_text() or "") for p in PdfReader(str(pdf)).pages))
`;
  const res = spawnSync('python3', ['-c', py, pdfPath], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  if (res.status !== 0) throw new Error(res.stderr || res.stdout);
  return res.stdout;
}

function stripHeader(text) {
  const idx = text.indexOf(HEADER_END);
  return idx >= 0 ? text.slice(idx + HEADER_END.length) : text;
}

function parseBlocks(text) {
  const raw = stripHeader(text);
  const chunks = raw.split(/(?=Ref\.:\s*\nUnd\.:\s*\nEmb\.:\s*\n)/);
  const items = [];
  for (const chunk of chunks) {
    if (!/^Ref\.:/m.test(chunk) && !chunk.includes('Ref.:\n')) continue;
    const lines = chunk
      .replace(/^Ref\.:\s*\nUnd\.:\s*\nEmb\.:\s*\n/, '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 5) continue;

    const get = (re) => {
      const m = chunk.match(re);
      return m ? m[1].trim() : '';
    };

    let i = 0;
    const referencia = lines[i++] || '';
    let unidade = lines[i++] || '';
    let embalagem_cabecalho = '';
    if (/^CX\b/i.test(unidade)) {
      embalagem_cabecalho = unidade;
      unidade = 'CX';
    } else if (unidade === 'M²') {
      unidade = 'M2';
    }
    let preco_m2 = '';
    const maybePrice = lines[i];
    if (maybePrice && /^\d+,\d+$/.test(maybePrice)) {
      preco_m2 = maybePrice;
      i++;
    }

    const ncm = get(/NCM:\s*(\d+)/);
    const codigo_barras = get(/Cód\. de Barra:\s*([^\n]+)/);
    const codigo_loja = get(/Cód\.:\s*(\d+)/);
    const estoque = get(/Est\.:\s*([\d.,]+)/);
    let especificacao = get(/Esp\.:\s*([^\n]*)/);
    if (especificacao === 'Vl.Un:' || especificacao === '') especificacao = '';

    while (i < lines.length && !/^NCM:/.test(lines[i]) && !/^Cód\./.test(lines[i]) && lines[i] !== 'Vl.Un:') i++;
    while (i < lines.length && (lines[i] === 'Vl.Un:' || lines[i] === 'Esp.:')) i++;

    let embalagem = '';
    let descricao = '';
    let categoria = '';

    const tail = lines.slice(i).filter((l) => !l.startsWith('NCM:') && !l.startsWith('Cód.') && !l.startsWith('Est.') && l !== 'Esp.:');
    const catHints = /^(PISO|PORC|PORCELANATO|REVEST|PISOS|REVESTIMENTOS)/i;

    if (tail.length >= 1) {
      const first = tail[0];
      if (/^CX\s/i.test(first) || /^PORC\s/i.test(first) || /^PISO\s/i.test(first) || /^REVEST\s/i.test(first)) {
        if (/^CX\s/i.test(first) || /^PORC\s+COTTO/i.test(first) || /^PORCELANATO\s/i.test(first)) {
          embalagem = /^CX/i.test(first) ? first : '';
          descricao = tail[1] || first;
          categoria = tail[2] || tail.find((l) => catHints.test(l) && l !== descricao) || '';
        } else {
          descricao = first;
          categoria = tail[1] || '';
          embalagem = tail.find((l) => /^CX\s/i.test(l)) || '';
        }
      } else if (/^CX\s/i.test(first)) {
        embalagem = first;
        descricao = tail[1] || '';
        categoria = tail[2] || '';
      } else {
        if (!preco_m2 && /^\d+,\d+$/.test(first)) {
          preco_m2 = first;
          embalagem = tail[1]?.match(/^CX/i) ? tail[1] : '';
          descricao = tail.find((l) => /^(PISO|PORC|REVEST|PORCELANATO)/i.test(l)) || tail[2] || '';
          categoria = tail.find((l) => catHints.test(l) && l !== descricao && !/^CX/i.test(l)) || '';
        } else {
          embalagem = /^CX/i.test(first) ? first : '';
          descricao = tail.find((l) => /^(PISO|PORC|REVEST|PORCELANATO)/i.test(l)) || first;
          categoria = tail.find((l) => l !== descricao && catHints.test(l) && !/^CX/i.test(l)) || '';
        }
      }
    }

    if (!descricao && tail.length) descricao = tail[0];
    if (!preco_m2) {
      const pm = chunk.match(/Vl\.Un:\s*\n([^\n]+)/);
      if (pm && /^\d+,\d+$/.test(pm[1].trim())) preco_m2 = pm[1].trim();
    }
    if (!embalagem && embalagem_cabecalho) embalagem = embalagem_cabecalho;
    if (!embalagem) {
      const em = chunk.match(/Vl\.Un:\s*\n(CX[^\n]+)/);
      if (em) embalagem = em[1].trim();
    }

    const fmt = (descricao || '').match(/(\d{2,3})\s*[xX]\s*(\d{2,3})/);
    const formato = fmt ? `${fmt[1]}x${fmt[2]}` : '';

    let tipo = 'ceramica';
    const catU = `${categoria} ${descricao}`.toUpperCase();
    if (/PORCELANATO|PORC\s/i.test(catU)) tipo = 'porcelanato';
    else if (/REVEST/i.test(catU)) tipo = 'revestimento';
    else if (/PISO/i.test(catU)) tipo = 'piso_ceramico';

    items.push({
      referencia_fabricante: referencia,
      unidade,
      preco_m2: preco_m2.replace('.', ','),
      ncm,
      codigo_barras: codigo_barras === '0' ? '' : codigo_barras,
      codigo_loja: codigo_loja,
      estoque_m2: estoque,
      especificacao: especificacao,
      embalagem,
      descricao: descricao.trim(),
      formato,
      categoria_linha: categoria.trim(),
      tipo_material: tipo,
    });
  }
  return items;
}

export function parseHomeInteriorPdf(pdfPath) {
  const text = extractPdfText(pdfPath);
  const items = parseBlocks(text);
  return { pdf: path.basename(pdfPath), items, raw_chars: text.length };
}

export function parseHomeInteriorPdfs(pathsOrDir) {
  let files;
  if (Array.isArray(pathsOrDir)) files = pathsOrDir;
  else if (fs.statSync(pathsOrDir).isDirectory()) {
    files = fs.readdirSync(pathsOrDir).filter((f) => /\.pdf$/i.test(f)).map((f) => path.join(pathsOrDir, f));
  } else files = [pathsOrDir];

  const listas = [];
  const itens = [];
  for (const file of files.sort()) {
    const parsed = parseHomeInteriorPdf(file);
    listas.push({ pdf: parsed.pdf, count: parsed.items.length });
    for (const item of parsed.items) itens.push({ ...item, arquivo_pdf: parsed.pdf });
  }
  return { listas, itens };
}

if (process.argv[1] && process.argv[1].endsWith('parse-home-interior-pdf.mjs')) {
  const dir = process.argv[2] || '/home/ubuntu/.cursor/projects/agent-repos-varejosync/uploads';
  const { listas, itens } = parseHomeInteriorPdfs(dir);
  console.log(JSON.stringify({ listas, total: itens.length, sample: itens.slice(0, 3) }, null, 2));
}