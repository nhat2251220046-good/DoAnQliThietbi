import Joi from 'joi';
import AppError from '../utils/appError.js';

const translateJoiMessage = (message, field) => {
  const fieldNameMap = {
    name: 'Tên',
    equipment_code: 'Mã thiết bị',
    supply_code: 'Mã vật tư',
    category_id: 'Loại thiết bị/vật tư',
    unit_id: 'Đơn vị tính',
    origin_price: 'Nguyên giá',
    standard_price: 'Đơn giá',
    quantity: 'Số lượng',
    actual_quantity: 'Số lượng thực tế',
    depreciation_years: 'Số năm khấu hao',
    reason: 'Lý do',
    password: 'Mật khẩu',
    username: 'Tên đăng nhập',
    email: 'Email',
    role_id: 'Vai trò',
    department_id: 'Phòng ban / Bộ môn',
    warehouse_id: 'Kho lưu trữ',
  };

  const simpleField = field.split('.').pop();
  const vietnameseField = fieldNameMap[simpleField] || simpleField;

  if (message.includes('length must be at least')) {
    const match = message.match(/at least (\d+)/);
    const count = match ? match[1] : '1';
    return `${vietnameseField} phải có độ dài tối thiểu ${count} ký tự`;
  }
  if (
    message.includes('is required') ||
    message.includes('must not be empty') ||
    message.includes('not allowed to be empty')
  ) {
    return `${vietnameseField} là bắt buộc, không được để trống`;
  }
  if (message.includes('must be a number')) {
    return `${vietnameseField} phải là chữ số`;
  }
  if (message.includes('must be greater than or equal to')) {
    const match = message.match(/greater than or equal to (\d+)/);
    const count = match ? match[1] : '0';
    return `${vietnameseField} phải lớn hơn hoặc bằng ${count}`;
  }
  if (message.includes('must be one of')) {
    return `${vietnameseField} không thuộc danh sách giá trị hợp lệ`;
  }

  return `${vietnameseField}: ${message}`;
};

/**
 * Middleware kiểm tra dữ liệu đầu vào (body, query, params) bằng Joi Schema
 * @param {Object} schema - Object chứa { body, query, params } là các Joi.ObjectSchema
 */
export const validate = (schema = {}) => {
  return (req, res, next) => {
    const validationErrors = [];

    ['params', 'query', 'body'].forEach((key) => {
      if (schema[key]) {
        const { error, value } = schema[key].validate(req[key], {
          abortEarly: false,
          allowUnknown: true,
          stripUnknown: key === 'body',
        });

        if (error) {
          error.details.forEach((detail) => {
            const rawMsg = detail.message.replace(/["']/g, '');
            const fieldPath = `${key}.${detail.path.join('.')}`;
            validationErrors.push({
              field: fieldPath,
              message: translateJoiMessage(rawMsg, fieldPath),
            });
          });
        } else {
          req[key] = value;
        }
      }
    });

    if (validationErrors.length > 0) {
      const summaryMessage = validationErrors.map((e) => e.message).join('; ');
      return next(
        AppError.badRequest(
          `Dữ liệu đầu vào chưa hợp lệ: ${summaryMessage}`,
          'VALIDATION_ERROR',
          validationErrors
        )
      );
    }

    return next();
  };
};

export { Joi };
export default validate;

