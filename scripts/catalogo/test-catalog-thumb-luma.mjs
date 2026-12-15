#!/usr/bin/env node
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {
  THUMB_HIGH_KEY_LUMA_THRESHOLD,
  isHighKeyMeanLuma,
  meanLumaFromImageBuffer,
} from '../lib/catalogThumbLuma.mjs';

const whiteBuf = await sharp({
  create: { width: 32, height: 32, channels: 3, background: { r: 252, g: 252, b: 250 } },
})
  .jpeg()
  .toBuffer();
const darkBuf = await sharp({
  create: { width: 32, height: 32, channels: 3, background: { r: 80, g: 75, b: 70 } },
})
  .jpeg()
  .toBuffer();

const whiteLuma = await meanLumaFromImageBuffer(whiteBuf);
const darkLuma = await meanLumaFromImageBuffer(darkBuf);
assert.ok(whiteLuma > THUMB_HIGH_KEY_LUMA_THRESHOLD);
assert.ok(!isHighKeyMeanLuma(darkLuma));
assert.ok(isHighKeyMeanLuma(whiteLuma));
console.log(JSON.stringify({ ok: true, whiteLuma: Math.round(whiteLuma), darkLuma: Math.round(darkLuma) }, null, 2));