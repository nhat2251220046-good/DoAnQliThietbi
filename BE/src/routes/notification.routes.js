import { Router } from 'express';
import NotificationController from '../controllers/notification.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

router.get('/', NotificationController.getMyNotifications);
router.patch('/read-all', NotificationController.markAllAsRead);
router.patch('/:id/read', NotificationController.markAsRead);
router.post(
  '/trigger-alerts',
  authorizeRoles(ROLES.ADMIN, ROLES.WAREHOUSE_STAFF, ROLES.PRINCIPAL),
  NotificationController.triggerSystemAlerts
);

export default router;

