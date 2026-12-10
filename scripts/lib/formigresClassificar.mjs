/**
 * Classificação Formigres → linha comercial (Bold / Retificada / Polida)
 * e superfície (antiderrapante, semiderrapante, lisa mate/brilhante).
 */

function normTipo(tipo) {
  return String(tipo || '').trim().toUpperCase();
}

function normAcab(acabamento) {
  return String(acabamento || '').trim().toUpperCase();
}

function normTitulo(titulo) {
  return String(titulo || '').trim().toUpperCase();
}

/**
 * Rochaprime (70×70 portal Rocha): linha retificada no catálogo; série PR costuma ser polida.
 * "HD" no SIAH aqui é acabamento/série, não linha Bold Formigres (HD-50).
 */
export function inferirRochaPagLeve(descricao = '') {
  const raw = String(descricao || '').toUpperCase();
  if (!/\bROCHAPRIME\b/.test(raw)) return null;
  const mate = /\bMATE\b/.test(raw);
  const polidoExplicito = /RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(raw);
  const cod = raw.match(/\b(PR|R)(\d{4,})\b/);
  const seriePr = cod?.[1] === 'PR';
  const polido = polidoExplicito || (seriePr && !mate);
  return {
    lista_polidos: polido,
    retificada: true,
    bold: false,
    antiderrapante: false,
    semiderrapante: /\bMRE\b/.test(raw),
    mate,
    brilhante: /BRILH/.test(raw),
    polido,
    motivoRocha: polido
      ? seriePr
        ? 'rochaprime série PR → polida'
        : 'rochaprime polido explícito'
      : mate
        ? 'rochaprime MATE'
        : 'rochaprime → retificada',
  };
}

/** Tokens SIAH/PRE: RET = retificada; PLD/POL = polido (não confundir HD com linha Bold). */
export function inferirDaDescricao(descricao = '') {
  const raw = String(descricao || '').toUpperCase();
  const rocha = inferirRochaPagLeve(descricao);
  if (rocha) {
    const { motivoRocha, ...hints } = rocha;
    return { ...hints, motivoRocha };
  }

  const temRetificada = /\bRT\b|\bRET\b|\bRETI\b|RETIFICAD/.test(raw);
  const hdBoldFormigres = /\bHD[-\s]?\d|\bHD-\d|\bBOLD\b/.test(raw);
  const rochaMaxxBold = /\bROCHAMAXX\b/.test(raw) && /\bEXT\b/.test(raw);
  const hints = {
    lista_polidos: /RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(raw),
    retificada: temRetificada,
    bold: (hdBoldFormigres || rochaMaxxBold) && !temRetificada,
    antiderrapante: /\bAD\b|ADERENTE|ABS\b|MATE\s*ABS|GRANILHADO\s*ABS|GRANILHAD/.test(raw),
    semiderrapante: /\bMRE\b|GOTEJAD|SEMIDERRAP/.test(raw) && !/GRANILHAD/.test(raw),
    mate: /\bMATE\b|\bMAT\b|ACETINAD/.test(raw),
    brilhante: /BRILH/.test(raw),
    polido: /RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(raw),
  };
  return hints;
}

/**
 * @param {{ tipo?: string, acabamento?: string, titulo?: string, descricao?: string, lista?: string }} input
 */
export function classificarFormigres(input = {}) {
  const tipo = normTipo(input.tipo);
  const acab = normAcab(input.acabamento);
  const titulo = normTitulo(input.titulo || input.descricao);
  const desc = normTitulo(input.descricao);
  const hints = inferirDaDescricao(desc);

  const isPolida = acab === 'POLIDO'
    || hints.polido
    || hints.lista_polidos
    || input.lista === 'polidos'
    || /RT\s*POLIDO|\bPOLIDO\b|\bPLD\b/.test(titulo);

  if (isPolida && hints.motivoRocha) {
    return {
      linha: 'polida',
      subtipo: 'polida',
      variante_lisa: null,
      rotulo: 'Polida',
      confianca: 'alta',
      motivo: hints.motivoRocha,
    };
  }

  if (isPolida) {
    return {
      linha: 'polida',
      subtipo: 'polida',
      variante_lisa: null,
      rotulo: 'Polida',
      confianca: input.tipo || input.acabamento ? 'alta' : 'media',
      motivo: acab === 'POLIDO' ? 'acabamento POLIDO' : 'título/lista polida',
    };
  }

  const isRetificada = tipo.includes('RETIFICAD')
    || hints.retificada
    || /\bRT\b|\bRET\b|\bRETI\b/.test(titulo)
    || input.lista?.includes('retific');

  const isBold = tipo === 'BOLD'
    || (hints.bold && !hints.retificada)
    || (!isRetificada && !hints.retificada && (tipo === '' || tipo.includes('BOLD')));

  const linha = isRetificada ? 'retificada' : (isBold ? 'bold' : 'desconhecida');

  let subtipo = null;
  let varianteLisa = null;
  let motivo = '';
  let confianca = 'alta';

  const textoAcab = `${acab} ${titulo} ${desc}`;

  if (/PROTETIVA\s*ADERENTE|GRANILHADO\s*ABS|MATE\s*ABS/.test(textoAcab)
    || (/\bABS\b/.test(textoAcab) && /GRANILHAD|MATE|EXT/.test(textoAcab))
    || /ADERENTE/.test(textoAcab)
    || acab === 'GRANILHADO'
    || /GRANILHAD/.test(textoAcab)
    || hints.antiderrapante) {
    subtipo = 'antiderrapante';
    motivo = acab ? `acabamento ${acab}` : 'hint descrição (aderente/ABS/granilhado)';
  } else if (acab === 'MRE' || /\bMRE\b/.test(textoAcab) || /MAIOR\s+RESIST/.test(textoAcab)
    || acab === 'GOTEJADO'
    || (/GOTEJAD/.test(titulo) && !/\bABS\b/.test(textoAcab))
    || hints.semiderrapante) {
    subtipo = 'semiderrapante';
    motivo = /\bMRE\b/.test(textoAcab) ? 'MRE (maior resistência ao escorregamento)' : (acab ? `acabamento ${acab}` : 'hint descrição (gotejado/MRE)');
  } else if (acab === 'BRILHANTE' || acab === 'MATE' || hints.mate || hints.brilhante) {
    subtipo = 'lisa';
    if (acab === 'MATE' || hints.mate) varianteLisa = 'mate';
    else if (acab === 'BRILHANTE' || hints.brilhante) varianteLisa = 'brilhante';
    motivo = acab ? `acabamento ${acab}` : 'hint descrição (mate/brilhante)';
  } else if (linha === 'desconhecida') {
    confianca = 'baixa';
    motivo = 'sem tipo/acabamento reconhecido';
  } else {
    confianca = hints.motivoRocha ? 'alta' : 'media';
    motivo = hints.motivoRocha || 'linha inferida; superfície não identificada';
  }

  if (hints.motivoRocha && isRetificada && subtipo === 'lisa' && varianteLisa === 'mate') {
    motivo = hints.motivoRocha;
    confianca = 'alta';
  }

  let rotulo;
  if (linha === 'bold') {
    rotulo = subtipo === 'lisa' ? 'Bold — lisa' : `Bold — ${subtipo || '?'}`;
  } else if (linha === 'retificada') {
    if (subtipo === 'lisa' && varianteLisa) {
      rotulo = `Retificada — lisa ${varianteLisa}`;
    } else {
      rotulo = subtipo ? `Retificada — ${subtipo}` : 'Retificada — ?';
    }
  } else {
    rotulo = 'Desconhecida';
  }

  return {
    linha,
    subtipo,
    variante_lisa: varianteLisa,
    rotulo,
    confianca,
    motivo,
  };
}

/** Agrupa contagens para relatório. */
export function resumirClassificacoes(rows) {
  const porRotulo = {};
  const porLinha = {};
  const detalhe = {
    bold: { antiderrapante: 0, semiderrapante: 0, lisa: 0 },
    retificada: { antiderrapante: 0, semiderrapante: 0, lisa_mate: 0, lisa_brilhante: 0, lisa: 0 },
    polida: 0,
    desconhecida: 0,
  };

  for (const row of rows) {
    const key = row.rotulo || 'sem_classificacao';
    porRotulo[key] = (porRotulo[key] || 0) + 1;
    const linha = row.linha || 'desconhecida';
    porLinha[linha] = (porLinha[linha] || 0) + 1;

    if (linha === 'bold' && row.subtipo && detalhe.bold[row.subtipo] != null) {
      detalhe.bold[row.subtipo] += 1;
    } else if (linha === 'retificada' && row.subtipo) {
      if (row.subtipo === 'lisa' && row.variante_lisa) {
        detalhe.retificada[`lisa_${row.variante_lisa}`] += 1;
      } else if (detalhe.retificada[row.subtipo] != null) {
        detalhe.retificada[row.subtipo] += 1;
      }
    } else if (linha === 'polida') {
      detalhe.polida += 1;
    } else if (linha === 'desconhecida') {
      detalhe.desconhecida += 1;
    }
  }

  return { porRotulo, porLinha, detalhe, total: rows.length };
}
