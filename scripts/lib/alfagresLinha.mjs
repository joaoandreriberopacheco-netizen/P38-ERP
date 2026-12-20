/** Linhas visuais do portal Alfagrês (= textura no catálogo P38). */
export const ALFAGRES_LINHA_SLUG_LABEL = {
  mate: 'Mate',
  marmorizada: 'Marmorizada',
  tecnica: 'Técnica',
  'mate-relevo': 'Mate relevo',
  'mate-relavo': 'Mate relevo',
  madeira: 'Madeira',
  rustica: 'Rústica',
  'brilhante-relevo': 'Brilhante relevo',
  hidraulica: 'Hidráulica',
  granilhada: 'Granilhada',
  geometrica: 'Geométrica',
  outro: 'Outros',
};

export const ALFAGRES_LINHA_ORDER = [
  'madeira',
  'marmorizada',
  'mate',
  'mate-relevo',
  'brilhante-relevo',
  'granilhada',
  'rustica',
  'hidraulica',
  'tecnica',
  'geometrica',
  'outro',
];

export function alfagresLinhaLabel(slug = '') {
  const s = String(slug || '').trim().toLowerCase();
  if (!s) return ALFAGRES_LINHA_SLUG_LABEL.outro;
  return ALFAGRES_LINHA_SLUG_LABEL[s] || s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}