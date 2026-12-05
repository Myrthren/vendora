'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { describeCategory } = require('../assets/category-insight');
test('category context is explicitly asking-price data', () => {
  const result = describeCategory({ keyword:'Vintage denim', median:32, range:{p25:20,p75:45}, change7d:-2.5 });
  assert.equal(result.median, '£32.00');
  assert.match(result.range, /asking prices: £20.00–£45.00/);
  assert.equal(result.movement, 'Seven-day change: -2.5%.');
});
test('missing range and change are described without invented values', () => {
  const result = describeCategory({ keyword:'Coats', median:30, range:null, change7d:null });
  assert.match(result.range, /not available/);
  assert.match(result.movement, /unavailable/);
  assert.throws(() => describeCategory({keyword:'Bad',median:'oops'}));
});