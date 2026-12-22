#!/usr/bin/env node
/**
 * Catálogo B2B — layout vitrine (coverflow).
 * Uso: node scripts/catalogo/gerar-html-vitrine-catalogo.mjs --modo alfagres
 */
const args = process.argv.slice(2);
function argValue(flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
}
const modo = argValue('--modo');
const marcaSlug = argValue('--marca-slug');
if (!modo) {
  console.error('Informe --modo (ex.: alfagres, formigres, gabriela, cejatel, rocha, savane, arielle).');
  process.exit(1);
}
process.argv.push('--modo', modo, '--layout', 'vitrine');
if (marcaSlug) process.argv.push('--marca-slug', marcaSlug);
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();