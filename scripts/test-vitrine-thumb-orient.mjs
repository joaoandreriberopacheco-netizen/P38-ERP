#!/usr/bin/env node
/**
 * Orientação vitrine — formato manda (37×64 retrato, foto paisagem → vira).
 * node scripts/test-vitrine-thumb-orient.mjs
 */
import assert from 'node:assert/strict';
import {
  vitrineThumbOrientFromPhoto,
  vitrineDesktopWheelStepDeg,
} from './lib/savaneVitrineFormatMeta.mjs';

const land = { nw: 1200, nh: 800 };
const port = { nw: 800, nh: 1200 };

let ok = 0;
function check(label, fn) {
  fn();
  ok += 1;
  console.log('ok', label);
}

check('37x64 retrato + foto paisagem → turn', () => {
  const o = vitrineThumbOrientFromPhoto(land.nw, land.nh, '37x64');
  assert.equal(o.turn, true);
  assert.equal(o.aspect, '37 / 64');
});

check('37x64 retrato + foto retrato → sem turn', () => {
  const o = vitrineThumbOrientFromPhoto(port.nw, port.nh, '37x64');
  assert.equal(o.turn, false);
});

check('64x37 formato + foto retrato → turn', () => {
  const o = vitrineThumbOrientFromPhoto(port.nw, port.nh, '64x37');
  assert.equal(o.turn, true);
  assert.equal(o.aspect, '64 / 37');
});

check('34x37 quase quadrado palco 1:1', () => {
  const o = vitrineThumbOrientFromPhoto(land.nw, land.nh, '34x37');
  assert.equal(o.aspect, '1 / 1');
  assert.equal(o.turn, true);
});

check('roda: passo diminui com mais modelos', () => {
  const mid = vitrineDesktopWheelStepDeg(12);
  const many = vitrineDesktopWheelStepDeg(24);
  assert.ok(many < mid);
  assert.equal(many, 15);
});

console.log('\n' + ok + ' checks passed');