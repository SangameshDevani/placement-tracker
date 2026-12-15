const express = require('express');
const ctrl = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  statsQuerySchema,
} = require('../validators/applicationSchemas');

const router = express.Router();

router.use(protect);

// NOTE: /stats must be declared before /:id so "stats" isn't treated as an id.
router.get('/stats', validate(statsQuerySchema, 'query'), ctrl.stats);

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), ctrl.list)
  .post(validate(createApplicationSchema), ctrl.create);

router
  .route('/:id')
  .all(validateObjectId)
  .get(ctrl.getOne)
  .patch(validate(updateApplicationSchema), ctrl.update)
  .delete(ctrl.remove);

module.exports = router;
