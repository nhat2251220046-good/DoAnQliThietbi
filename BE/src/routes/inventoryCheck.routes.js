import { Router } from 'express';
import InventoryCheckController from '../controllers/inventoryCheck.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createCheckSchema = {
  body: Joi.object({
    check_code: Joi.string().max(60).optional(),
    title: Joi.string().min(5).max(200).required(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    scope_type: Joi.string()
      .valid('ALL', 'WAREHOUSE', 'DEPARTMENT', 'ROOM', 'CATEGORY')
      .default('ALL'),
    warehouse_id: Joi.number().integer().allow(null).optional(),
    department_id: Joi.number().integer().allow(null).optional(),
    room_id: Joi.number().integer().allow(null).optional(),
    category_id: Joi.number().integer().allow(null).optional(),
    check_date: Joi.string().required(),
    committee_members: Joi.string().allow('', null).optional(),
    summary_note: Joi.string().allow('', null).optional(),
  }),
};

router.get('/', InventoryCheckController.getInventoryChecks);
router.get('/:id', InventoryCheckController.getInventoryCheckById);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.PRINCIPAL),
  validate(createCheckSchema),
  InventoryCheckController.createInventoryCheck
);

router.put(
  '/:id/record-results',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.DEPARTMENT_HEAD),
  InventoryCheckController.recordCheckResults
);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL),
  InventoryCheckController.approveInventoryCheck
);

export default router;

