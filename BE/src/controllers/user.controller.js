import UserService from '../services/user.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class UserController {
  static getUsers = asyncHandler(async (req, res) => {
    const { users, meta } = await UserService.getUsers(req.query);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách tài khoản nhân sự thành công',
      data: users,
      meta,
    });
  });

  static getUserById = asyncHandler(async (req, res) => {
    const user = await UserService.getUserById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết tài khoản thành công',
      data: user,
    });
  });

  static createUser = asyncHandler(async (req, res) => {
    const created = await UserService.createUser(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Thêm mới tài khoản nhân sự thành công',
      data: created,
    });
  });

  static updateUser = asyncHandler(async (req, res) => {
    const updated = await UserService.updateUser(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Cập nhật tài khoản nhân sự thành công',
      data: updated,
    });
  });

  static changeUserStatus = asyncHandler(async (req, res) => {
    const updated = await UserService.changeUserStatus(
      req.params.id,
      req.body.status,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Cập nhật trạng thái khóa/mở khóa tài khoản thành công',
      data: updated,
    });
  });

  static adminResetPassword = asyncHandler(async (req, res) => {
    const result = await UserService.adminResetPassword(
      req.params.id,
      req.body.newPassword,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Đặt lại mật khẩu cho người dùng thành công',
      data: result,
    });
  });

  static getRoles = asyncHandler(async (req, res) => {
    const roles = await UserService.getRoles();
    return ApiResponse.success(res, {
      message: 'Lấy danh sách vai trò thành công',
      data: roles,
    });
  });

  static createRole = asyncHandler(async (req, res) => {
    const role = await UserService.createRole(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Tạo vai trò mới thành công',
      data: role,
    });
  });

  static updateRole = asyncHandler(async (req, res) => {
    const role = await UserService.updateRole(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Cập nhật vai trò thành công',
      data: role,
    });
  });

  static getPermissions = asyncHandler(async (req, res) => {
    const permissions = await UserService.getPermissions();
    return ApiResponse.success(res, {
      message: 'Lấy danh sách quyền chức năng thành công',
      data: permissions,
    });
  });

  static assignPermissions = asyncHandler(async (req, res) => {
    const role = await UserService.assignPermissionsToRole(
      req.params.roleId,
      req.body.permission_ids,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Cập nhật phân quyền cho vai trò thành công',
      data: role,
    });
  });

  static getAuditLogs = asyncHandler(async (req, res) => {
    const query = { ...req.query };
    if (req.user && ['TEACHER', 'DEPARTMENT_HEAD'].includes(req.user.roleCode)) {
      query.user_id = req.user.id;
    }
    const { logs, meta } = await UserService.getAuditLogs(query);
    return ApiResponse.paginated(res, {
      message: 'Tra cứu nhật ký hoạt động hệ thống thành công',
      data: logs,
      meta,
    });
  });
}

export default UserController;

