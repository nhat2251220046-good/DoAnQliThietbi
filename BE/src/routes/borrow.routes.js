import { Router } from 'express';
import BorrowController from '../controllers/borrow.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createBorrowSchema = {
  body: Joi.object({
    borrow_code: Joi.string().max(60).optional(),
    borrower_id: Joi.number().integer().optional(),
    department_id: Joi.number().integer().allow(null).optional(),
    room_id: Joi.number().integer().allow(null).optional(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    purpose: Joi.string().min(5).required(),
    borrow_date: Joi.string().required(),
    expected_return_date: Joi.string().required(),
    accessories_note: Joi.string().allow('', null).optional(),
    equipment_ids: Joi.array().items(Joi.number().integer()).min(1).required(),
  }),
};

router.post('/check-availability', BorrowController.checkAvailability);
router.get('/', BorrowController.getBorrows);
router.get('/:id', BorrowController.getBorrowById);
router.post('/', validate(createBorrowSchema), BorrowController.createBorrowRequest);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.PRINCIPAL),
  BorrowController.approveOrReject
);

router.post(
  '/:id/handover',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  BorrowController.confirmHandover
);

router.post(
  '/:id/return',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  BorrowController.confirmReturn
);

router.patch('/:id/extension', BorrowController.requestOrApproveExtension);
router.patch('/:id/cancel', BorrowController.cancelBorrowRequest);

export default router;

