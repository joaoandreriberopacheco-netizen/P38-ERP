/**
 * Classificação Savane → linhas B2B P38 (Bold / Retificada; tipologia no catálogo = API Savane).
 */

function norm(s) {
  return String(s || '').trim().toUpperCase();
}

export function classificarSavane(prod = {}) {
  const cat = norm(prod.categoria);
  const sup = norm(prod.superficie || prod.acabamento);
  const titulo = norm(prod.titulo);

  const isPorcelanato = cat.includes('PORCELANATO');
  const isRetificada = isPorcelanato || prod.retificada_hint || /\bRT\b/.test(titulo);
  const isPolida = /POLID/.test(sup) || /POLID/.test(titulo);

  let linha = 'bold';
  if (isPolida && isRetificada) {
    linha = 'retificada';
  } else if (isRetificada) {
    linha = 'retificada';
  }

  let acabamento_label = 'Acetinado';
  if (/POLID/.test(sup)) acabamento_label = 'Polida';
  else if (/EXTERN/.test(sup)) acabamento_label = 'Externo';
  else if (/RELEVO/.test(sup)) acabamento_label = 'Relevo';
  else if (/METRO|METRO/.test(sup)) acabamento_label = 'Metro';
  else if (/ACETIN/.test(sup)) acabamento_label = 'Acetinado';
  else if (prod.tipologia) acabamento_label = prod.tipologia;

  if (isPolida) {
    return {
      linha: 'retificada',
      subtipo: 'polida',
      variante_lisa: null,
      rotulo: 'Retificada — Polida',
      acabamento_label: 'Polida',
      textura_label: 'Polida',
      confianca: 'alta',
      motivo: isPorcelanato ? 'Porcelanato polido' : 'Superfície polida',
    };
  }

  const linhaLabel = linha === 'bold' ? 'Bold' : 'Retificada';
  return {
    linha,
    subtipo: 'lisa',
    variante_lisa: /ACETIN|MATE/.test(sup) ? 'mate' : null,
    rotulo: `${linhaLabel} — ${acabamento_label}`,
    acabamento_label,
    textura_label: acabamento_label,
    confianca: cat ? 'alta' : 'media',
    motivo: isPorcelanato ? 'Categoria porcelanato' : 'Semi grês',
  };
}

export function resumirClassificacoesSavane(rows) {
  const porLinha = {};
  const porFormato = {};
  for (const r of rows) {
    porLinha[r.linha || '?'] = (porLinha[r.linha || '?'] || 0) + 1;
    porFormato[r.formato || '?'] = (porFormato[r.formato || '?'] || 0) + 1;
  }
  return { porLinha, porFormato, total: rows.length };
}