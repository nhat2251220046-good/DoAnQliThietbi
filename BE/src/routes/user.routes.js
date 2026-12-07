import { Router } from 'express';
import UserController from '../controllers/user.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';
import { validate, Joi } from '../middlewares/validate.middleware.js';
import { ROLES } from '../config/app.config.js';

const router = Router();

router.use(authenticate);

const createUserSchema = {
  body: Joi.object({
    employee_code: Joi.string().max(50).optional(),
    username: Joi.string().min(3).max(60).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).default('123456'),
    full_name: Joi.string().min(2).max(120).required(),
    phone: Joi.string().max(20).allow('', null).optional(),
    position: Joi.string().max(100).allow('', null).optional(),
    role_id: Joi.number().integer().required(),
    department_id: Joi.number().integer().allow(null).optional(),
    status: Joi.string().valid('ACTIVE', 'LOCKED', 'INACTIVE').default('ACTIVE'),
    avatar_url: Joi.string().allow('', null).optional(),
  }),
};

const updateUserSchema = {
  body: Joi.object({
    employee_code: Joi.string().max(50).optional(),
    email: Joi.string().email().optional(),
    full_name: Joi.string().min(2).max(120).optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    position: Joi.string().max(100).allow('', null).optional(),
    role_id: Joi.number().integer().optional(),
    department_id: Joi.number().integer().allow(null).optional(),
    status: Joi.string().valid('ACTIVE', 'LOCKED', 'INACTIVE').optional(),
    avatar_url: Joi.string().allow('', null).optional(),
  }),
};

const statusSchema = {
  body: Joi.object({
    status: Joi.string().valid('ACTIVE', 'LOCKED', 'INACTIVE').required(),
  }),
};

const resetPasswordSchema = {
  body: Joi.object({
    newPassword: Joi.string().min(6).required(),
  }),
};

const roleSchema = {
  body: Joi.object({
    code: Joi.string().max(50).optional(),
    name: Joi.string().max(100).required(),
    description: Joi.string().max(255).allow('', null).optional(),
    permission_ids: Joi.array().items(Joi.number().integer()).optional(),
  }),
};

// Quản lý Vai trò, Quyền hạn & Nhật ký hoạt động (TK06, TK07, TK09)
router.get('/roles/all', UserController.getRoles);
router.post('/roles', authorizeRoles(ROLES.ADMIN), validate(roleSchema), UserController.createRole);
router.put('/roles/:id', authorizeRoles(ROLES.ADMIN), validate(roleSchema), UserController.updateRole);
router.get('/permissions/all', UserController.getPermissions);
router.put(
  '/roles/:roleId/permissions',
  authorizeRoles(ROLES.ADMIN),
  validate({
    body: Joi.object({
      permission_ids: Joi.array().items(Joi.number().integer()).required(),
    }),
  }),
  UserController.assignPermissions
);
router.get('/audit-logs/all', UserController.getAuditLogs);

// Quản lý Tài khoản nhân sự (TK05, DM07)
router.get('/', UserController.getUsers);
router.get('/:id', UserController.getUserById);
router.post('/', authorizeRoles(ROLES.ADMIN), validate(createUserSchema), UserController.createUser);
router.put('/:id', authorizeRoles(ROLES.ADMIN), validate(updateUserSchema), UserController.updateUser);
router.patch(
  '/:id/status',
  authorizeRoles(ROLES.ADMIN),
  validate(statusSchema),
  UserController.changeUserStatus
);
router.patch(
  '/:id/reset-password',
  authorizeRoles(ROLES.ADMIN),
  validate(resetPasswordSchema),
  UserController.adminResetPassword
);

export default router;
