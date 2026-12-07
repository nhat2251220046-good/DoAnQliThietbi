import { Router } from 'express';
import DisposalController from '../controllers/disposal.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createDisposalSchema = {
  body: Joi.object({
    disposal_code: Joi.string().max(60).optional(),
    title: Joi.string().min(5).max(200).required(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    disposal_method: Joi.string().valid('SALE', 'DESTRUCTION', 'DONATION', 'OTHER').default('SALE'),
    council_members: Joi.string().allow('', null).optional(),
    reason: Joi.string().allow('', null).optional(),
    notes: Joi.string().allow('', null).optional(),
    details: Joi.array()
      .items(
        Joi.object({
          equipment_id: Joi.number().integer().required(),
          reason: Joi.string().required(),
          current_condition: Joi.string().allow('', null).optional(),
          recovered_amount: Joi.number().min(0).default(0),
          notes: Joi.string().allow('', null).optional(),
        })
      )
      .min(1)
      .required(),
  }),
};

router.get('/', DisposalController.getDisposals);
router.get('/:id', DisposalController.getDisposalById);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  validate(createDisposalSchema),
  DisposalController.createDisposal
);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL),
  DisposalController.approveAndCompleteDisposal
);

export default router;

