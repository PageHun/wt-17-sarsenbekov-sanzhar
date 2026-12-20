const calculatorService = require('../services/calculator.service');

async function showForm(req, res) {
  const history = await calculatorService.getRecentHistory(10);
  res.render('calculator', {
    title: 'Elo Rating Calculator',
    values: {},
    errors: {},
    result: null,
    history,
  });
}

async function calculate(req, res) {
  const saved = await calculatorService.calculateAndSave(req.validated);
  const history = await calculatorService.getRecentHistory(10);
  res.status(200).render('calculator', {
    title: 'Elo Rating Calculator',
    values: req.validated,
    errors: {},
    result: saved.result,
    history,
  });
}

async function apiCalculate(req, res) {
  const saved = await calculatorService.calculateAndSave(req.validated);
  res.status(200).json(saved);
}

async function apiHistory(req, res) {
  const history = await calculatorService.getAllHistory(req.validated.limit);
  res.status(200).json(history);
}

async function apiClearHistory(req, res) {
  await calculatorService.clearHistory();
  res.status(204).end();
}

module.exports = {
  showForm,
  calculate,
  apiCalculate,
  apiHistory,
  apiClearHistory,
};
