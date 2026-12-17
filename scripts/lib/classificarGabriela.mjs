const USO_LABELS = {
  LA: 'Parede',
  LB: 'Piso interno seco',
  LC: 'Piso interno comum',
  LD: 'Piso externo residencial',
  LE: 'Piso externo comercial',
  LF: 'Áreas externas cobertas',
  LG: 'Áreas externas descobertas',
  LR: 'Uso restrito (parede)',
  LS: 'Áreas molhadas',
  LV: 'Tráfego muito intenso',
  LCI: 'Piscina (classificação)',
  LEI: 'Industrial',
  LP: 'Piscina',
};

export function labelUsoGabriela(localUso = '') {
  const codes = String(localUso || '')
    .toUpperCase()
    .split(/\s+/)
    .filter((c) => USO_LABELS[c]);
  const unique = [...new Set(codes)];
  const label = unique.map((c) => `${c} (${USO_LABELS[c]})`).join(' · ');
  return { codes: unique.join(' '), label };
}

export function gabrielaColecaoKey(item) {
  const slug = String(item.colecao_slug || '').trim();
  if (slug) return slug;
  const name = String(item.colecao || item.marca_nome || item.rotulo || 'gabriella').trim();
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}