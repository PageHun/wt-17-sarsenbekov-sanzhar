const RESULTS = ['A', 'draw', 'B'];
const K_FACTORS = [16, 24, 32];
const STATUSES = ['scheduled', 'completed', 'cancelled'];
const SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'playerA',
  'playerB',
  'ratingA',
  'ratingB',
  'result',
  'status',
];

const matchSchema = {
  playerA: { type: 'string', required: true, min: 2, max: 80, trim: true },
  playerB: { type: 'string', required: true, min: 2, max: 80, trim: true },
  ratingA: { type: 'number', required: true, min: 0, max: 4000 },
  ratingB: { type: 'number', required: true, min: 0, max: 4000 },
  result: { type: 'enum', required: true, values: RESULTS },
  kFactor: { type: 'enum', required: true, values: K_FACTORS },
  status: { type: 'enum', required: true, values: STATUSES },
  notes: { type: 'string', required: false, max: 500, trim: true },
};

const listQuerySchema = {
  q: { type: 'string', required: false, max: 100, trim: true },
  result: { type: 'enum', required: false, values: RESULTS },
  status: { type: 'enum', required: false, values: STATUSES },
  sort: { type: 'enum', required: false, values: SORT_FIELDS, default: 'createdAt' },
  order: { type: 'enum', required: false, values: ['asc', 'desc'], default: 'desc' },
  page: { type: 'integer', required: false, min: 1, default: 1 },
  limit: { type: 'integer', required: false, min: 1, max: 100, default: 5 },
};

const calculatorSchema = {
  ratingA: { type: 'number', required: true, min: 0, max: 4000 },
  ratingB: { type: 'number', required: true, min: 0, max: 4000 },
  result: { type: 'enum', required: true, values: RESULTS },
  kFactor: { type: 'enum', required: true, values: K_FACTORS },
};

const historyQuerySchema = {
  limit: { type: 'integer', required: false, min: 1, max: 100, default: 20 },
};

module.exports = {
  RESULTS,
  K_FACTORS,
  STATUSES,
  SORT_FIELDS,
  matchSchema,
  listQuerySchema,
  calculatorSchema,
  historyQuerySchema,
};
