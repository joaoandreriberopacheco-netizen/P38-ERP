/** Normaliza código/número para busca na tela Exclusão de Documentos. */
export function normalizarTermoExclusaoDocumento(termo) {
  return String(termo || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/–/g, '-');
}

/**
 * @param {object} doc
 * @param {string} termoNormalizado — saída de normalizarTermoExclusaoDocumento
 */
export function pedidoCompraCorrespondeTermoExclusao(doc, termoNormalizado) {
  if (!termoNormalizado || !doc) return false;
  const numero = normalizarTermoExclusaoDocumento(doc.numero);
  const id = String(doc.id || '').toUpperCase();
  if (numero === termoNormalizado || id === termoNormalizado) return true;
  if (numero && numero.includes(termoNormalizado)) return true;
  if (numero && termoNormalizado.includes(numero) && numero.length >= 4) return true;
  return false;
}

/**
 * Escolhe o melhor match em uma lista (match exato de número primeiro).
 */
export function isConferenciaContagemExpress(doc) {
  if (!doc) return false;
  return (
    doc.tipo_conferencia === 'Contagem Express' ||
    String(doc.nome_conferencia || '').startsWith('Contagem Express')
  );
}

/** Código exibido na UI (ex.: UOSZD6) para busca na exclusão. */
export function codigoContagemExpressSessao(doc) {
  const nome = String(doc?.nome_conferencia || '').trim();
  if (/^[A-Z0-9]{6}$/i.test(nome)) return normalizarTermoExclusaoDocumento(nome);
  if (nome.startsWith('Contagem Express ')) {
    const rest = nome.slice('Contagem Express '.length).trim();
    if (/^[A-Z0-9]{6}$/i.test(rest)) return normalizarTermoExclusaoDocumento(rest);
    return normalizarTermoExclusaoDocumento(rest);
  }
  const match = nome.match(/CE-[A-Z0-9-]+/i);
  if (match) return normalizarTermoExclusaoDocumento(match[0]);
  return normalizarTermoExclusaoDocumento(nome || doc?.id || '');
}

export function contagemExpressCorrespondeTermo(doc, termoBruto) {
  if (!isConferenciaContagemExpress(doc)) return false;
  const termo = normalizarTermoExclusaoDocumento(termoBruto);
  if (!termo) return false;
  const codigo = codigoContagemExpressSessao(doc);
  const id = String(doc.id || '').toUpperCase();
  if (codigo === termo || id === termo) return true;
  if (codigo && codigo.includes(termo) && termo.length >= 4) return true;
  if (codigo && termo.includes(codigo) && codigo.length >= 4) return true;
  return false;
}

export function encontrarContagemExpressPorTermo(sessoes, termoBruto) {
  if (!Array.isArray(sessoes)) return null;
  const ativas = sessoes.filter((s) => isConferenciaContagemExpress(s) && s.status !== 'Cancelada');
  const termo = normalizarTermoExclusaoDocumento(termoBruto);
  const exato = ativas.find((s) => codigoContagemExpressSessao(s) === termo || String(s.id || '').toUpperCase() === termo);
  if (exato) return exato;
  return ativas.find((s) => contagemExpressCorrespondeTermo(s, termoBruto)) || null;
}

export function encontrarPedidoCompraPorTermo(docs, termoBruto) {
  const termoNormalizado = normalizarTermoExclusaoDocumento(termoBruto);
  if (!termoNormalizado || !Array.isArray(docs)) return null;

  const exato = docs.find((d) => {
    const numero = normalizarTermoExclusaoDocumento(d?.numero);
    const id = String(d?.id || '').toUpperCase();
    return numero === termoNormalizado || id === termoNormalizado;
  });
  if (exato) return exato;

  return docs.find((d) => pedidoCompraCorrespondeTermoExclusao(d, termoNormalizado)) || null;
}