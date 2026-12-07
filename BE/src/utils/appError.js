/**
 * Custom Error Class dùng cho toàn bộ tầng Service & Middleware
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, errorCode = 'BAD_REQUEST', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, errorCode = 'BAD_REQUEST', details = null) {
    return new AppError(message, 400, errorCode, details);
  }

  static unauthorized(message = 'Bạn chưa đăng nhập hoặc phiên đăng nhập không hợp lệ', errorCode = 'UNAUTHORIZED') {
    return new AppError(message, 401, errorCode);
  }

  static forbidden(message = 'Bạn không có quyền thực hiện thao tác này', errorCode = 'FORBIDDEN') {
    return new AppError(message, 403, errorCode);
  }

  static notFound(message = 'Không tìm thấy dữ liệu yêu cầu', errorCode = 'NOT_FOUND') {
    return new AppError(message, 404, errorCode);
  }

  static conflict(message = 'Dữ liệu bị trùng lặp hoặc xung đột trạng thái', errorCode = 'CONFLICT') {
    return new AppError(message, 409, errorCode);
  }
}

export default AppError;

