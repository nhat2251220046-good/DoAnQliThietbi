/**
 * Chuẩn hóa định dạng JSON trả về cho toàn bộ RESTful API
 */
export class ApiResponse {
  static success(res, { statusCode = 200, message = 'Thành công', data = null, meta = undefined } = {}) {
    const payload = {
      success: true,
      message,
      data,
    };

    if (meta !== undefined && meta !== null) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  }

  static created(res, { message = 'Tạo mới thành công', data = null } = {}) {
    return ApiResponse.success(res, { statusCode: 201, message, data });
  }

  static paginated(res, { message = 'Lấy danh sách thành công', data = [], meta = {} } = {}) {
    return ApiResponse.success(res, { statusCode: 200, message, data, meta });
  }

  static error(res, { statusCode = 500, message = 'Đã xảy ra lỗi hệ thống', errorCode = 'INTERNAL_SERVER_ERROR', errors = undefined } = {}) {
    const payload = {
      success: false,
      message,
      errorCode,
    };

    if (errors !== undefined) {
      payload.errors = errors;
    }

    return res.status(statusCode).json(payload);
  }
}

export default ApiResponse;

