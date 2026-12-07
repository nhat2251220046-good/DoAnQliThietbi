import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { appConfig } from '../config/app.config.js';
import {
  sequelize,
  User,
  Role,
  Permission,
  RolePermission,
  Department,
  AuditLog,
} from '../models/index.js';
import AppError from '../utils/appError.js';
import { getPaginationParams, buildPaginationMeta, generateCode } from '../utils/pagination.js';
import AuthService from './auth.service.js';

export class UserService {
  /**
   * Danh sách người dùng / nhân sự có phân trang, tìm kiếm và lọc (TK05, DM07)
   */
  static async getUsers(query = {}) {
    const { page, limit, offset } = getPaginationParams(query);
    const where = {};

    if (query.search) {
      const kw = `%${query.search.trim()}%`;
      where[Op.or] = [
        { full_name: { [Op.like]: kw } },
        { username: { [Op.like]: kw } },
        { email: { [Op.like]: kw } },
        { employee_code: { [Op.like]: kw } },
        { phone: { [Op.like]: kw } },
      ];
    }

    if (query.role_id) where.role_id = query.role_id;
    if (query.department_id) where.department_id = query.department_id;
    if (query.status) where.status = query.status;

    const { count, rows } = await User.findAndCountAll({
      where,
      include: [
        { model: Role, as: 'role', attributes: ['id', 'code', 'name'] },
        { model: Department, as: 'department', attributes: ['id', 'code', 'name', 'type'] },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      users: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }

  /**
   * Chi tiết tài khoản nhân sự
   */
  static async getUserById(id) {
    const user = await User.findByPk(id, {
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
        { model: Department, as: 'department' },
      ],
    });

    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản nhân sự');
    }

    return user;
  }

  /**
   * Tạo tài khoản người dùng mới (TK05)
   */
  static async createUser(payload, actor) {
    const employee_code = payload.employee_code || generateCode('NV');

    const existing = await User.findOne({
      where: {
        [Op.or]: [
          { username: payload.username },
          { email: payload.email },
          { employee_code },
        ],
      },
    });

    if (existing) {
      throw AppError.conflict('Tên đăng nhập, Email hoặc Mã nhân viên đã tồn tại trên hệ thống');
    }

    const role = await Role.findByPk(payload.role_id);
    if (!role) {
      throw AppError.badRequest('Vai trò được chọn không tồn tại');
    }

    const password_hash = await bcrypt.hash(
      payload.password || '123456',
      appConfig.bcrypt.saltRounds
    );

    const created = await User.create({
      employee_code,
      username: payload.username,
      email: payload.email,
      password_hash,
      full_name: payload.full_name,
      phone: payload.phone || null,
      position: payload.position || null,
      role_id: payload.role_id,
      department_id: payload.department_id || null,
      status: payload.status || 'ACTIVE',
      avatar_url: payload.avatar_url || null,
    });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'CREATE_USER',
      module: 'USER',
      entity_type: 'User',
      entity_id: created.id,
      description: `Tạo mới tài khoản nhân sự: ${created.full_name} (${created.username})`,
      new_values: { username: created.username, role_id: created.role_id },
    });

    return UserService.getUserById(created.id);
  }

  /**
   * Cập nhật thông tin tài khoản nhân sự (TK05)
   */
  static async updateUser(id, payload, actor) {
    const user = await User.findByPk(id);
    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản người dùng');
    }

    if (payload.email && payload.email !== user.email) {
      const emailTaken = await User.findOne({
        where: { email: payload.email, id: { [Op.ne]: id } },
      });
      if (emailTaken) {
        throw AppError.conflict('Email đã được sử dụng bởi tài khoản khác');
      }
    }

    if (payload.employee_code && payload.employee_code !== user.employee_code) {
      const codeTaken = await User.findOne({
        where: { employee_code: payload.employee_code, id: { [Op.ne]: id } },
      });
      if (codeTaken) {
        throw AppError.conflict('Mã nhân sự đã được sử dụng bởi tài khoản khác');
      }
    }

    await user.update({
      employee_code: payload.employee_code ?? user.employee_code,
      email: payload.email ?? user.email,
      full_name: payload.full_name ?? user.full_name,
      phone: payload.phone ?? user.phone,
      position: payload.position ?? user.position,
      role_id: payload.role_id ?? user.role_id,
      department_id: payload.department_id !== undefined ? payload.department_id : user.department_id,
      status: payload.status ?? user.status,
      avatar_url: payload.avatar_url ?? user.avatar_url,
    });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'UPDATE_USER',
      module: 'USER',
      entity_type: 'User',
      entity_id: user.id,
      description: `Cập nhật thông tin tài khoản ${user.full_name} (${user.username})`,
    });

    return UserService.getUserById(id);
  }

  /**
   * Khóa / Mở khóa tài khoản (TK05, QĐ10: Không xóa cứng tài khoản)
   */
  static async changeUserStatus(id, status, actor) {
    const user = await User.findByPk(id);
    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản người dùng');
    }

    if (actor && Number(actor.id) === Number(id) && status !== 'ACTIVE') {
      throw AppError.badRequest('Bạn không thể tự khóa tài khoản của chính mình');
    }

    const oldStatus = user.status;
    await user.update({ status });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'CHANGE_USER_STATUS',
      module: 'USER',
      entity_type: 'User',
      entity_id: user.id,
      description: `Thay đổi trạng thái tài khoản ${user.username}: ${oldStatus} -> ${status}`,
      old_values: { status: oldStatus },
      new_values: { status },
    });

    return UserService.getUserById(id);
  }

  /**
   * Quản trị viên đặt lại mật khẩu cho người dùng
   */
  static async adminResetPassword(id, newPassword, actor) {
    const user = await User.scope('withSecret').findByPk(id);
    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản người dùng');
    }

    const password_hash = await bcrypt.hash(newPassword, appConfig.bcrypt.saltRounds);
    await user.update({ password_hash });

    await AuthService.logAudit({
      user_id: actor?.id,
      action: 'ADMIN_RESET_PASSWORD',
      module: 'USER',
      entity_type: 'User',
      entity_id: user.id,
      description: `Quản trị viên đặt lại mật khẩu cho tài khoản ${user.username}`,
    });

    return { id: user.id, username: user.username, resetAt: new Date() };
  }

  /**
   * Danh sách vai trò kèm quyền hạn (TK06)
   */
  static async getRoles() {
    return Role.findAll({
      include: [
        {
          model: Permission,
          as: 'permissions',
          attributes: ['id', 'code', 'name', 'module'],
          through: { attributes: [] },
        },
      ],
      order: [['id', 'ASC']],
    });
  }

  /**
   * Tạo mới vai trò (TK06)
   */
  static async createRole(payload, actor) {
    const existing = await Role.findOne({ where: { code: payload.code.toUpperCase() } });
    if (existing) {
      throw AppError.conflict('Mã vai trò đã tồn tại');
    }

    const role = await Role.create({
      code: payload.code.toUpperCase(),
      name: payload.name,
      description: payload.description || null,
      is_system: false,
    });

    if (Array.isArray(payload.permission_ids) && payload.permission_ids.length > 0) {
      await UserService.assignPermissionsToRole(role.id, payload.permission_ids, actor);
    }

    return Role.findByPk(role.id, {
      include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
    });
  }

  /**
   * Cập nhật vai trò (TK06)
   */
  static async updateRole(id, payload, actor) {
    const role = await Role.findByPk(id);
    if (!role) {
      throw AppError.notFound('Không tìm thấy vai trò');
    }

    await role.update({
      name: payload.name ?? role.name,
      description: payload.description ?? role.description,
    });

    if (Array.isArray(payload.permission_ids)) {
      await UserService.assignPermissionsToRole(role.id, payload.permission_ids, actor);
    }

    return Role.findByPk(role.id, {
      include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
    });
  }

  /**
   * Danh sách tất cả quyền chức năng (TK07)
   */
  static async getPermissions() {
    return Permission.findAll({
      order: [['module', 'ASC'], ['id', 'ASC']],
    });
  }

  /**
   * Gán danh sách quyền chức năng cho vai trò (TK07)
   */
  static async assignPermissionsToRole(roleId, permissionIds = [], actor) {
    const role = await Role.findByPk(roleId);
    if (!role) {
      throw AppError.notFound('Không tìm thấy vai trò');
    }

    return sequelize.transaction(async (t) => {
      await RolePermission.destroy({
        where: { role_id: roleId },
        transaction: t,
      });

      const uniqueIds = [...new Set(permissionIds.map(Number).filter(Boolean))];
      if (uniqueIds.length > 0) {
        const records = uniqueIds.map((pid) => ({
          role_id: roleId,
          permission_id: pid,
        }));
        await RolePermission.bulkCreate(records, { transaction: t });
      }

      await AuthService.logAudit({
        user_id: actor?.id,
        action: 'ASSIGN_PERMISSIONS',
        module: 'ROLE',
        entity_type: 'Role',
        entity_id: role.id,
        description: `Cập nhật phân quyền cho vai trò ${role.name} (${uniqueIds.length} quyền)`,
        new_values: { permission_ids: uniqueIds },
      });

      return Role.findByPk(roleId, {
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
        transaction: t,
      });
    });
  }

  /**
   * Tra cứu nhật ký hoạt động hệ thống (TK09)
   */
  static async getAuditLogs(query = {}) {
    const { page, limit, offset } = getPaginationParams(query, 20);
    const where = {};

    if (query.user_id) where.user_id = query.user_id;
    if (query.module) where.module = query.module;
    if (query.action) where.action = query.action;
    if (query.search) {
      where.description = { [Op.like]: `%${query.search.trim()}%` };
    }
    if (query.from_date || query.to_date) {
      where.created_at = {};
      if (query.from_date) where.created_at[Op.gte] = new Date(query.from_date);
      if (query.to_date) where.created_at[Op.lte] = new Date(`${query.to_date}T23:59:59`);
    }

    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'employee_code', 'username', 'full_name'],
        },
      ],
      order: [['id', 'DESC']],
      limit,
      offset,
    });

    return {
      logs: rows,
      meta: buildPaginationMeta(count, page, limit),
    };
  }
}

export default UserService;

