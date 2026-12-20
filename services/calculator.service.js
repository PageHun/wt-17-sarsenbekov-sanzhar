const { randomUUID } = require('crypto');
const { calculate } = require('../lib/calculator');
const historyRepository = require('../models/history.repository');

async function calculateAndSave(values) {
  const result = calculate(values);
  const entry = {
    id: randomUUID(),
    input: values,
    result,
    createdAt: new Date().toISOString(),
  };
  await historyRepository.addEntry(entry);
  return {
    input: values,
    result,
    calculatedAt: entry.createdAt,
  };
}

async function getRecentHistory(limit = 10) {
  const history = await historyRepository.readHistory();
  return history
    .filter((entry) => entry && entry.input && entry.result)
    .slice(-limit)
    .reverse();
}

async function getAllHistory(limit = 20) {
  const history = await historyRepository.readHistory();
  return history.slice().reverse().slice(0, limit);
}

async function clearHistory() {
  await historyRepository.clearHistory();
}

module.exports = { calculateAndSave, getRecentHistory, getAllHistory, clearHistory };
