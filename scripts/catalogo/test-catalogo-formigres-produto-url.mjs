#!/usr/bin/env node
import assert from 'node:assert/strict';
import { formigresProdutoPageUrl } from '../lib/formigresCatalog.mjs';

const cases = [
  { id: '1559', marca_id: '1', marca_nome: 'Formigres', expectMarca: 'formigres' },
  { id: '1553', marca_id: '4', marca_nome: 'Premium', expectMarca: 'premium' },
];

for (const c of cases) {
  const url = formigresProdutoPageUrl(c);
  assert.ok(url.includes('marca.php'), url);
  assert.ok(url.includes(`marca=${c.expectMarca}`), url);
  assert.ok(url.includes(`produto=${c.id}`), url);
  const res = await fetch(url, { redirect: 'follow' });
  assert.equal(res.status, 200, `${url} → ${res.status}`);
}

console.log(JSON.stringify({ ok: true, checked: cases.length }, null, 2));