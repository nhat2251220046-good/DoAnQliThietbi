import { Router } from 'express';
import TransferController from '../controllers/transfer.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createTransferSchema = {
  body: Joi.object({
    transfer_code: Joi.string().max(60).optional(),
    from_warehouse_id: Joi.number().integer().allow(null).optional(),
    from_room_id: Joi.number().integer().allow(null).optional(),
    from_department_id: Joi.number().integer().allow(null).optional(),
    from_user_id: Joi.number().integer().allow(null).optional(),
    to_warehouse_id: Joi.number().integer().allow(null).optional(),
    to_room_id: Joi.number().integer().allow(null).optional(),
    to_department_id: Joi.number().integer().allow(null).optional(),
    to_user_id: Joi.number().integer().allow(null).optional(),
    reason: Joi.string().min(5).required(),
    notes: Joi.string().allow('', null).optional(),
    details: Joi.array()
      .items(
        Joi.object({
          equipment_id: Joi.number().integer().required(),
          condition_before: Joi.string().valid('GOOD', 'FAIR', 'POOR', 'BROKEN').default('GOOD'),
          condition_after: Joi.string().valid('GOOD', 'FAIR', 'POOR', 'BROKEN').default('GOOD'),
          notes: Joi.string().allow('', null).optional(),
        })
      )
      .min(1)
      .required(),
  }),
};

router.get('/', TransferController.getTransfers);
router.get('/:id', TransferController.getTransferById);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.DEPARTMENT_HEAD),
  validate(createTransferSchema),
  TransferController.createTransfer
);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL),
  TransferController.approveOrReject
);

router.post(
  '/:id/complete',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  TransferController.completeTransfer
);

export default router;

