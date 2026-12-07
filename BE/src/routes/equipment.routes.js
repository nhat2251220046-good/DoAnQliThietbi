import { Router } from 'express';
import EquipmentController from '../controllers/equipment.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createEquipmentSchema = {
  body: Joi.object({
    equipment_code: Joi.string().max(60).optional(),
    name: Joi.string().min(1).max(200).required(),
    category_id: Joi.number().integer().required(),
    unit_id: Joi.number().integer().required(),
    supplier_id: Joi.number().integer().allow(null).optional(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    serial_number: Joi.string().max(100).allow('', null).optional(),
    qr_code: Joi.string().max(120).allow('', null).optional(),
    brand: Joi.string().max(100).allow('', null).optional(),
    model: Joi.string().max(100).allow('', null).optional(),
    specifications: Joi.string().allow('', null).optional(),
    origin_country: Joi.string().max(80).allow('', null).optional(),
    manufacture_year: Joi.number().integer().allow(null).optional(),
    purchase_date: Joi.string().allow('', null).optional(),
    commissioning_date: Joi.string().allow('', null).optional(),
    warranty_until: Joi.string().allow('', null).optional(),
    origin_price: Joi.number().min(0).default(0),
    depreciation_years: Joi.number().integer().min(1).default(5),
    status: Joi.string()
      .valid('NEW', 'AVAILABLE', 'IN_USE', 'BORROWED', 'DAMAGED', 'REPAIRING', 'LIQUIDATED', 'INACTIVE')
      .default('AVAILABLE'),
    condition_status: Joi.string().valid('GOOD', 'FAIR', 'POOR', 'BROKEN').default('GOOD'),
    warehouse_id: Joi.number().integer().allow(null).optional(),
    storage_location_id: Joi.number().integer().allow(null).optional(),
    room_id: Joi.number().integer().allow(null).optional(),
    department_id: Joi.number().integer().allow(null).optional(),
    assigned_to: Joi.number().integer().allow(null).optional(),
    image_url: Joi.string().allow('', null).optional(),
    documents_json: Joi.any().optional(),
    is_borrowable: Joi.boolean().default(true),
    notes: Joi.string().allow('', null).optional(),
  }),
};

router.get('/', EquipmentController.getEquipments);
router.get('/qr-labels', EquipmentController.getQrLabelsData);
router.get('/lookup/:code', EquipmentController.lookupByCodeOrQr);
router.get('/:id', EquipmentController.getEquipmentById);
router.get('/:id/histories', EquipmentController.getEquipmentHistory);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  validate(createEquipmentSchema),
  EquipmentController.createEquipment
);

router.put(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  EquipmentController.updateEquipment
);

router.patch(
  '/:id/deactivate',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  EquipmentController.deactivateEquipment
);

router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  EquipmentController.deleteEquipment
);

export default router;
