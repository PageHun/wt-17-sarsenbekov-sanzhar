const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/schemas');

function runValidate(schema, req) {
  return new Promise((resolve) => {
    validate(schema)(req, {}, (err) => resolve({ err, req }));
  });
}

test('validate collects all errors and calls next with a 400 validation error', async () => {
  const req = { method: 'POST', body: { ratingA: 'abc' } };
  const { err } = await runValidate(calculatorSchema, req);

  assert.ok(err);
  assert.equal(err.status, 400);
  assert.equal(err.code, 'ValidationError');
  assert.equal(err.name, 'ValidationError');
  assert.deepEqual(Object.keys(err.details).sort(), [
    'kFactor',
    'ratingA',
    'ratingB',
    'result',
  ]);
});

test('validate coerces form strings into numbers and enum values', async () => {
  const req = {
    method: 'POST',
    body: { ratingA: '1500', ratingB: '1600', result: 'draw', kFactor: '24' },
  };
  const { err, req: validatedReq } = await runValidate(calculatorSchema, req);

  assert.equal(err, undefined);
  assert.deepEqual(validatedReq.validated, {
    ratingA: 1500,
    ratingB: 1600,
    result: 'draw',
    kFactor: 24,
  });
});

test('GET /api/matches returns the seed array', async () => {
  const res = await request(app).get('/api/matches').expect(200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 8);
  for (const item of res.body) {
    assert.equal(typeof item.id, 'string');
    assert.equal(typeof item.playerA, 'string');
    assert.equal(typeof item.ratingA, 'number');
    assert.ok(['A', 'draw', 'B'].includes(item.result));
  }
});

test('GET /api/matches supports case-insensitive search, enum filter and sorting', async () => {
  const all = await request(app).get('/api/matches').expect(200);
  assert.ok(all.body.length > 0);

  const needle = all.body[0].playerA.split(' ')[0].toUpperCase();
  const searched = await request(app)
    .get('/api/matches')
    .query({ q: needle })
    .expect(200);
  assert.ok(searched.body.length >= 1);
  for (const item of searched.body) {
    const haystack = [item.playerA, item.playerB, item.notes]
      .join(' ')
      .toLowerCase();
    assert.ok(haystack.includes(needle.toLowerCase()));
  }

  const filtered = await request(app)
    .get('/api/matches')
    .query({ result: 'draw' })
    .expect(200);
  assert.ok(filtered.body.length >= 1);
  for (const item of filtered.body) {
    assert.equal(item.result, 'draw');
  }

  const sorted = await request(app)
    .get('/api/matches')
    .query({ sort: 'ratingA', order: 'asc' })
    .expect(200);
  for (let i = 1; i < sorted.body.length; i += 1) {
    assert.ok(sorted.body[i - 1].ratingA <= sorted.body[i].ratingA);
  }
});

test('GET /api/matches rejects invalid sort and order values with 400 JSON', async () => {
  const badSort = await request(app)
    .get('/api/matches')
    .query({ sort: 'password' })
    .expect(400);
  assert.equal(badSort.body.error, 'ValidationError');
  assert.ok(badSort.body.details.sort);

  const badOrder = await request(app)
    .get('/api/matches')
    .query({ sort: 'ratingA', order: 'sideways' })
    .expect(400);
  assert.equal(badOrder.body.error, 'ValidationError');
  assert.ok(badOrder.body.details.order);

  const badFilter = await request(app)
    .get('/api/matches')
    .query({ result: 'win' })
    .expect(400);
  assert.equal(badFilter.body.error, 'ValidationError');
  assert.ok(badFilter.body.details.result);
});

test('GET /api/matches/:id returns an item or a 404 JSON error', async () => {
  const list = await request(app).get('/api/matches').expect(200);
  const first = list.body[0];

  const found = await request(app).get(`/api/matches/${first.id}`).expect(200);
  assert.deepEqual(found.body, first);

  const missing = await request(app)
    .get('/api/matches/00000000-0000-4000-8000-000000000000')
    .expect(404);
  assert.equal(missing.body.error, 'NotFound');
  assert.equal(typeof missing.body.message, 'string');
});

test('GET /api/calculate returns the Elo result and validates query', async () => {
  const ok = await request(app)
    .get('/api/calculate')
    .query({ ratingA: 1500, ratingB: 1500, result: 'A', kFactor: 16 })
    .expect(200);

  assert.deepEqual(ok.body.input, {
    ratingA: 1500,
    ratingB: 1500,
    result: 'A',
    kFactor: 16,
  });
  assert.deepEqual(ok.body.result, {
    newRatingA: 1508,
    newRatingB: 1492,
    changeA: 8,
    changeB: -8,
  });
  assert.equal(typeof ok.body.calculatedAt, 'string');

  const bad = await request(app)
    .get('/api/calculate')
    .query({ ratingA: -1, ratingB: 'x', result: 'C', kFactor: 20 })
    .expect(400);
  assert.equal(bad.body.error, 'ValidationError');
  assert.deepEqual(Object.keys(bad.body.details).sort(), [
    'kFactor',
    'ratingA',
    'ratingB',
    'result',
  ]);
});

test('unknown /api path returns JSON 404 from the central error handler', async () => {
  const res = await request(app).get('/api/does-not-exist').expect(404);
  assert.equal(res.body.error, 'NotFound');
  assert.equal(typeof res.body.message, 'string');
});

test('validate supports string min/max, integer, date and enum schemas', async () => {
  const schema = {
    name: { type: 'string', required: true, min: 2, max: 5 },
    count: { type: 'integer', required: true, min: 1, max: 3 },
    when: { type: 'date', required: true },
    kind: { type: 'enum', required: false, values: ['a', 'b'] },
  };

  const good = await runValidate(schema, {
    method: 'POST',
    body: { name: 'abc', count: '2', when: '2026-01-02', kind: 'a' },
  });
  assert.equal(good.err, undefined);
  assert.equal(good.req.validated.name, 'abc');
  assert.equal(good.req.validated.count, 2);
  assert.equal(good.req.validated.when, '2026-01-02T00:00:00.000Z');
  assert.equal(good.req.validated.kind, 'a');

  const bad = await runValidate(schema, {
    method: 'POST',
    body: { name: 'x', count: '2.5', when: 'not-a-date', kind: 'z' },
  });
  assert.equal(bad.err.status, 400);
  assert.ok(bad.err.details.name);
  assert.ok(bad.err.details.count);
  assert.ok(bad.err.details.when);
  assert.ok(bad.err.details.kind);
});
