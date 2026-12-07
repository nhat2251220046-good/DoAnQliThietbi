import { Router } from 'express';
import ReportController from '../controllers/report.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

// Endpoint công khai cho Landing Page (Không cần JWT)
router.get('/public-summary', ReportController.getPublicSummary);

router.use(authenticate);

router.get('/dashboard', ReportController.getDashboardOverview);
router.get(
  '/inventory-warehouse',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL, ROLES.WAREHOUSE_STAFF, ROLES.ACCOUNTANT),
  ReportController.getInventoryAndWarehouseReport
);
router.get(
  '/operations',
  authorizeRoles(
    ROLES.ADMIN,
    ROLES.PRINCIPAL,
    ROLES.WAREHOUSE_STAFF,
    ROLES.ACCOUNTANT,
    ROLES.DEPARTMENT_HEAD
  ),
  ReportController.getOperationsReport
);
router.get(
  '/export',
  authorizeRoles(ROLES.ADMIN, ROLES.PRINCIPAL, ROLES.WAREHOUSE_STAFF, ROLES.ACCOUNTANT),
  ReportController.exportReportData
);

export default router;

