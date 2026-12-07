import BorrowService from '../services/borrow.service.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export class BorrowController {
  static checkAvailability = asyncHandler(async (req, res) => {
    const result = await BorrowService.checkEquipmentAvailability(
      req.body.equipment_ids,
      req.body.borrow_date,
      req.body.expected_return_date
    );
    return ApiResponse.success(res, {
      message: result.isAvailable
        ? 'Tất cả thiết bị đều khả dụng trong thời gian đăng ký'
        : 'Một số thiết bị bị trùng lịch hoặc không khả dụng',
      data: result,
    });
  });

  static getBorrows = asyncHandler(async (req, res) => {
    const { borrows, meta } = await BorrowService.getBorrows(req.query, req.user);
    return ApiResponse.paginated(res, {
      message: 'Lấy danh sách phiếu mượn - trả thiết bị thành công',
      data: borrows,
      meta,
    });
  });

  static getBorrowById = asyncHandler(async (req, res) => {
    const borrow = await BorrowService.getBorrowById(req.params.id);
    return ApiResponse.success(res, {
      message: 'Lấy chi tiết phiếu mượn - trả thành công',
      data: borrow,
    });
  });

  static createBorrowRequest = asyncHandler(async (req, res) => {
    const created = await BorrowService.createBorrowRequest(req.body, req.user);
    return ApiResponse.created(res, {
      message: 'Đăng ký mượn thiết bị thành công',
      data: created,
    });
  });

  static approveOrReject = asyncHandler(async (req, res) => {
    const updated = await BorrowService.approveOrReject(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message:
        req.body.action === 'REJECT'
          ? 'Đã từ chối yêu cầu mượn thiết bị'
          : 'Duyệt yêu cầu mượn thiết bị thành công',
      data: updated,
    });
  });

  static confirmHandover = asyncHandler(async (req, res) => {
    const updated = await BorrowService.confirmHandover(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Xác nhận bàn giao thiết bị cho mượn thành công',
      data: updated,
    });
  });

  static confirmReturn = asyncHandler(async (req, res) => {
    const updated = await BorrowService.confirmReturn(req.params.id, req.body, req.user);
    return ApiResponse.success(res, {
      message: 'Xác nhận hoàn trả thiết bị thành công',
      data: updated,
    });
  });

  static requestOrApproveExtension = asyncHandler(async (req, res) => {
    const updated = await BorrowService.requestOrApproveExtension(
      req.params.id,
      req.body,
      req.user
    );
    return ApiResponse.success(res, {
      message: 'Xử lý gia hạn thời gian mượn thiết bị thành công',
      data: updated,
    });
  });

  static cancelBorrowRequest = asyncHandler(async (req, res) => {
    const updated = await BorrowService.cancelBorrowRequest(req.params.id, req.user);
    return ApiResponse.success(res, {
      message: 'Hủy yêu cầu mượn thiết bị thành công',
      data: updated,
    });
  });
}

export default BorrowController;

