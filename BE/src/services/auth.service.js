import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { appConfig } from '../config/app.config.js';
import { User, Role, Permission, Department, AuditLog } from '../models/index.js';
import AppError from '../utils/appError.js';

export class AuthService {
  /**
   * Ghi nhật ký hoạt động hệ thống (TK09, NFR06)
   */
  static async logAudit({
    user_id = null,
    action,
    module,
    entity_type = null,
    entity_id = null,
    description = '',
    old_values = null,
    new_values = null,
    ip_address = null,
    user_agent = null,
  }) {
    try {
      await AuditLog.create({
        user_id,
        action,
        module,
        entity_type,
        entity_id,
        description,
        old_values,
        new_values,
        ip_address,
        user_agent,
      });
    } catch (err) {
      console.error('[AuditLog] Không thể ghi nhật ký:', err.message);
    }
  }

  /**
   * Đăng nhập hệ thống (TK01) - hỗ trợ đăng nhập bằng username, email hoặc employee_code
   */
  static async login({ identifier, password, ipAddress, userAgent }) {
    const user = await User.scope('withSecret').findOne({
      where: {
        [Op.or]: [
          { username: identifier },
          { email: identifier },
          { employee_code: identifier },
        ],
      },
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
      throw AppError.unauthorized('Tài khoản hoặc mật khẩu không chính xác', 'INVALID_CREDENTIALS');
    }

    if (user.status !== 'ACTIVE') {
      throw AppError.forbidden(
        `Tài khoản hiện đang ở trạng thái ${user.status === 'LOCKED' ? 'bị khóa' : 'ngừng hoạt động'}. Vui lòng liên hệ Quản trị viên.`,
        'ACCOUNT_LOCKED'
      );
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordMatch) {
      throw AppError.unauthorized('Tài khoản hoặc mật khẩu không chính xác', 'INVALID_CREDENTIALS');
    }

    await user.update({ last_login_at: new Date() });

    const tokenPayload = {
      id: user.id,
      username: user.username,
      roleCode: user.role?.code,
      departmentId: user.department_id,
    };

    const accessToken = jwt.sign(tokenPayload, appConfig.jwt.secret, {
      expiresIn: appConfig.jwt.expiresIn,
    });

    await AuthService.logAudit({
      user_id: user.id,
      action: 'LOGIN',
      module: 'AUTH',
      entity_type: 'User',
      entity_id: user.id,
      description: `Người dùng ${user.full_name} (${user.username}) đăng nhập hệ thống`,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    const userJson = user.toJSON();
    delete userJson.password_hash;
    delete userJson.reset_password_token;
    delete userJson.reset_password_expires;

    return {
      accessToken,
      expiresIn: appConfig.jwt.expiresIn,
      user: userJson,
    };
  }

  /**
   * Đăng xuất hệ thống (TK02)
   */
  static async logout(user, { ipAddress, userAgent }) {
    await AuthService.logAudit({
      user_id: user.id,
      action: 'LOGOUT',
      module: 'AUTH',
      entity_type: 'User',
      entity_id: user.id,
      description: `Người dùng ${user.full_name} đăng xuất hệ thống`,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    return { loggedOutAt: new Date() };
  }

  /**
   * Lấy thông tin hồ sơ cá nhân hiện tại (TK08)
   */
  static async getProfile(userId) {
    const user = await User.findByPk(userId, {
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
        },
      ],
    });

    if (!user) {
      throw AppError.notFound('Không tìm thấy thông tin người dùng');
    }

    return user;
  }

  /**
   * Cập nhật thông tin cá nhân (TK08)
   */
  static async updateProfile(userId, payload) {
    const user = await User.findByPk(userId);
    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản người dùng');
    }

    if (payload.email && payload.email !== user.email) {
      const existingEmail = await User.findOne({
        where: { email: payload.email, id: { [Op.ne]: userId } },
      });
      if (existingEmail) {
        throw AppError.conflict('Địa chỉ email này đã được sử dụng bởi tài khoản khác');
      }
    }

    await user.update({
      full_name: payload.full_name ?? user.full_name,
      email: payload.email ?? user.email,
      phone: payload.phone ?? user.phone,
      avatar_url: payload.avatar_url ?? user.avatar_url,
    });

    return AuthService.getProfile(userId);
  }

  /**
   * Đổi mật khẩu của người dùng đang đăng nhập (TK04)
   */
  static async changePassword(userId, { currentPassword, newPassword, ipAddress, userAgent }) {
    const user = await User.scope('withSecret').findByPk(userId);
    if (!user) {
      throw AppError.notFound('Không tìm thấy người dùng');
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      throw AppError.badRequest('Mật khẩu hiện tại không chính xác', 'INVALID_CURRENT_PASSWORD');
    }

    const password_hash = await bcrypt.hash(newPassword, appConfig.bcrypt.saltRounds);
    await user.update({ password_hash });

    await AuthService.logAudit({
      user_id: user.id,
      action: 'CHANGE_PASSWORD',
      module: 'AUTH',
      entity_type: 'User',
      entity_id: user.id,
      description: `Người dùng ${user.full_name} đã thay đổi mật khẩu cá nhân`,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    return { changedAt: new Date() };
  }

  /**
   * Yêu cầu khôi phục mật khẩu (TK03 - Quên mật khẩu)
   */
  static async forgotPassword({ email }) {
    const user = await User.scope('withSecret').findOne({ where: { email } });
    if (!user) {
      throw AppError.notFound('Không tìm thấy tài khoản nào gắn với địa chỉ email này');
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'PASSWORD_RESET' },
      appConfig.jwt.secret,
      { expiresIn: appConfig.jwt.resetExpiresIn }
    );

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.update({
      reset_password_token: resetToken,
      reset_password_expires: expiresAt,
    });

    return {
      email: user.email,
      resetToken,
      expiresAt,
      note: 'Sử dụng resetToken này gọi API POST /api/v1/auth/reset-password để đặt mật khẩu mới.',
    };
  }

  /**
   * Đặt lại mật khẩu bằng token khôi phục (TK03)
   */
  static async resetPassword({ resetToken, newPassword, ipAddress, userAgent }) {
    let decoded;
    try {
      decoded = jwt.verify(resetToken, appConfig.jwt.secret);
    } catch (err) {
      throw AppError.badRequest('Mã khôi phục mật khẩu không hợp lệ hoặc đã hết hạn', 'INVALID_RESET_TOKEN');
    }

    if (decoded.purpose !== 'PASSWORD_RESET') {
      throw AppError.badRequest('Token không đúng mục đích khôi phục mật khẩu');
    }

    const user = await User.scope('withSecret').findOne({
      where: {
        id: decoded.id,
        reset_password_token: resetToken,
        reset_password_expires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      throw AppError.badRequest('Yêu cầu đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
    }

    const password_hash = await bcrypt.hash(newPassword, appConfig.bcrypt.saltRounds);
    await user.update({
      password_hash,
      reset_password_token: null,
      reset_password_expires: null,
    });

    await AuthService.logAudit({
      user_id: user.id,
      action: 'RESET_PASSWORD',
      module: 'AUTH',
      entity_type: 'User',
      entity_id: user.id,
      description: `Khôi phục mật khẩu thành công cho tài khoản ${user.username}`,
      ip_address: ipAddress,
      user_agent: userAgent,
    });

    return { resetAt: new Date() };
  }
}

export default AuthService;

