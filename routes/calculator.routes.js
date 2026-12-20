const express = require('express');
const calculatorController = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/schemas');

const router = express.Router();
const CALCULATOR_FIELDS = ['ratingA', 'ratingB', 'result', 'kFactor'];

function useCalculatorFormView(req, res, next) {
  res.locals.formView = 'calculator';
  next();
}

router.get(
  '/calculator',
  useCalculatorFormView,
  (req, res, next) => {
    const hasQuery = CALCULATOR_FIELDS.some((field) => req.query[field] !== undefined);
    if (!hasQuery) {
      return calculatorController.showForm(req, res);
    }
    return next();
  },
  validate(calculatorSchema),
  calculatorController.calculate,
);

router.post(
  ['/calculator', '/calculate'],
  useCalculatorFormView,
  validate(calculatorSchema),
  calculatorController.calculate,
);

module.exports = router;
