const matchesService = require('../services/matches.service');

const MESSAGES = {
  created: 'Match created.',
  updated: 'Match updated.',
  deleted: 'Match deleted.',
};

function flashMessage(raw) {
  return typeof raw === 'string' && MESSAGES[raw] ? MESSAGES[raw] : null;
}

function buildPagination(req, filters, result) {
  const basePath = req.originalUrl.split('?')[0];
  const makeUrl = (page) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.result) params.set('result', filters.result);
    if (filters.status) params.set('status', filters.status);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.order) params.set('order', filters.order);
    params.set('limit', String(filters.limit));
    params.set('page', String(page));
    return `${basePath}?${params.toString()}`;
  };

  return {
    page: result.page,
    limit: result.limit,
    total: result.total,
    totalPages: result.totalPages,
    prevUrl: result.page > 1 ? makeUrl(result.page - 1) : null,
    nextUrl: result.page < result.totalPages ? makeUrl(result.page + 1) : null,
  };
}

async function list(req, res) {
  const query = req.validated;
  const result = await matchesService.list(query);
  const filters = {
    q: query.q || '',
    result: query.result || '',
    status: query.status || '',
    sort: query.sort,
    order: query.order,
    limit: query.limit,
  };

  res.render('items/list', {
    title: 'Matches',
    matches: result.items,
    filters,
    pagination: buildPagination(req, filters, result),
    message: flashMessage(req.query.msg),
  });
}

async function listApi(req, res) {
  const items = await matchesService.search(req.validated);
  res.json(items);
}

function newForm(req, res) {
  res.render('items/form', {
    title: 'New match',
    item: {
      playerA: '',
      playerB: '',
      ratingA: '',
      ratingB: '',
      result: 'A',
      kFactor: '24',
      status: 'scheduled',
      notes: '',
    },
    errors: {},
    formError: null,
    isEdit: false,
    action: '/matches',
  });
}

async function create(req, res) {
  const item = await matchesService.create(req.validated);
  res.redirect(303, `/matches/${item.id}?msg=created`);
}

function show(req, res) {
  res.render('items/show', {
    title: `${req.item.playerA} vs ${req.item.playerB}`,
    item: req.item,
    message: flashMessage(req.query.msg),
  });
}

function showApi(req, res) {
  res.json(req.item);
}

function editForm(req, res) {
  res.render('items/form', {
    title: 'Edit match',
    item: req.item,
    errors: {},
    formError: null,
    isEdit: true,
    action: `/matches/${req.item.id}`,
  });
}

async function update(req, res) {
  const item = await matchesService.update(req.params.id, req.validated);
  res.redirect(303, `/matches/${item.id}?msg=updated`);
}

async function remove(req, res) {
  await matchesService.remove(req.params.id);
  res.redirect(303, '/matches?msg=deleted');
}

module.exports = {
  list,
  listApi,
  newForm,
  create,
  show,
  showApi,
  editForm,
  update,
  remove,
};
