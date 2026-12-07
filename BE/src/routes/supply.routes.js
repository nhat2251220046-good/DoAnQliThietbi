import { Router } from 'express';
import SupplyController from '../controllers/supply.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createSupplySchema = {
  body: Joi.object({
    supply_code: Joi.string().max(60).optional(),
    name: Joi.string().min(1).max(200).required(),
    category_id: Joi.number().integer().required(),
    unit_id: Joi.number().integer().required(),
    specifications: Joi.string().max(255).allow('', null).optional(),
    brand: Joi.string().max(100).allow('', null).optional(),
    standard_price: Joi.number().min(0).default(0),
    min_stock_level: Joi.number().integer().min(0).default(10),
    has_expiry: Joi.boolean().default(false),
    image_url: Joi.string().allow('', null).optional(),
    description: Joi.string().allow('', null).optional(),
    is_active: Joi.boolean().default(true),
  }),
};


const transferWarehouseSchema = {
  body: Joi.object({
    from_warehouse_id: Joi.number().integer().required(),
    to_warehouse_id: Joi.number().integer().required(),
    supply_id: Joi.number().integer().required(),
    quantity: Joi.number().integer().min(1).required(),
    reason: Joi.string().allow('', null).optional(),
    approved_by: Joi.number().integer().allow(null).optional(),
  }),
};

const adjustStockSchema = {
  body: Joi.object({
    warehouse_id: Joi.number().integer().required(),
    supply_id: Joi.number().integer().required(),
    lot_id: Joi.number().integer().allow(null).optional(),
    actual_quantity: Joi.number().integer().min(0).required(),
    reason: Joi.string().min(5).required(),
    reference_code: Joi.string().allow('', null).optional(),
    approved_by: Joi.number().integer().allow(null).optional(),
  }),
};

router.get('/', SupplyController.getSupplies);
router.get('/stocks/all', SupplyController.getInventoryStocks);
router.get('/alerts/low-stock', SupplyController.getLowStockAlerts);
router.get('/lots/all', SupplyController.getSupplyLots);
router.get('/transactions/all', SupplyController.getStockTransactions);
router.get('/:id', SupplyController.getSupplyById);

router.post(
  '/',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  validate(createSupplySchema),
  SupplyController.createSupply
);

router.put(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  SupplyController.updateSupply
);

router.patch(
  '/:id/deactivate',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  SupplyController.deactivateSupply
);

router.delete(
  '/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  SupplyController.deleteSupply
);

router.post(
  '/transfer-warehouse',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  validate(transferWarehouseSchema),
  SupplyController.transferBetweenWarehouses
);

router.post(
  '/adjust-stock',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL, ROLES.WAREHOUSE_STAFF),
  validate(adjustStockSchema),
  SupplyController.adjustStock
);

export default router;
