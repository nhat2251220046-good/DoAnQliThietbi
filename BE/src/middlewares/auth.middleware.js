import jwt from 'jsonwebtoken';
import { appConfig, ROLES } from '../config/app.config.js';
import { User, Role, Permission, Department } from '../models/index.js';
import AppError from '../utils/appError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Middleware xác thực JWT Token và nạp thông tin người dùng + vai trò + quyền hạn vào req.user
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw AppError.unauthorized('Vui lòng đăng nhập để tiếp tục (Thiếu Bearer Token)', 'MISSING_TOKEN');
  }

  const token = authHeader.split(' ')[1];
  let decoded;

  try {
    decoded = jwt.verify(token, appConfig.jwt.secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw AppError.unauthorized('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại', 'TOKEN_EXPIRED');
    }
    throw AppError.unauthorized('Token xác thực không hợp lệ', 'INVALID_TOKEN');
  }

  const user = await User.findByPk(decoded.id, {
    include: [
      {
        model: Role,
        as: 'role',
        include: [
          {
            model: Permission,
            as: 'permissions',
            attributes: ['id', 'code', 'name', 'module'],
            through: { attributes: [] },
          },
        ],
      },
      {
        model: Department,
        as: 'department',
        attributes: ['id', 'code', 'name', 'type'],
      },
    ],
  });

  if (!user) {
    throw AppError.unauthorized('Tài khoản người dùng không còn tồn tại trên hệ thống', 'USER_NOT_FOUND');
  }

  if (user.status !== 'ACTIVE') {
    throw AppError.forbidden(
      `Tài khoản của bạn hiện đang ở trạng thái ${user.status === 'LOCKED' ? 'bị khóa' : 'ngừng hoạt động'}`,
      'ACCOUNT_INACTIVE'
    );
  }

  const roleCode = user.role ? user.role.code : null;
  const permissionCodes = user.role?.permissions
    ? user.role.permissions.map((p) => p.code)
    : [];

  req.user = {
    id: user.id,
    employee_code: user.employee_code,
    username: user.username,
    email: user.email,
    full_name: user.full_name,
    role_id: user.role_id,
    roleCode,
    roleName: user.role ? user.role.name : null,
    department_id: user.department_id,
    department: user.department,
    permissionCodes,
  };

  next();
});

/**
 * Middleware phân quyền theo Vai trò (Role-based Access Control - RBAC)
 * Quản trị viên (ADMIN) mặc định có toàn quyền truy cập
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Chưa xác thực người dùng', 'UNAUTHORIZED'));
    }

    if (req.user.roleCode === ROLES.ADMIN || allowedRoles.includes(req.user.roleCode)) {
      return next();
    }

    return next(
      AppError.forbidden(
        `Chức năng này yêu cầu một trong các vai trò: ${allowedRoles.join(', ')}`,
        'INSUFFICIENT_ROLE'
      )
    );
  };
};

/**
 * Middleware phân quyền chi tiết theo Mã Quyền (Permission-based Access Control)
 */
export const authorizePermissions = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('Chưa xác thực người dùng', 'UNAUTHORIZED'));
    }

    if (req.user.roleCode === ROLES.ADMIN) {
      return next();
    }

    const hasPermission = requiredPermissions.some((perm) =>
      req.user.permissionCodes.includes(perm)
    );

    if (!hasPermission) {
      return next(
        AppError.forbidden(
          `Bạn không có quyền thực hiện chức năng này (Cần quyền: ${requiredPermissions.join(', ')})`,
          'INSUFFICIENT_PERMISSION'
        )
      );
    }

    return next();
  };
};

export default {
  authenticate,
  authorizeRoles,
  authorizePermissions,
};

