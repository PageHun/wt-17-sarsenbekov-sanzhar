const { NotFoundError } = require('../lib/errors');

function notFound(req, res, next) {
  const isApi = req.originalUrl.startsWith('/api/');
  const message = isApi
    ? 'The requested API endpoint was not found.'
    : 'The page you are looking for does not exist.';
  next(new NotFoundError(message));
}

module.exports = notFound;
