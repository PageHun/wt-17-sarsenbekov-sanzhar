const express = require('express');
const matchesController = require('../controllers/matches.controller');
const calculatorController = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const {
  listQuerySchema,
  calculatorSchema,
  historyQuerySchema,
} = require('../lib/schemas');

const router = express.Router();

router.get('/matches', validate(listQuerySchema), matchesController.listApi);
router.get('/matches/:id', loadItem, matchesController.showApi);
router.get('/calculate', validate(calculatorSchema), calculatorController.apiCalculate);
router.get('/history', validate(historyQuerySchema), calculatorController.apiHistory);
router.delete('/history', calculatorController.apiClearHistory);

module.exports = router;
