import { Router } from 'express';
import ImportReceiptController from '../controllers/importReceipt.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createImportSchema = {
  body: Joi.object({
    receipt_code: Joi.string().max(60).optional(),
    import_type: Joi.string().valid('EQUIPMENT', 'SUPPLY', 'MIXED').default('MIXED'),
    source_type: Joi.string().valid('SUPPLIER', 'TRANSFER', 'SPONSOR', 'OTHER', 'PURCHASE', 'ALLOCATED', 'SPONSORED', 'RETURNED').default('SUPPLIER'),
    supplier_id: Joi.number().integer().allow(null).optional(),
    warehouse_id: Joi.number().integer().required(),
    school_year_id: Joi.number().integer().allow(null).optional(),
    invoice_number: Joi.string().max(80).allow('', null).optional(),
    invoice_date: Joi.string().allow('', null).optional(),
    contract_number: Joi.string().max(80).allow('', null).optional(),
    delivery_person: Joi.string().max(100).allow('', null).optional(),
    attachments_json: Joi.any().optional(),
    status: Joi.string().valid('DRAFT', 'PENDING').default('PENDING'),
    notes: Joi.string().allow('', null).optional(),
    details: Joi.array()
      .items(
        Joi.object({
          item_type: Joi.string().valid('EQUIPMENT', 'SUPPLY').required(),
          equipment_category_id: Joi.number().integer().allow(null).optional(),
          equipment_id: Joi.number().integer().allow(null).optional(),
          supply_id: Joi.number().integer().allow(null).optional(),
          item_name: Joi.string().max(200).required(),
          unit_id: Joi.number().integer().required(),
          storage_location_id: Joi.number().integer().allow(null).optional(),
          brand: Joi.string().allow('', null).optional(),
          model: Joi.string().allow('', null).optional(),
          specifications: Joi.string().allow('', null).optional(),
          quantity_planned: Joi.number().integer().min(1).default(1),
          quantity_actual: Joi.number().integer().min(1).optional(),
          unit_price: Joi.number().min(0).default(0),
          lot_number: Joi.string().allow('', null).optional(),
          manufacturing_date: Joi.string().allow('', null).optional(),
          expiry_date: Joi.string().allow('', null).optional(),
          warranty_months: Joi.number().integer().default(12),
          depreciation_years: Joi.number().integer().default(5),
          serial_numbers_json: Joi.any().optional(),
          condition_note: Joi.string().allow('', null).optional(),
        })
      )
      .min(1)
      .required(),
  }),
};

router.get('/', ImportReceiptController.getImportReceipts);
router.get('/:id', ImportReceiptController.getImportReceiptById);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  validate(createImportSchema),
  ImportReceiptController.createImportReceipt
);

router.patch(
  '/:id/approve',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL),
  ImportReceiptController.approveOrReject
);

router.post(
  '/:id/confirm-receive',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  ImportReceiptController.confirmReceiveAndPostStock
);

router.patch(
  '/:id/cancel',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  ImportReceiptController.cancelImportReceipt
);

export default router;

