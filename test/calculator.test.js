const { test } = require('node:test');
const assert = require('node:assert/strict');

const { calculate } = require('../lib/calculator');

test('equal ratings, A wins: the winner gains K/2', () => {
  const res = calculate({ ratingA: 1500, ratingB: 1500, result: 'A', kFactor: 16 });
  assert.deepEqual(res, {
    newRatingA: 1508,
    newRatingB: 1492,
    changeA: 8,
    changeB: -8,
  });
});

test('equal ratings, draw: ratings do not change', () => {
  const res = calculate({ ratingA: 1500, ratingB: 1500, result: 'draw', kFactor: 32 });
  assert.equal(res.newRatingA, 1500);
  assert.equal(res.newRatingB, 1500);
  assert.equal(res.changeA, 0);
  assert.equal(res.changeB, 0);
});

test('favorite wins: small gain', () => {
  const res = calculate({ ratingA: 2000, ratingB: 1800, result: 'A', kFactor: 32 });
  assert.equal(res.newRatingA, 2008);
  assert.equal(res.newRatingB, 1792);
});

test('underdog wins: large gain', () => {
  const res = calculate({ ratingA: 1800, ratingB: 2000, result: 'A', kFactor: 32 });
  assert.equal(res.newRatingA, 1824);
  assert.equal(res.newRatingB, 1976);
});

test('draw with different ratings: the favorite loses points', () => {
  const res = calculate({ ratingA: 2000, ratingB: 1800, result: 'draw', kFactor: 32 });
  assert.equal(res.changeA, -8);
  assert.equal(res.changeB, 8);
});

test('the sum of the two ratings is preserved', () => {
  const res = calculate({ ratingA: 1234, ratingB: 1876, result: 'B', kFactor: 24 });
  assert.equal(res.changeA, -res.changeB);
  assert.equal(res.newRatingA + res.newRatingB, 1234 + 1876);
});

test('a larger K-factor causes a bigger change', () => {
  const small = calculate({ ratingA: 1500, ratingB: 1500, result: 'A', kFactor: 16 });
  const big = calculate({ ratingA: 1500, ratingB: 1500, result: 'A', kFactor: 32 });
  assert.ok(big.changeA > small.changeA);
});
