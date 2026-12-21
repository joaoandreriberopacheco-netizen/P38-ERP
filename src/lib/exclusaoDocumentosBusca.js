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