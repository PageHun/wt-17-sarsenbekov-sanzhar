function statusOf(err) {
  if (err.status) return err.status;
  if (err.statusCode) return err.statusCode;

  switch (err.name || err.code) {
    case 'NotFoundError':
    case 'NotFound':
      return 404;
    case 'ConflictError':
    case 'Conflict':
      return 409;
    case 'DomainError':
    case 'ValidationError':
      return 400;
    default:
      return 500;
  }
}

function codeOf(err, status) {
  if (err.code) return err.code;
  if (status === 404) return 'NotFound';
  if (status === 409) return 'Conflict';
  if (status === 400) return 'BadRequest';
  if (status === 413) return 'PayloadTooLarge';
  return 'InternalServerError';
}

function titleOf(status) {
  if (status === 400) return 'Bad Request';
  if (status === 404) return 'Not Found';
  if (status === 409) return 'Conflict';
  if (status === 413) return 'Payload Too Large';
  return 'Server Error';
}

// error handler (4 args required by Express)
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = statusOf(err);
  const isApi = req.originalUrl.startsWith('/api/');
  const isServerError = status >= 500;
  const details = err.details || null;

  if (isServerError) {
    console.error(err.stack || err);
  }

  const message = isServerError
    ? 'Something went wrong on the server.'
    : err.message || titleOf(status);

  if (isApi) {
    const body = {
      error: isServerError ? 'InternalServerError' : codeOf(err, status),
      message,
    };
    if (details) body.details = details;
    return res.status(status).json(body);
  }

  if (
    res.locals.formView === 'items/form' &&
    (status === 400 || status === 409)
  ) {
    const base = req.item ? { ...req.item } : {};
    const submitted = req.method === 'GET' ? req.query || {} : req.body || {};
    const item = { ...base, ...submitted };
    const isEdit = Boolean(req.item);

    return res.status(status).render('items/form', {
      title: isEdit ? 'Edit match' : 'New match',
      item,
      errors: details || {},
      formError: status === 409 || !details ? message : null,
      isEdit,
      action: isEdit ? `/matches/${req.item.id}` : '/matches',
    });
  }

  if (res.locals.formView === 'calculator' && status === 400) {
    const values = req.method === 'GET' ? req.query || {} : req.body || {};
    return res.status(status).render('calculator', {
      title: 'Elo Rating Calculator',
      values,
      errors: details || {},
      result: null,
      history: [],
    });
  }

  return res.status(status).render('error', {
    title: titleOf(status),
    status,
    message,
    details,
  });
}

module.exports = errorHandler;
