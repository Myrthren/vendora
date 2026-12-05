'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateFlip } = require('../assets/flip-check');

test('profit and ROI include purchase, shipping and selling fees', () => {
  assert.deepEqual(calculateFlip({ buy:20, shipping:3, fees:2, sell:40 }),
    { profit:15, totalCost:25, roi:60 });
});
test('a loss and a zero-cost purchase do not produce misleading ROI', () => {
  assert.equal(calculateFlip({ buy:20, shipping:3, fees:2, sell:15 }).profit, -10);
  assert.equal(calculateFlip({ buy:0, shipping:0, fees:0, sell:10 }).roi, null);
});
test('invalid or negative amounts are rejected', () => {
  assert.throws(() => calculateFlip({ buy:-1, shipping:0, fees:0, sell:10 }));
  assert.throws(() => calculateFlip({ buy:1, shipping:0, fees:0, sell:0 }));
  assert.throws(() => calculateFlip({ buy:'oops', shipping:0, fees:0, sell:10 }));
});
