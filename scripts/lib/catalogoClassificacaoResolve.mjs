/**
 * Garante nós em catalogo_classificacao + catalogo_linha a partir de linhas Excel 4×3.
 */
export const ETAPA_PLACEHOLDER = '(sem etapa)';

export function normNome(s) {
  return String(s ?? '').trim();
}

export function normKey(...parts) {
  return parts.map((p) => normNome(p).toLowerCase()).join('›');
}

function rowPaths(rows) {
  const etapas = new Map();
  const categorias = new Map();
  const subcategorias = new Map();
  const linhas = new Set();

  for (const row of rows) {
    let etapa = normNome(row.etapa);
    if (!etapa) etapa = ETAPA_PLACEHOLDER;
    const categoria = normNome(row.categoria);
    const subcategoria = normNome(row.subcategoria);
    const linha = normNome(row.linha);

    etapas.set(etapa, { nome: etapa });
    if (categoria) {
      categorias.set(normKey(etapa, categoria), { etapa, nome: categoria });
    }
    if (categoria && subcategoria) {
      subcategorias.set(normKey(etapa, categoria, subcategoria), {
        etapa,
        categoria,
        nome: subcategoria,
      });
    }
    if (linha) linhas.add(linha);
  }

  return { etapas, categorias, subcategorias, linhas };
}

async function fetchAllClassificacao(supabase) {
  const { data, error } = await supabase
    .from('catalogo_classificacao')
    .select('id,parent_id,nivel,nome');
  if (error) throw new Error(`catalogo_classificacao: ${error.message}`);
  return data || [];
}

async function fetchAllLinhas(supabase) {
  const { data, error } = await supabase.from('catalogo_linha').select('id,nome');
  if (error) throw new Error(`catalogo_linha: ${error.message}`);
  return data || [];
}

function indexByKey(rows) {
  const byEtapa = new Map();
  const byCategoria = new Map();
  const bySub = new Map();
  const byId = new Map(rows.map((r) => [r.id, r]));

  for (const r of rows) {
    const nome = normNome(r.nome);
    if (r.nivel === 'etapa') byEtapa.set(nome.toLowerCase(), r.id);
    if (r.nivel === 'categoria' && r.parent_id) {
      const parent = byId.get(r.parent_id);
      byCategoria.set(normKey(parent?.nome, nome), r.id);
    }
    if (r.nivel === 'subcategoria' && r.parent_id) {
      const cat = byId.get(r.parent_id);
      const etapa = cat?.parent_id ? byId.get(cat.parent_id) : null;
      bySub.set(normKey(etapa?.nome, cat?.nome, nome), r.id);
    }
  }
  return { byEtapa, byCategoria, bySub };
}

async function insertNode(supabase, row) {
  const { data, error } = await supabase
    .from('catalogo_classificacao')
    .insert(row)
    .select('id,parent_id,nivel,nome')
    .single();
  if (error) throw new Error(`insert classificacao: ${error.message}`);
  return data;
}

async function insertLinha(supabase, nome) {
  const { data, error } = await supabase
    .from('catalogo_linha')
    .insert({ nome })
    .select('id,nome')
    .single();
  if (error) throw new Error(`insert linha: ${error.message}`);
  return data;
}

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 * @param {object[]} excelRows valores únicos de etapa/categoria/subcategoria/linha
 */
export async function ensureCatalogoTaxonomyFromExcelRows(supabase, excelRows) {
  const paths = rowPaths(excelRows);
  let all = await fetchAllClassificacao(supabase);
  let idx = indexByKey(all);

  for (const [nome] of paths.etapas) {
    const key = nome.toLowerCase();
    if (idx.byEtapa.has(key)) continue;
    const node = await insertNode(supabase, { nivel: 'etapa', nome, parent_id: null });
    all.push(node);
    idx = indexByKey(all);
  }

  for (const [, { etapa, nome }] of paths.categorias) {
    const k = normKey(etapa, nome);
    if (idx.byCategoria.has(k)) continue;
    const etapaId = idx.byEtapa.get(etapa.toLowerCase());
    if (!etapaId) continue;
    const node = await insertNode(supabase, {
      nivel: 'categoria',
      nome,
      parent_id: etapaId,
    });
    all.push(node);
    idx = indexByKey(all);
  }

  for (const [, { etapa, categoria, nome }] of paths.subcategorias) {
    const k = normKey(etapa, categoria, nome);
    if (idx.bySub.has(k)) continue;
    const catId = idx.byCategoria.get(normKey(etapa, categoria));
    if (!catId) continue;
    const node = await insertNode(supabase, {
      nivel: 'subcategoria',
      nome,
      parent_id: catId,
    });
    all.push(node);
    idx = indexByKey(all);
  }

  const linhaRows = await fetchAllLinhas(supabase);
  const linhaByNome = new Map(linhaRows.map((r) => [normNome(r.nome).toLowerCase(), r.id]));
  for (const nome of paths.linhas) {
    const key = nome.toLowerCase();
    if (linhaByNome.has(key)) continue;
    const row = await insertLinha(supabase, nome);
    linhaByNome.set(key, row.id);
  }

  idx = indexByKey(await fetchAllClassificacao(supabase));

  const subcategoriaIdByKey = new Map(idx.bySub);
  const linhaIdByNome = linhaByNome;

  return { subcategoriaIdByKey, linhaIdByNome };
}

export function resolveFkIdsForExcelRow(row, maps) {
  let etapa = normNome(row.etapa);
  if (!etapa) etapa = ETAPA_PLACEHOLDER;
  const categoria = normNome(row.categoria);
  const subcategoria = normNome(row.subcategoria);
  const linha = normNome(row.linha);

  let catalogo_subcategoria_id = null;
  if (categoria && subcategoria) {
    catalogo_subcategoria_id =
      maps.subcategoriaIdByKey.get(normKey(etapa, categoria, subcategoria)) || null;
  }

  let catalogo_linha_id = null;
  if (linha) {
    catalogo_linha_id = maps.linhaIdByNome.get(linha.toLowerCase()) || null;
  }

  return { catalogo_subcategoria_id, catalogo_linha_id };
}