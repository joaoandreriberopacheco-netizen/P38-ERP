#!/usr/bin/env node
/** npm run catalogo:html-alfagres */
process.argv.push('--modo', 'alfagres');
const { main } = await import('./gerar-html-tintao-catalogo.mjs');
main();