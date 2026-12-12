/**
 * Classificação de negócio para despesas operacionais na conta Caixa PDV.
 * Usado no panorama anual (orçamento / auditoria de gaveta).
 */

export function isMovimentoInternoPdv(l) {
  if (!l) return false;
  if (l.categoria === 'Transferência entre Contas') return true;
  const d = String(l.descricao || '');
  return /transferência|recolhimento|reclhimento|fechamento de turno|ajuste manual de saldo/i.test(d);
}

/** @returns {string} */
export function classificarDespesaGavetaPdv(l) {
  const d = String(l.descricao || '');
  const dl = d.toLowerCase();
  const cat = String(l.categoria || '').toLowerCase();
  const tags = Array.isArray(l.tags)
    ? l.tags.map(String).join(' ').toLowerCase()
    : String(l.tags || '').toLowerCase();
  const t = `${dl} ${cat} ${tags}`;

  if (/estorno|autorização de estorno|ae-0/i.test(t)) return 'Estornos PDV';
  if (/d[ií]zimo/i.test(t)) return 'Dízimo';
  if (
    /folha de pag|horas extras|vale para|vale\s+[\w]|vale -|vale jean|vale anderson|vale samuel|adiantamento para sr/i.test(
      t,
    ) ||
    tags.includes('folha') ||
    tags.includes('vale_folha')
  ) {
    return 'Folha, vales e adiantamentos';
  }
  if (/agefin|fgts|inss|guia /i.test(t)) return 'Encargos e contas (AGEFIN)';
  if (/conta de luz|energia.*loja|pagamento conta de luz|claro|oi |vivo |internet|seguro|condom[ií]nio/i.test(t)) {
    return 'Utilidades e contas da loja';
  }
  if (/sa[uú]de|plano de sa[uú]de|medic|hospital/i.test(t)) return 'Saúde';
  if (
    /resid[eê]ncia|compras p\/|compras para resid|semana\s*[-–]|semana papai|semana mam|semana -|semana jo|despesas dona|manicure|unhas|banho do sol/i.test(
      t,
    ) &&
    !/loja|escritorio|escritório/i.test(t)
  ) {
    return 'Uso residencial / familiar';
  }
  if (/compra\s*-\s*|votorantim|materiais de constru[cç]|argamassa|container|tarifa de entrada|cabeçote|instalação de ar|revestimento/i.test(t)) {
    return 'Compras, obra e equipamentos';
  }
  if (/frete|transporte|combust|gasolina|diesel|uber|carrada|devoluç[aã]o carrada/i.test(t)) return 'Frete e combustível';
  if (/lanche|almo[cç]o|mercado|alimenta|água para escrit|agua para escrit|refrigerante|rebolach/i.test(t)) {
    return 'Alimentação e consumo (loja/escritório)';
  }
  if (/autorizad|valor pago ao|pagamento ao|sr\.|sra\.|sr /i.test(t)) return 'Terceiros (autorizados)';
  if (/falta de caixa|completar cheque|cheque #/i.test(t)) return 'Ajustes de caixa / cheque';
  if (/imposto|darf|gps /i.test(t)) return 'Impostos';
  if (l.categoria && l.categoria !== 'Outros' && l.categoria !== 'Transferência entre Contas') {
    return l.categoria;
  }
  return 'Diversos (revisar)';
}

export function consolidarPorCategoria(lancamentos) {
  const map = new Map();
  for (const l of lancamentos || []) {
    const label = classificarDespesaGavetaPdv(l);
    const cur = map.get(label) || { qtd: 0, total: 0 };
    cur.qtd += 1;
    cur.total += Number(l.valor) || 0;
    map.set(label, cur);
  }
  return [...map.entries()]
    .map(([categoria, v]) => ({
      categoria,
      qtd: v.qtd,
      total: Math.round(v.total * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total);
}