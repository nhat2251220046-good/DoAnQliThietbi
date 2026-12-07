import { Router } from 'express';
import CategoryController from '../controllers/category.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

/**
 * Hỗ trợ 9 danh mục chuẩn (DM01 -> DM09) qua tham số :resource:
 * - equipment-categories (DM01: Loại thiết bị)
 * - supply-categories    (DM02: Loại vật tư)
 * - units                (DM03: Đơn vị tính)
 * - suppliers            (DM04: Nhà cung cấp)
 * - departments          (DM05: Phòng ban / bộ môn)
 * - rooms                (DM06: Phòng học / phòng chức năng)
 * - school-years         (DM08: Năm học)
 * - warehouses           (DM09: Kho lưu trữ)
 * - storage-locations    (DM09: Vị trí lưu trữ Kệ/Tủ)
 */
router.get('/:resource', CategoryController.list);
router.get('/:resource/:id', CategoryController.getById);
router.post(
  '/:resource',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  CategoryController.create
);
router.put(
  '/:resource/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  CategoryController.update
);
router.patch(
  '/:resource/:id/deactivate',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  CategoryController.deactivate
);
router.delete(
  '/:resource/:id',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF),
  CategoryController.remove
);

export default router;
