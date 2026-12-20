const express = require('express');
const matchesController = require('../controllers/matches.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { matchSchema, listQuerySchema } = require('../lib/schemas');

const router = express.Router();

function useFormView(req, res, next) {
  res.locals.formView = 'items/form';
  next();
}

router.get('/', validate(listQuerySchema), matchesController.list);
router.get('/new', matchesController.newForm);
router.post('/', useFormView, validate(matchSchema), matchesController.create);
router.get('/:id', loadItem, matchesController.show);
router.get('/:id/edit', loadItem, matchesController.editForm);
router.post('/:id', loadItem, useFormView, validate(matchSchema), matchesController.update);
router.post('/:id/delete', loadItem, matchesController.remove);

module.exports = router;
