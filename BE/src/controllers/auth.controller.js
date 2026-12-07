import AuthService from '../services/auth.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class AuthController {
  static login = asyncHandler(async (req, res) => {
    const result = await AuthService.login({
      identifier: req.body.identifier || req.body.username || req.body.email,
      password: req.body.password,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return ApiResponse.success(res, {
      message: 'Đăng nhập thành công',
      data: result,
    });
  });

  static logout = asyncHandler(async (req, res) => {
    const result = await AuthService.logout(req.user, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return ApiResponse.success(res, {
      message: 'Đăng xuất thành công',
      data: result,
    });
  });

  static getProfile = asyncHandler(async (req, res) => {
    const profile = await AuthService.getProfile(req.user.id);
    return ApiResponse.success(res, {
      message: 'Lấy thông tin cá nhân thành công',
      data: profile,
    });
  });

  static updateProfile = asyncHandler(async (req, res) => {
    const updated = await AuthService.updateProfile(req.user.id, req.body);
    return ApiResponse.success(res, {
      message: 'Cập nhật thông tin cá nhân thành công',
      data: updated,
    });
  });

  static changePassword = asyncHandler(async (req, res) => {
    const result = await AuthService.changePassword(req.user.id, {
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return ApiResponse.success(res, {
      message: 'Đổi mật khẩu thành công',
      data: result,
    });
  });

  static forgotPassword = asyncHandler(async (req, res) => {
    const result = await AuthService.forgotPassword({ email: req.body.email });
    return ApiResponse.success(res, {
      message: 'Tạo mã khôi phục mật khẩu thành công',
      data: result,
    });
  });

  static resetPassword = asyncHandler(async (req, res) => {
    const result = await AuthService.resetPassword({
      resetToken: req.body.resetToken,
      newPassword: req.body.newPassword,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return ApiResponse.success(res, {
      message: 'Đặt lại mật khẩu thành công',
      data: result,
    });
  });
}

export default AuthController;

