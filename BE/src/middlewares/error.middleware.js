import ApiResponse from '../utils/apiResponse.js';
import { appConfig } from '../config/app.config.js';

/**
 * Middleware bắt lỗi 404 cho các route không tồn tại
 */
export const notFoundHandler = (req, res) => {
  return ApiResponse.error(res, {
    statusCode: 404,
    message: `Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}`,
    errorCode: 'ROUTE_NOT_FOUND',
  });
};

/**
 * Global Error Handler gom toàn bộ lỗi từ Controller/Service/Sequelize/Joi và trả về JSON chuẩn
 */
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Đã xảy ra lỗi máy chủ nội bộ';
  let errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';
  let errors = err.details || undefined;

  // Xử lý lỗi từ Sequelize
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    const fields = err.errors ? err.errors.map((e) => e.path).join(', ') : 'dữ liệu';
    message = `Giá trị của trường (${fields}) đã tồn tại trong hệ thống`;
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    errorCode = 'SEQUELIZE_VALIDATION_ERROR';
    message = err.errors ? err.errors.map((e) => e.message).join('; ') : 'Dữ liệu không hợp lệ';
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    errorCode = 'FOREIGN_KEY_CONSTRAINT_ERROR';
    message = 'Dữ liệu tham chiếu (khóa ngoại) không tồn tại hoặc đang được sử dụng bởi bản ghi khác';
  } else if (err.name === 'SequelizeDatabaseError') {
    statusCode = 400;
    errorCode = 'DATABASE_QUERY_ERROR';
    message = appConfig.env === 'development' ? err.message : 'Lỗi truy vấn cơ sở dữ liệu';
  }

  if (statusCode >= 500 && appConfig.env !== 'test') {
    console.error('[GlobalErrorHandler]', {
      method: req.method,
      url: req.originalUrl,
      statusCode,
      errorCode,
      message: err.message,
      stack: err.stack,
    });
  }

  return ApiResponse.error(res, {
    statusCode,
    message,
    errorCode,
    errors,
  });
};

export default {
  notFoundHandler,
  errorHandler,
};

