const RESULTS = ['A', 'draw', 'B'];
const K_FACTORS = [16, 24, 32];
const MAX_RATING = 4000;

function toNumber(value) {
  if (value === undefined || value === null || value === '') return NaN;
  return Number(value);
}

function validate(raw) {
  const input = raw || {};
  const values = {};
  const errors = {};

  const ratingA = toNumber(input.ratingA);
  if (!Number.isFinite(ratingA)) {
    errors.ratingA = 'ratingA must be a number';
  } else if (ratingA < 0 || ratingA > MAX_RATING) {
    errors.ratingA = `ratingA must be between 0 and ${MAX_RATING}`;
  } else {
    values.ratingA = ratingA;
  }

  const ratingB = toNumber(input.ratingB);
  if (!Number.isFinite(ratingB)) {
    errors.ratingB = 'ratingB must be a number';
  } else if (ratingB < 0 || ratingB > MAX_RATING) {
    errors.ratingB = `ratingB must be between 0 and ${MAX_RATING}`;
  } else {
    values.ratingB = ratingB;
  }

  if (!RESULTS.includes(input.result)) {
    errors.result = `result must be one of: ${RESULTS.join(', ')}`;
  } else {
    values.result = input.result;
  }

  const kFactor = toNumber(input.kFactor);
  if (!K_FACTORS.includes(kFactor)) {
    errors.kFactor = `kFactor must be one of: ${K_FACTORS.join(', ')}`;
  } else {
    values.kFactor = kFactor;
  }

  return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { validate };
