import { Router } from 'express';
import AllocationController from '../controllers/allocation.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createAllocationSchema = {
  body: Joi.object({
    request_code: Joi.string().max(60).optional(),
    request_type: Joi.string().valid('EQUIPMENT', 'SUPPLY', 'MIXED').default('MIXED'),
    department_id: Joi.number().integer().required(),
    room_id: Joi.number().integer().allow(null).optional(),
    warehouse_id: Joi.number().integer().required(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    receiver_id: Joi.number().integer().optional(),
    reason: Joi.string().min(5).required(),
    details: Joi.array()
      .items(
        Joi.object({
          item_type: Joi.string().valid('EQUIPMENT', 'SUPPLY').required(),
          equipment_id: Joi.number().integer().allow(null).optional(),
          supply_id: Joi.number().integer().allow(null).optional(),
          lot_id: Joi.number().integer().allow(null).optional(),
          quantity_requested: Joi.number().integer().min(1).default(1),
          notes: Joi.string().allow('', null).optional(),
        })
      )
      .min(1)
      .required(),
  }),
};

router.get('/', AllocationController.getAllocations);
router.get('/:id', AllocationController.getAllocationById);

router.post('/', validate(createAllocationSchema), AllocationController.createAllocation);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL, ROLES.DEPARTMENT_HEAD),
  AllocationController.approveOrReject
);

router.post(
  '/:id/handover',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  AllocationController.confirmHandover
);

router.post(
  '/:id/recall',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  AllocationController.recallEquipment
);

export default router;

