import { Router } from 'express';
import RepairController from '../controllers/repair.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createRepairSchema = {
  body: Joi.object({
    repair_code: Joi.string().max(60).optional(),
    request_type: Joi.string().valid('REPAIR', 'MAINTENANCE').default('REPAIR'),
    equipment_id: Joi.number().integer().required(),
    assigned_to: Joi.number().integer().allow(null).optional(),
    vendor_name: Joi.string().max(150).allow('', null).optional(),
    vendor_phone: Joi.string().max(30).allow('', null).optional(),
    fault_category: Joi.string()
      .valid('HARDWARE', 'SOFTWARE', 'PHYSICAL_DAMAGE', 'OPERATION_ERROR', 'PERIODIC_MAINTENANCE')
      .default('HARDWARE'),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT').default('MEDIUM'),
    issue_description: Joi.string().min(5).required(),
    images_json: Joi.any().optional(),
    scheduled_date: Joi.string().allow('', null).optional(),
    next_maintenance_date: Joi.string().allow('', null).optional(),
  }),
};

router.get('/', RepairController.getRepairs);
router.get('/:id', RepairController.getRepairById);
router.post('/', validate(createRepairSchema), RepairController.createRepairRequest);

router.put(
  '/:id/progress',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  RepairController.updateRepairProgress
);

router.post(
  '/:id/accept',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.PRINCIPAL),
  RepairController.acceptRepairResult
);

export default router;

