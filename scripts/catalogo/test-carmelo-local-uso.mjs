#!/usr/bin/env node
import assert from 'node:assert/strict';
import {
  carmeloLocalUsoCodeFromText,
  carmeloLocalUsoFromAttributes,
  CARMELO_LOCAL_USO_LABELS,
} from '../lib/carmeloLocalUso.mjs';

assert.equal(carmeloLocalUsoCodeFromText('LA'), 'LA');
assert.equal(
  carmeloLocalUsoFromAttributes([
    { id_attribute: 6, title: 'Local de uso', option_title: 'LB' },
  ]),
  'LB',
);
assert.ok(CARMELO_LOCAL_USO_LABELS.LA.includes('Paredes'));
console.log(JSON.stringify({ ok: true }, null, 2));