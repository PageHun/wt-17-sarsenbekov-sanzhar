const { randomUUID } = require('crypto');
const repository = require('../models/matches.repository');
const { ConflictError, DomainError, NotFoundError } = require('../lib/errors');
const { SORT_FIELDS } = require('../lib/schemas');

function assertPlayersAreDifferent(input) {
  const playerA = String(input.playerA || '').trim().toLowerCase();
  const playerB = String(input.playerB || '').trim().toLowerCase();
  if (playerA === playerB) {
    throw new DomainError('Player A and Player B must be different players.');
  }
}

function compareValues(a, b) {
  const left = a ?? '';
  const right = b ?? '';
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right;
  }
  return String(left).localeCompare(String(right), 'en', { sensitivity: 'base' });
}

async function search(filters = {}) {
  let items = await repository.findAll();

  const q = typeof filters.q === 'string' ? filters.q.trim().toLowerCase() : '';
  if (q) {
    items = items.filter((item) =>
      [item.playerA, item.playerB, item.notes].some((value) =>
        String(value || '').toLowerCase().includes(q),
      ),
    );
  }

  if (filters.result) {
    items = items.filter((item) => item.result === filters.result);
  }

  if (filters.status) {
    items = items.filter((item) => item.status === filters.status);
  }

  const sort = SORT_FIELDS.includes(filters.sort) ? filters.sort : 'createdAt';
  const order = filters.order === 'asc' ? 'asc' : 'desc';

  items.sort((a, b) => {
    const diff = compareValues(a[sort], b[sort]);
    const tied = diff === 0 ? a.id.localeCompare(b.id) : diff;
    return order === 'asc' ? tied : -tied;
  });

  return items;
}

async function list(filters = {}) {
  const all = await search(filters);
  const page = filters.page || 1;
  const limit = filters.limit || 5;
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = all.slice(start, start + limit);
  return { items, total, page, limit, totalPages };
}

async function getById(id) {
  const item = await repository.findById(id);
  if (!item) {
    throw new NotFoundError('Match not found');
  }
  return item;
}

async function create(input) {
  assertPlayersAreDifferent(input);

  const now = new Date().toISOString();
  const item = {
    id: randomUUID(),
    playerA: input.playerA,
    playerB: input.playerB,
    ratingA: input.ratingA,
    ratingB: input.ratingB,
    result: input.result,
    kFactor: input.kFactor,
    status: input.status,
    notes: input.notes || '',
    createdAt: now,
    updatedAt: now,
  };

  return repository.insert(item);
}

async function update(id, input) {
  const existing = await getById(id);
  assertPlayersAreDifferent(input);

  if (existing.status === 'cancelled' && input.status !== 'cancelled') {
    throw new ConflictError(
      'A cancelled match is final and cannot be moved back to another status.',
    );
  }

  const updated = {
    ...existing,
    ...input,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  const saved = await repository.update(id, updated);
  if (!saved) {
    throw new NotFoundError('Match not found');
  }
  return saved;
}

async function remove(id) {
  const existing = await getById(id);
  const removed = await repository.remove(id);
  if (!removed) {
    throw new NotFoundError('Match not found');
  }
  return existing;
}

module.exports = { search, list, getById, create, update, remove };
