#!/usr/bin/env node
import { buildCatalogTourSteps } from '../lib/catalogoTour.mjs';

function checkSkin(skin) {
  const steps = buildCatalogTourSteps({ skin, qtyLabelPl: 'paletes' });
  const ids = steps.map((s) => s.id);
  const welcomeOk = skin === 'arielle'
    ? steps[0].title.includes('Arielle')
    : steps[0].title.includes('Formigres');
  const catalogoStep = steps.find((s) => s.id === 'catalogo');
  const groupStep = steps.find((s) => s.id === 'group');
  const linhaOk = skin === 'arielle'
    ? catalogoStep?.text.includes('Bold e Retificada')
      && catalogoStep?.text.includes('dentro de Retificada')
    : catalogoStep?.text.includes('Bold e Retificada')
      && catalogoStep?.text.includes('Polida dentro de Retificada');
  const groupOk = skin === 'formigres'
    ? groupStep?.text.includes('Polida aparece como acabamento dentro de Retificada')
    : groupStep?.text.includes('dentro de Retificada');
  const hasRegimeEdit = steps.some((s) => s.id === 'regime-edit' && s.prepare === 'regimeDialog');
  const hasPdf = steps.some((s) => s.id === 'pdf' && s.selector === '#pdf-pedido-panel');
  const hasEnviar = steps.some((s) => s.id === 'enviar' && /representante/i.test(s.text || ''));
  const hasCart = steps.some((s) => s.id === 'cart' && s.selector === '#cart-fab');
  return {
    skin,
    ok: steps.length >= 8 && steps.length <= 14
      && steps[0].center === true
      && steps.some((s) => s.selector === '#search' || s.selectorDesktop)
      && welcomeOk
      && linhaOk
      && groupOk
      && hasRegimeEdit
      && hasPdf
      && hasEnviar
      && hasCart,
    steps: steps.length,
    ids,
  };
}

const formigres = checkSkin('formigres');
const arielle = checkSkin('arielle');
const ok = formigres.ok && arielle.ok;

console.log(JSON.stringify({ ok, formigres, arielle }, null, 2));
process.exit(ok ? 0 : 1);
