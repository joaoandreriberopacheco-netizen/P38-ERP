/** Classificação leve — linha Bold/Retificada + superfície do Woo. */

function norm(s = '') {
  return String(s || '').trim().toUpperCase();
}

export function labelTexturaExibicaoCejatel({ acabamento_info: info, acabamento } = {}) {
  const raw = String(info || acabamento || '').trim();
  if (!raw) return '—';
  if (raw.length <= 28) return raw;
  return `${raw.slice(0, 27)}…`;
}

export function classificarCejatel({ tipo, acabamento, titulo } = {}) {
  const t = norm(tipo);
  const ac = norm(acabamento);
  const linha = t.includes('RETIFIC') ? 'retificada' : 'bold';
  let subtipo = null;
  if (ac.includes('GRANILH') || ac.includes('ANTID')) subtipo = 'antiderrapante';
  else if (ac) subtipo = 'lisa';

  return {
    linha,
    subtipo,
    variante_lisa: null,
    rotulo: linha === 'retificada' ? 'Retificada' : 'Bold',
    confianca: 'alta',
    motivo: ac ? `superfície ${ac}` : t,
    acabamento_label: labelTexturaExibicaoCejatel({ acabamento_info: '', acabamento: ac }),
  };
}

export function resumirClassificacoesCejatel(rows = []) {
  const porLinha = {};
  for (const r of rows) {
    const k = r.linha || 'outro';
    porLinha[k] = (porLinha[k] || 0) + 1;
  }
  return { porLinha };
}