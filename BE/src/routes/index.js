import { Router } from 'express';
import ApiResponse from '../utils/apiResponse.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import categoryRoutes from './category.routes.js';
import equipmentRoutes from './equipment.routes.js';
import supplyRoutes from './supply.routes.js';
import importReceiptRoutes from './importReceipt.routes.js';
import allocationRoutes from './allocation.routes.js';
import borrowRoutes from './borrow.routes.js';
import transferRoutes from './transfer.routes.js';
import repairRoutes from './repair.routes.js';
import inventoryCheckRoutes from './inventoryCheck.routes.js';
import disposalRoutes from './disposal.routes.js';
import notificationRoutes from './notification.routes.js';
import reportRoutes from './report.routes.js';

const router = Router();

// Health Check Endpoint
router.get('/health', (req, res) => {
  return ApiResponse.success(res, {
    message: 'Hệ thống Quản lý Thiết bị, Vật tư Trường học RESTful API đang hoạt động ổn định',
    data: {
      service: 'school-equipment-supplies-management-be',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    },
  });
});

// Nạp toàn bộ 14 phân hệ API
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/equipments', equipmentRoutes);
router.use('/supplies', supplyRoutes);
router.use('/import-receipts', importReceiptRoutes);
router.use('/allocations', allocationRoutes);
router.use('/borrows', borrowRoutes);
router.use('/transfers', transferRoutes);
router.use('/repairs', repairRoutes);
router.use('/inventory-checks', inventoryCheckRoutes);
router.use('/disposals', disposalRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);

export default router;

