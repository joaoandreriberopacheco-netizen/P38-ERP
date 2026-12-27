import { categoryNomeMatchesAreaNeedle } from '@/lib/catalogSearchArea';

/** Letras da classificação comercial no cadastro (`categoria_nome`: «A - …»). */
export const CATALOGO_CATEGORIA_LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export const CATALOGO_CATEGORIA_LETRA_TITLES = {
  A: 'Materiais básicos',
  B: 'Coberturas e forros',
  C: 'Hidráulica bruta',
  D: 'Elétrica bruta',
  E: 'Pisos e revestimentos',
  F: 'Esquadrias e ferragens',
  G: 'Pintura e químicos',
  H: 'Áreas molhadas',
  I: 'Iluminação e acabamentos',
  J: 'Ferramentas e consumíveis',
};

export function produtoMatchesCategoriaLetraFilter(produto, letra) {
  if (!letra || letra === 'all') return true;
  const code = String(letra).trim().charAt(0).toLowerCase();
  if (!code) return true;
  const needle = `${code}-`;
  if (categoryNomeMatchesAreaNeedle(produto?.categoria_nome, needle)) return true;
  if (categoryNomeMatchesAreaNeedle(produto?.catalogo_categoria, needle)) return true;
  return false;
}