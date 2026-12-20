const matchesService = require('../services/matches.service');

async function loadItem(req, res, next) {
  const item = await matchesService.getById(req.params.id);
  req.item = item;
  res.locals.item = item;
  next();
}

module.exports = loadItem;
