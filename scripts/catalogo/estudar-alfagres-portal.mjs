#!/usr/bin/env node
/**
 * Inventário estatístico do portal Alfagrês (sem gerar catálogo HTML).
 * npm run catalogo:estudar-alfagres
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchAllAlfagresProdutos } from '../lib/alfagresCatalog.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_MD = path.join(ROOT, 'docs', 'catalogo', 'alfagres-estudo-inventario.md');

function normKey(s = '') {
  return String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function bump(map, key) {
  const k = normKey(key) || '—';
  map[k] = (map[k] || 0) + 1;
}

function mdTable(headers, rows) {
  const esc = (c) => String(c ?? '').replace(/\|/g, '\\|');
  const line = (arr) => `| ${arr.map(esc).join(' | ')} |`;
  return [line(headers), line(headers.map(() => '---')), ...rows.map(line)].join('\n');
}

function isRetificada(prod) {
  const blob = [
    prod.titulo,
    prod.nome_modelo,
    prod.acabamento,
    prod.tipologia,
    prod.ambientes,
    prod.local_uso,
    prod.formato,
  ]
    .join(' ')
    .toLowerCase();
  return /\bretificad|\bretif\b|\brt\b|porcelanato/.test(blob);
}

function hasPeca(prod) {
  return Boolean(prod.imagem_url || prod.galeria_faces?.length);
}

function hasAmbiente(prod) {
  return Boolean(
    prod.imagem_amb_url ||
      prod.showcase_imagens?.some((i) => i.tipo === 'ambiente') ||
      prod.images?.some((i) => i.tipo === 'ambiente'),
  );
}

async function main() {
  process.stderr.write('Alfagrês: a carregar todas as fichas…\n');
  let done = 0;
  const produtos = await fetchAllAlfagresProdutos({
    onProgress: (n, total) => {
      if (n !== done) {
        done = n;
        process.stderr.write(`  ${n}/${total}\r`);
      }
    },
  });
  process.stderr.write('\n');

  const total = produtos.length;
  const porAcabamento = {};
  const porLinha = {};
  const porAmbienteTexto = {};
  const porTipoUso = {};
  const porAntiderrapante = { sim: 0, nao: 0 };
  const porLocalUso = {};
  const porFormato = {};
  const porFacesDeclaradas = {};

  let retificada = 0;
  let comPeca = 0;
  let comAmbiente = 0;
  let comAmbos = 0;
  let comNenhuma = 0;
  let galeriaSemIndiceF = 0;
  let somaMiniaturasGaleria = 0;

  for (const p of produtos) {
    bump(porAcabamento, p.acabamento || p.superficie || '—');
    bump(porLinha, p.linha_slug || '—');
    bump(porAmbienteTexto, p.ambiente_local || p.ambientes || '—');
    bump(porTipoUso, p.tipo_uso || '—');
    bump(porLocalUso, p.local_uso || '—');
    bump(porFormato, p.formato || '—');
    bump(porFacesDeclaradas, p.numero_faces != null ? String(p.numero_faces) : '—');

    const blobAnt = [p.titulo, p.acabamento, p.local_uso, p.tipo_uso, p.ambiente_local].join(' ').toLowerCase();
    if (/antiderrap|antidesliz|slip|non.?skid|rugoso/.test(blobAnt)) porAntiderrapante.sim += 1;
    else porAntiderrapante.nao += 1;

    if (isRetificada(p)) retificada += 1;

    const peca = hasPeca(p);
    const amb = hasAmbiente(p);
    if (peca) comPeca += 1;
    if (amb) comAmbiente += 1;
    if (peca && amb) comAmbos += 1;
    if (!peca && !amb) comNenhuma += 1;

    somaMiniaturasGaleria += p.galeria_faces?.length || 0;
    if ((p.galeria_faces || []).some((f) => f.face == null)) galeriaSemIndiceF += 1;
  }

  const sortDesc = (obj) =>
    Object.entries(obj).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt'));

  const md = `# Alfagrês — inventário do portal (${new Date().toISOString().slice(0, 10)})

Fonte: [alfagres.com.br/produtos](https://www.alfagres.com.br/produtos/) · **${total}** fichas únicas (\`/produto/{slug}/\`).

## Resumo executivo

${mdTable(
  ['Métrica', 'Valor'],
  [
    ['Produtos no portal', String(total)],
    ['Com indício de retificado / porcelanato no texto', `${retificada} (${pct(retificada, total)})`],
    ['Com foto de peça / galeria', `${comPeca} (${pct(comPeca, total)})`],
    ['Com foto de ambiente (showcase)', `${comAmbiente} (${pct(comAmbiente, total)})`],
    ['Com peça **e** ambiente', `${comAmbos} (${pct(comAmbos, total)})`],
    ['Sem peça nem ambiente detectados', `${comNenhuma} (${pct(comNenhuma, total)})`],
    ['Média de miniaturas na galeria lateral', (somaMiniaturasGaleria / total || 0).toFixed(1)],
    ['Produtos com galeria sem padrão F{n} no nome', `${galeriaSemIndiceF} (${pct(galeriaSemIndiceF, total)})`],
  ],
)}

## Como eles nomeiam “textura”

No HTML da ficha o campo aparece como **Acabamento Superficial** (é o que usamos no snapshot como \`acabamento\` / \`tipologia\`).

${mdTable(
  ['Acabamento Superficial (portal)', 'Qtd', '%'],
  sortDesc(porAcabamento).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

Na listagem eles também filtram por **Linha** (família visual — Madeira, Marmorizada, Mate, …). No snapshot: \`linha_slug\`.

${mdTable(
  ['Linha (slug no site)', 'Qtd', '%'],
  sortDesc(porLinha).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

## Aplicação / uso

**Tipo** = parede/piso; **Ambiente** = interno/externo; **Local de Uso** = classe de tráfego.

${mdTable(
  ['Tipo (Parede / Piso / …)', 'Qtd', '%'],
  sortDesc(porTipoUso).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

${mdTable(
  ['Ambiente (Interno / Externo / …)', 'Qtd', '%'],
  sortDesc(porAmbienteTexto).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

${mdTable(
  ['Local de Uso', 'Qtd', '%'],
  sortDesc(porLocalUso).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

Menção explícita a **antiderrapante** (ou equivalente no texto da ficha): **${porAntiderrapante.sim}** de ${total} (${pct(porAntiderrapante.sim, total)}).

## Formato e faces

${mdTable(
  ['Formato normalizado', 'Qtd', '%'],
  sortDesc(porFormato).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

${mdTable(
  ['Número de Faces (declarado)', 'Qtd', '%'],
  sortDesc(porFacesDeclaradas).map(([k, n]) => [k, String(n), pct(n, total)]),
)}

## Fotos (peça vs ambiente)

| Situação | Qtd | % |
| --- | ---: | ---: |
| Só peça / galeria | ${comPeca - comAmbos} | ${pct(comPeca - comAmbos, total)} |
| Só ambiente | ${comAmbiente - comAmbos} | ${pct(comAmbiente - comAmbos, total)} |
| Peça **e** ambiente | ${comAmbos} | ${pct(comAmbos, total)} |
| Nenhuma detectada | ${comNenhuma} | ${pct(comNenhuma, total)} |

## Notas para o catálogo B2B (mesmo layout dos outros)

- **Textura no filtro P38:** mapear principalmente **Acabamento Superficial**; linha Alfagrês pode virar filtro “família” separado.
- **Antiderrapante:** não aparece como rótulo próprio nas amostras — verificar se entra em **Acabamento** ou só em **Local de Uso** / ficha PDF.
- **Retificado:** expectativa do negócio (${retificada} fichas com palavra-chave) — catálogo pode destacar “não retificado” como regra.
- **Imagens:** muitas peças são faixas panorâmicas (faces F1…Fn); ambiente quase sempre no **showcase** inferior, não na grelha lateral.

Comando para repetir: \`npm run catalogo:estudar-alfagres\`
`;

  writeFileSync(OUT_MD, md, 'utf8');
  console.log(md);
  process.stderr.write(`\nGravado: ${OUT_MD}\n`);
}

function pct(n, total) {
  if (!total) return '0%';
  return `${Math.round((n / total) * 1000) / 10}%`;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});