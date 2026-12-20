function isMissing(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  );
}

function validateField(field, rules, raw) {
  if (Array.isArray(raw)) {
    return { error: `${field} must be a single value` };
  }

  if (isMissing(raw)) {
    if (rules.required) return { error: `${field} is required` };
    if (rules.default !== undefined) return { value: rules.default };
    return {};
  }

  const type = rules.type;
  let value = raw;

  if (type === 'string') {
    if (typeof raw !== 'string' && typeof raw !== 'number') {
      return { error: `${field} must be a string` };
    }
    value = String(raw);
    if (rules.trim) value = value.trim();
    if (value === '' && rules.required) {
      return { error: `${field} is required` };
    }
    if (rules.min !== undefined && value.length < rules.min) {
      return { error: `${field} must be at least ${rules.min} characters` };
    }
    if (rules.max !== undefined && value.length > rules.max) {
      return { error: `${field} must be at most ${rules.max} characters` };
    }
  } else if (type === 'number' || type === 'integer') {
    if (typeof raw === 'string' && raw.trim() === '') {
      return { error: `${field} must be a number` };
    }
    value = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(value)) {
      return { error: `${field} must be a number` };
    }
    if (type === 'integer' && !Number.isInteger(value)) {
      return { error: `${field} must be an integer` };
    }
    if (rules.min !== undefined && value < rules.min) {
      return { error: `${field} must be at least ${rules.min}` };
    }
    if (rules.max !== undefined && value > rules.max) {
      return { error: `${field} must be at most ${rules.max}` };
    }
  } else if (type === 'date') {
    const date = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(date.getTime())) {
      return { error: `${field} must be a valid date` };
    }
    if (rules.min !== undefined) {
      const minDate = new Date(rules.min);
      if (!Number.isNaN(minDate.getTime()) && date.getTime() < minDate.getTime()) {
        return { error: `${field} must be on or after ${rules.min}` };
      }
    }
    if (rules.max !== undefined) {
      const maxDate = new Date(rules.max);
      if (!Number.isNaN(maxDate.getTime()) && date.getTime() > maxDate.getTime()) {
        return { error: `${field} must be on or before ${rules.max}` };
      }
    }
    value = date.toISOString();
  } else if (type === 'enum') {
    const allowed = rules.values || [];
    const match = allowed.find(
      (item) => item === raw || String(item) === String(raw),
    );
    if (match === undefined) {
      return { error: `${field} must be one of: ${allowed.join(', ')}` };
    }
    value = match;
  } else {
    return { error: `${field} has an unsupported schema type` };
  }

  if (rules.enum && !rules.enum.some((item) => String(item) === String(value))) {
    return { error: `${field} must be one of: ${rules.enum.join(', ')}` };
  }

  return { value };
}

function validate(schema) {
  return function validateMiddleware(req, res, next) {
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    const source = isRead ? req.query || {} : req.body || {};
    const values = {};
    const errors = {};

    for (const [field, rules] of Object.entries(schema)) {
      const result = validateField(field, rules, source[field]);
      if (result.error) {
        errors[field] = result.error;
      } else if (Object.prototype.hasOwnProperty.call(result, 'value')) {
        values[field] = result.value;
      }
    }

    if (Object.keys(errors).length > 0) {
      const error = new Error('Validation failed');
      error.name = 'ValidationError';
      error.code = 'ValidationError';
      error.status = 400;
      error.details = errors;
      return next(error);
    }

    req.validated = values;
    return next();
  };
}

module.exports = validate;
